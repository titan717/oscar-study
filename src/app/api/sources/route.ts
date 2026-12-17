import { json, CORS } from "@/lib/guard";
import { sources } from "@/lib/data";
export const runtime = "nodejs";
export const OPTIONS = () => new Response(null, { headers: CORS });
export function GET(req: Request) {
  const u = new URL(req.url).searchParams; const lv = u.get("level"), b = u.get("board"), st = u.get("state"), ex = u.get("exam");
  const items = sources().filter((s) => (!lv || s.levels.includes(lv)) && (!b || s.boards?.some((x) => x.toLowerCase().startsWith(b.toLowerCase()))) && (!st || !s.states || s.states.includes(st)) && (!ex || s.exams?.includes(ex)));
  return json(req, { items });
}
