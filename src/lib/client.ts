import { nanoid } from "nanoid";
import { isStaleTrip, mergeTrips } from "./merge";
import type { Identity, Trip, TripAnalysis } from "./types";

const KEY = "tripsplit_identity";
const TRIP_PREFIX = "tripsplit_trip_";

export function cacheTrip(trip: Trip) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TRIP_PREFIX + trip.joinCode.toUpperCase(), JSON.stringify(trip));
  } catch {
    /* quota */
  }
}

export function cachedTrip(code: string): Trip | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(TRIP_PREFIX + code.trim().toUpperCase());
    return raw ? (JSON.parse(raw) as Trip) : null;
  } catch {
    return null;
  }
}

function readStore(store: Storage): Identity | null {
  try {
    const raw = store.getItem(KEY);
    return raw ? (JSON.parse(raw) as Identity) : null;
  } catch {
    return null;
  }
}

export function loadIdentity(): Identity | null {
  if (typeof window === "undefined") return null;
  return readStore(sessionStorage);
}

export function saveIdentity(ident: Identity) {
  sessionStorage.setItem(KEY, JSON.stringify(ident));
}

/** Same name in this tab = same person. Pass forceNew to always add another member. */
export function identityForName(name: string, forceNew = false): Identity {
  const trimmed = name.trim();
  const existing = loadIdentity();
  if (
    !forceNew &&
    existing?.id &&
    existing.name.trim().toLowerCase() === trimmed.toLowerCase()
  ) {
    const ident = { id: existing.id, name: trimmed };
    saveIdentity(ident);
    return ident;
  }
  const ident = { id: nanoid(12), name: trimmed };
  saveIdentity(ident);
  return ident;
}

async function api<T>(path: string, init: RequestInit = {}, ident?: Identity | null): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const who = ident ?? loadIdentity();
  if (who) {
    headers.set("x-user-id", who.id);
    headers.set("x-user-name", who.name);
  }
  const res = await fetch(path, { ...init, headers, cache: "no-store" });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const tripsApi = {
  hydrate: (trip: Trip) =>
    api<{ trip: Trip }>("/api/trips/hydrate", {
      method: "POST",
      body: JSON.stringify({ trip }),
    }),
  get: async (code: string) => {
    const normalised = code.trim().toUpperCase();
    const local = cachedTrip(normalised);
    try {
      const data = await api<{ trip: Trip }>(`/api/trips/${normalised}`);
      let trip = data.trip;
      if (local) {
        if (isStaleTrip(trip, local)) {
          const restored = await api<{ trip: Trip }>("/api/trips/hydrate", {
            method: "POST",
            body: JSON.stringify({ trip: local }),
          });
          trip = mergeTrips(local, restored.trip);
        } else {
          trip = mergeTrips(local, trip);
        }
      }
      cacheTrip(trip);
      return { trip };
    } catch (err) {
      if (!local) throw err;
      const restored = await api<{ trip: Trip }>("/api/trips/hydrate", {
        method: "POST",
        body: JSON.stringify({ trip: local }),
      });
      const trip = mergeTrips(local, restored.trip);
      cacheTrip(trip);
      return { trip };
    }
  },
  create: async (body: Record<string, string>, ident: Identity) => {
    const data = await api<{ trip: Trip }>("/api/trips", { method: "POST", body: JSON.stringify(body) }, ident);
    cacheTrip(data.trip);
    return data;
  },
  join: async (code: string, ident: Identity) => {
    const data = await api<{ trip: Trip; memberId?: string }>(
      `/api/trips/${code}/join`,
      { method: "POST", body: "{}" },
      ident,
    );
    if (data.memberId && data.memberId !== ident.id) {
      saveIdentity({ id: data.memberId, name: ident.name });
    }
    cacheTrip(data.trip);
    return data;
  },
  patchTrip: (code: string, body: Record<string, unknown>) =>
    api<{ trip: Trip }>(`/api/trips/${code}`, { method: "PATCH", body: JSON.stringify(body) }),
  members: (code: string, body: Record<string, unknown>) =>
    api<{ trip: Trip }>(`/api/trips/${code}/members`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  saveRoute: (code: string, body: Record<string, unknown>) =>
    api<{ trip: Trip }>(`/api/trips/${code}/route-plan`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  addExpense: async (code: string, body: Record<string, unknown>) => {
    const data = await api<{ trip: Trip }>(`/api/trips/${code}/expenses`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    const local = cachedTrip(code);
    const trip = local ? mergeTrips(local, data.trip) : data.trip;
    cacheTrip(trip);
    return { trip };
  },
  editExpense: async (code: string, body: Record<string, unknown>) => {
    const data = await api<{ trip: Trip }>(`/api/trips/${code}/expenses`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    const local = cachedTrip(code);
    const trip = local ? mergeTrips(local, data.trip) : data.trip;
    cacheTrip(trip);
    return { trip };
  },
  deleteExpense: async (code: string, expenseId: string) => {
    const data = await api<{ trip: Trip }>(`/api/trips/${code}/expenses?expenseId=${expenseId}`, {
      method: "DELETE",
    });
    const local = cachedTrip(code);
    let trip = local ? mergeTrips(local, data.trip) : data.trip;
    trip = { ...trip, expenses: trip.expenses.filter((e) => e.id !== expenseId) };
    cacheTrip(trip);
    return { trip };
  },
  close: (code: string, reopen = false) =>
    api<{ trip: Trip; analysis: TripAnalysis }>(`/api/trips/${code}/close`, {
      method: "POST",
      body: JSON.stringify({ reopen }),
    }),
  analysis: (code: string) =>
    api<{ analysis: TripAnalysis; tripStatus: string }>(`/api/trips/${code}/analysis`),
};
