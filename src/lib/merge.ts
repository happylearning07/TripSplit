import type { Trip } from "./types";

function byId<T extends { id: string }>(rows: T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.id, row]));
}

export function mergeTrips(a: Trip, b: Trip): Trip {
  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const older = newer === a ? b : a;
  const expenses = byId(older.expenses);
  for (const item of newer.expenses) expenses.set(item.id, item);
  const members = byId(older.members);
  for (const item of newer.members) members.set(item.id, item);
  const activity = byId(older.activity);
  for (const item of newer.activity) activity.set(item.id, item);
  const useNewerRoute = newer.stops.length >= older.stops.length;
  return {
    ...newer,
    members: [...members.values()],
    expenses: [...expenses.values()].sort((x, y) => x.createdAt.localeCompare(y.createdAt)),
    stops: useNewerRoute ? newer.stops : older.stops,
    legs: useNewerRoute ? newer.legs : older.legs,
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
    activity: [...activity.values()]
      .sort((x, y) => y.at.localeCompare(x.at))
      .slice(0, 40),
  };
}

export function isStaleTrip(incoming: Trip, current: Trip): boolean {
  if (incoming.joinCode !== current.joinCode) return false;
  if (incoming.updatedAt < current.updatedAt) return true;
  if (incoming.updatedAt > current.updatedAt) return false;
  return incoming.expenses.length < current.expenses.length || incoming.members.length < current.members.length;
}
