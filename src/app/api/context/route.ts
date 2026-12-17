import { CORS } from "@/lib/guard";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Coarse location from the edge, used only to suggest a state board during onboarding. Nothing is stored. */
export function GET(req: Request) {
  const h = (k: string) => { const v = req.headers.get(k); try { return v ? decodeURIComponent(v) : undefined; } catch { return v || undefined; } };
  return Response.json({ city: h("x-vercel-ip-city"), region: h("x-vercel-ip-country-region"), country: h("x-vercel-ip-country"), tz: h("x-vercel-ip-timezone") }, { headers: { ...CORS, "Cache-Control": "no-store" } });
}
