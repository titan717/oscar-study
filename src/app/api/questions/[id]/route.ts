import { json, CORS } from "@/lib/guard";
import { bank, related } from "@/lib/data";
export const runtime = "nodejs";
export const OPTIONS = () => new Response(null, { headers: CORS });
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const q = bank().byId.get((await params).id);
  if (!q) return Response.json({ error: "Not found" }, { status: 404, headers: CORS });
  return json(req, { ...q, related: related(q).map((x) => ({ id: x.id, q: x.q, difficulty: x.difficulty })) });
}
