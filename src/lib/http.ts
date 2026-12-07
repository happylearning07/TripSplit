import { NextResponse } from "next/server";
import type { Identity, Member, Trip } from "./types";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function readIdentity(request: Request): Identity | null {
  const id = request.headers.get("x-user-id");
  const name = request.headers.get("x-user-name");
  if (!id || !name) return null;
  return { id, name: name.trim() };
}

export function requireIdentity(request: Request): Identity {
  const ident = readIdentity(request);
  if (!ident) {
    const err = new Error("Set your name first");
    (err as Error & { status: number }).status = 401;
    throw err;
  }
  return ident;
}

export function getMember(trip: Trip, userId: string): Member | undefined {
  return trip.members.find((m) => m.id === userId);
}

export function requireMember(trip: Trip, userId: string): Member {
  const member = getMember(trip, userId);
  if (!member) {
    const err = new Error("You are not on this trip");
    (err as Error & { status: number }).status = 403;
    throw err;
  }
  return member;
}

export function requireAdmin(trip: Trip, userId: string): Member {
  const member = requireMember(trip, userId);
  if (member.role !== "admin") {
    const err = new Error("Only a trip admin can do that");
    (err as Error & { status: number }).status = 403;
    throw err;
  }
  return member;
}

export function assertOpen(trip: Trip) {
  if (trip.status === "closed") {
    const err = new Error("This trip is closed");
    (err as Error & { status: number }).status = 409;
    throw err;
  }
}

export function statusOf(err: unknown): number {
  if (err && typeof err === "object" && "status" in err) {
    return Number((err as { status: number }).status) || 500;
  }
  return 500;
}

export function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}
