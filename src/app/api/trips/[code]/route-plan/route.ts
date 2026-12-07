import { nanoid } from "nanoid";
import {
  assertOpen,
  error,
  json,
  messageOf,
  requireIdentity,
  requireMember,
  statusOf,
} from "@/lib/http";
import { bump, withLock } from "@/lib/store";
import { TRAVEL_MODES, type Leg, type Stop, type TravelMode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const body = (await request.json()) as {
      stops?: Stop[];
      legs?: Leg[];
      expectedVersion?: number;
    };
    if (!body.stops || body.stops.length < 2) {
      return error("A trip needs at least an origin and a destination.");
    }
    const ordered = [...body.stops].sort((a, b) => a.order - b.order);
    const normalisedStops: Stop[] = ordered.map((s, i) => ({
      id: s.id || nanoid(10),
      name: s.name.trim(),
      order: i,
      arrivalAt: s.arrivalAt || null,
      departureAt: s.departureAt || null,
      stayHours: s.stayHours ?? null,
      notes: s.notes?.trim() || "",
    }));
    if (normalisedStops.some((s) => !s.name)) return error("Every stop needs a name.");

    const legs: Leg[] = [];
    for (let i = 0; i < normalisedStops.length - 1; i += 1) {
      const from = normalisedStops[i];
      const to = normalisedStops[i + 1];
      const existing = body.legs?.find((l) => l.fromStopId === from.id && l.toStopId === to.id);
      const mode = (existing?.mode || "car") as TravelMode;
      if (!TRAVEL_MODES.includes(mode)) return error("Unknown travel mode.");
      legs.push({ fromStopId: from.id, toStopId: to.id, mode });
    }

    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) {
        const err = new Error("Trip not found");
        (err as Error & { status: number }).status = 404;
        throw err;
      }
      assertOpen(t);
      requireMember(t, ident.id);
      if (body.expectedVersion && body.expectedVersion !== t.updatedAt) {
        const err = new Error("Route was updated by someone else. We loaded the latest version.");
        (err as Error & { status: number }).status = 409;
        throw err;
      }
      t.stops = normalisedStops;
      t.legs = legs;
      t.origin = normalisedStops[0].name;
      t.destination = normalisedStops[normalisedStops.length - 1].name;
      const now = new Date().toISOString();
      t.activity.unshift({
        id: nanoid(8),
        type: "stop_changed",
        message: `${ident.name} updated the route.`,
        at: now,
        actorId: ident.id,
      });
      bump(t);
      return t;
    });
    return json({ trip });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
