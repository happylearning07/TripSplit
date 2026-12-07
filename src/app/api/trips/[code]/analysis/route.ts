import { analyseTrip } from "@/lib/analysis";
import { error, json } from "@/lib/http";
import { findTrip } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const trip = findTrip(code);
  if (!trip) return error("Trip not found", 404);
  return json({ analysis: analyseTrip(trip), tripStatus: trip.status });
}
