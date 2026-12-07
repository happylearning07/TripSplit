import { json } from "@/lib/http";
import { DEMO_JOIN_CODE, DEMO_PERSONAS } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  return json({ joinCode: DEMO_JOIN_CODE, personas: DEMO_PERSONAS });
}
