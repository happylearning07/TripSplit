import { error, json, messageOf, requireAdmin, requireIdentity, statusOf } from "@/lib/http";
import { bump, findTrip, withLock } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const trip = findTrip(code);
  if (!trip) return error("Trip not found", 404);
  return json({ trip });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const body = (await request.json()) as {
      name?: string;
      origin?: string;
      destination?: string;
      startDate?: string;
      endDate?: string;
      currency?: string;
      expectedVersion?: number;
    };
    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) {
        const err = new Error("Trip not found");
        (err as Error & { status: number }).status = 404;
        throw err;
      }
      requireAdmin(t, ident.id);
      if (t.status === "closed") {
        const err = new Error("This trip is closed");
        (err as Error & { status: number }).status = 409;
        throw err;
      }
      if (body.expectedVersion && body.expectedVersion !== t.updatedAt) {
        const err = new Error("Trip was updated by someone else. Refresh and try again.");
        (err as Error & { status: number }).status = 409;
        throw err;
      }
      if (body.name?.trim()) t.name = body.name.trim();
      if (body.origin?.trim()) t.origin = body.origin.trim();
      if (body.destination?.trim()) t.destination = body.destination.trim();
      if (body.startDate) t.startDate = body.startDate;
      if (body.endDate) t.endDate = body.endDate;
      if (body.currency?.trim()) t.currency = body.currency.trim();
      bump(t);
      return t;
    });
    return json({ trip });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
