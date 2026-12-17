import { json, CORS } from "@/lib/guard";
import { practice } from "@/lib/data";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const OPTIONS = () => new Response(null, { headers: CORS });
export function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const items = practice({ level: u.get("level") || undefined, subjects: u.get("subjects")?.split(",").filter(Boolean), difficulty: u.get("difficulty") || undefined, n: Math.min(30, Number(u.get("n")) || 10), seed: Number(u.get("seed")) || undefined });
  return json(req, { items }, "practice");
}
