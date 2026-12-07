import { error, json } from "@/lib/http";
import { upsertTrip, withLock } from "@/lib/store";
import type { Trip } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { trip?: Trip };
    if (!body.trip?.joinCode || !body.trip.id || !Array.isArray(body.trip.members)) {
      return error("Invalid trip payload.");
    }
    const trip = await withLock(() => upsertTrip(body.trip!));
    return json({ trip });
  } catch {
    return error("Could not restore trip.", 500);
  }
}
