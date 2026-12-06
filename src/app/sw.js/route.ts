import { serviceWorkerSource } from "@/shared/lib/pwa";

export const dynamic = "force-dynamic";

export function GET(): Response {
  return new Response(serviceWorkerSource(), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
