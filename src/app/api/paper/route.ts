import { json, CORS } from "@/lib/guard";
import { paper } from "@/lib/data";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const OPTIONS = () => new Response(null, { headers: CORS });
export function GET(req: Request) {
  const u = new URL(req.url).searchParams; const len = u.get("length");
  const p = paper({ level: u.get("level") || "10", subject: u.get("subject") || undefined, length: len === "full" || len === "sprint" ? len : "half", seed: Number(u.get("seed")) || undefined });
  return p ? json(req, p, "paper") : json(req, { error: "No questions for that class and subject yet." });
}
