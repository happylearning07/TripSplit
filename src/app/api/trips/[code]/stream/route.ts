import { findTrip } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const encoder = new TextEncoder();
  let last = -1;
  const stream = new ReadableStream({
    start(controller) {
      const tick = () => {
        const trip = findTrip(code);
        const version = trip?.updatedAt ?? -1;
        if (version !== last) {
          last = version;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ version, found: Boolean(trip) })}\n\n`),
          );
        }
      };
      tick();
      const interval = setInterval(tick, 1200);
      const timer = setTimeout(() => {
        clearInterval(interval);
        controller.close();
      }, 25_000);
      return () => {
        clearInterval(interval);
        clearTimeout(timer);
      };
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
