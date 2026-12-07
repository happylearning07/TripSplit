import { nanoid } from "nanoid";
import { error, json, messageOf, requireIdentity, statusOf } from "@/lib/http";
import { bump, withLock } from "@/lib/store";
import type { Trip } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const result = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) {
        const err = new Error("Trip not found");
        (err as Error & { status: number }).status = 404;
        throw err;
      }
      const existing = t.members.find((m) => m.id === ident.id);
      const now = new Date().toISOString();
      const samePerson =
        existing && existing.displayName.trim().toLowerCase() === ident.name.trim().toLowerCase();
      if (existing && samePerson) {
        if (existing.status === "left") {
          existing.status = "active";
          existing.leftAt = null;
          existing.joinedAt = now;
          t.activity.unshift({
            id: nanoid(8),
            type: "member_joined",
            message: `${ident.name} rejoined the trip.`,
            at: now,
            actorId: ident.id,
          });
          bump(t);
        }
        return { trip: t, memberId: ident.id };
      }
      const memberId = existing && !samePerson ? nanoid(12) : ident.id;
      t.members.push({
        id: memberId,
        displayName: ident.name,
        role: "member",
        joinedAt: now,
        leftAt: null,
        status: "active",
      });
      t.activity.unshift({
        id: nanoid(8),
        type: "member_joined",
        message: `${ident.name} joined the trip.`,
        at: now,
        actorId: memberId,
      });
      bump(t);
      return { trip: t, memberId };
    });
    return json(result as { trip: Trip; memberId: string });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
