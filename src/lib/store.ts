import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { mergeTrips } from "./merge";
import { buildDemoTrip, DEMO_JOIN_CODE } from "./seed";
import type { Database, Trip } from "./types";

const globalStore = globalThis as typeof globalThis & {
  __tripsplitDb?: Database;
  __tripsplitWrite?: Promise<void>;
};

function dbPath(): string {
  if (process.env.VERCEL) return path.join("/tmp", "tripsplit-db.json");
  return path.join(process.cwd(), "data", "db.json");
}

function emptyDb(): Database {
  return { trips: [buildDemoTrip()] };
}

function loadFromDisk(): Database {
  const file = dbPath();
  try {
    if (!existsSync(file)) return emptyDb();
    const raw = readFileSync(file, "utf8");
    const parsed = JSON.parse(raw) as Database;
    if (!parsed.trips) return emptyDb();
    if (!parsed.trips.some((t) => t.joinCode === DEMO_JOIN_CODE)) {
      parsed.trips.unshift(buildDemoTrip());
    }
    return parsed;
  } catch {
    return emptyDb();
  }
}

function persist(db: Database) {
  const file = dbPath();
  const dir = path.dirname(file);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(db, null, 2), "utf8");
}

export function getDb(): Database {
  if (!globalStore.__tripsplitDb) {
    globalStore.__tripsplitDb = loadFromDisk();
    persist(globalStore.__tripsplitDb);
  }
  return globalStore.__tripsplitDb;
}

export async function withLock<T>(fn: (db: Database) => T | Promise<T>): Promise<T> {
  const prev = globalStore.__tripsplitWrite ?? Promise.resolve();
  let release: () => void = () => {};
  globalStore.__tripsplitWrite = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    const db = getDb();
    const result = await fn(db);
    persist(db);
    return result;
  } finally {
    release();
  }
}

export function findTrip(code: string): Trip | undefined {
  const normalised = code.trim().toUpperCase();
  return getDb().trips.find((t) => t.joinCode === normalised);
}

export function requireTrip(code: string): Trip {
  const trip = findTrip(code);
  if (!trip) {
    const err = new Error("Trip not found");
    (err as Error & { status: number }).status = 404;
    throw err;
  }
  return trip;
}

export function bump(trip: Trip) {
  trip.updatedAt += 1;
}

export function upsertTrip(incoming: Trip): Trip {
  const db = getDb();
  const code = incoming.joinCode.trim().toUpperCase();
  incoming.joinCode = code;
  const index = db.trips.findIndex((t) => t.joinCode === code);
  if (index === -1) {
    db.trips.push(incoming);
  } else {
    db.trips[index] = mergeTrips(db.trips[index], incoming);
  }
  persist(db);
  return db.trips.find((t) => t.joinCode === code)!;
}
