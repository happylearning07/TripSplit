import { nanoid } from "nanoid";
import { randomJoinCode } from "@/lib/join-code";
import { error, json, messageOf, requireIdentity, statusOf } from "@/lib/http";
import { bump, withLock } from "@/lib/store";
import type { Trip } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const ident = requireIdentity(request);
    const body = (await request.json()) as {
      name?: string;
      origin?: string;
      destination?: string;
      startDate?: string;
      endDate?: string;
      currency?: string;
    };
    const name = body.name?.trim();
    const origin = body.origin?.trim();
    const destination = body.destination?.trim();
    if (!name || !origin || !destination || !body.startDate || !body.endDate) {
      return error("Name, origin, destination and dates are required.");
    }
    if (body.endDate < body.startDate) {
      return error("End date must be on or after the start date.");
    }

    const trip = await withLock((db) => {
      let joinCode = randomJoinCode();
      while (db.trips.some((t) => t.joinCode === joinCode)) joinCode = randomJoinCode();
      const now = new Date().toISOString();
      const originStop = {
        id: nanoid(10),
        name: origin,
        order: 0,
        arrivalAt: null,
        departureAt: `${body.startDate}T08:00:00.000Z`,
        stayHours: null,
        notes: "",
      };
      const destStop = {
        id: nanoid(10),
        name: destination,
        order: 1,
        arrivalAt: `${body.endDate}T18:00:00.000Z`,
        departureAt: null,
        stayHours: null,
        notes: "",
      };
      const created: Trip = {
        id: nanoid(12),
        joinCode,
        name,
        origin,
        destination,
        startDate: body.startDate!,
        endDate: body.endDate!,
        currency: body.currency?.trim() || "INR",
        status: "open",
        createdAt: now,
        updatedAt: 1,
        members: [
          {
            id: ident.id,
            displayName: ident.name,
            role: "admin",
            joinedAt: now,
            leftAt: null,
            status: "active",
          },
        ],
        stops: [originStop, destStop],
        legs: [{ fromStopId: originStop.id, toStopId: destStop.id, mode: "train" }],
        expenses: [],
        activity: [
          {
            id: nanoid(8),
            type: "trip_created",
            message: `${ident.name} created ${name}.`,
            at: now,
            actorId: ident.id,
          },
        ],
      };
      bump(created);
      db.trips.push(created);
      return created;
    });

    return json({ trip }, 201);
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
