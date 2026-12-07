import { nanoid } from "nanoid";
import { analyseTrip } from "@/lib/analysis";
import { error, json, messageOf, requireAdmin, requireIdentity, statusOf } from "@/lib/http";
import { bump, withLock } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const body = (await request.json().catch(() => ({}))) as { reopen?: boolean };
    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) throw Object.assign(new Error("Trip not found"), { status: 404 });
      requireAdmin(t, ident.id);
      if (body.reopen) {
        t.status = "open";
      } else {
        t.status = "closed";
        t.activity.unshift({
          id: nanoid(8),
          type: "trip_closed",
          message: `${ident.name} closed the trip.`,
          at: new Date().toISOString(),
          actorId: ident.id,
        });
      }
      bump(t);
      return t;
    });
    return json({ trip, analysis: analyseTrip(trip) });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
