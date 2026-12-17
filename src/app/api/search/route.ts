import { json, CORS } from "@/lib/guard";
import { search } from "@/lib/data";
export const runtime = "nodejs";
export const OPTIONS = () => new Response(null, { headers: CORS });
export function GET(req: Request) {
  const u = new URL(req.url).searchParams; const g = (k: string) => u.get(k) || undefined;
  const r = search({ q: g("q"), level: g("level"), subject: g("subject"), difficulty: g("difficulty"), exam: g("exam"), board: g("board"), type: g("type") }, Math.min(100, Number(u.get("limit")) || 20), Number(u.get("offset")) || 0);
  const answers = u.get("answers") !== "0";
  return json(req, { total: r.total, items: r.items.map((q) => (answers ? q : { ...q, answer: undefined, solution: undefined })) });
}
