import { nanoid } from "nanoid";
import {
  assertOpen,
  error,
  json,
  messageOf,
  requireAdmin,
  requireIdentity,
  statusOf,
} from "@/lib/http";
import { bump, withLock } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const ident = requireIdentity(request);
    const { code } = await params;
    const body = (await request.json()) as {
      memberId?: string;
      action?: "leave" | "make_admin" | "make_member" | "reactivate";
      leftAt?: string;
    };
    if (!body.memberId || !body.action) return error("memberId and action are required.");

    const trip = await withLock((db) => {
      const t = db.trips.find((x) => x.joinCode === code.trim().toUpperCase());
      if (!t) {
        const err = new Error("Trip not found");
        (err as Error & { status: number }).status = 404;
        throw err;
      }
      assertOpen(t);
      requireAdmin(t, ident.id);
      const member = t.members.find((m) => m.id === body.memberId);
      if (!member) {
        const err = new Error("Member not found");
        (err as Error & { status: number }).status = 404;
        throw err;
      }
      const now = new Date().toISOString();
      if (body.action === "leave") {
        const admins = t.members.filter((m) => m.role === "admin" && m.status === "active");
        if (member.role === "admin" && admins.length === 1) {
          const err = new Error("Promote someone else before removing the last admin.");
          (err as Error & { status: number }).status = 400;
          throw err;
        }
        member.status = "left";
        member.leftAt = body.leftAt || now;
        t.activity.unshift({
          id: nanoid(8),
          type: "member_left",
          message: `${member.displayName} left the trip.`,
          at: now,
          actorId: ident.id,
        });
      } else if (body.action === "reactivate") {
        member.status = "active";
        member.leftAt = null;
        t.activity.unshift({
          id: nanoid(8),
          type: "member_joined",
          message: `${member.displayName} was marked active again.`,
          at: now,
          actorId: ident.id,
        });
      } else if (body.action === "make_admin") {
        member.role = "admin";
      } else if (body.action === "make_member") {
        const admins = t.members.filter((m) => m.role === "admin" && m.status === "active");
        if (member.role === "admin" && admins.length === 1) {
          const err = new Error("There must be at least one admin.");
          (err as Error & { status: number }).status = 400;
          throw err;
        }
        member.role = "member";
      }
      bump(t);
      return t;
    });
    return json({ trip });
  } catch (err) {
    return error(messageOf(err), statusOf(err));
  }
}
