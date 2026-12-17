const hits = new Map<string, { n: number; t: number }>();
/** Per-instance sliding window. Agents identify themselves and get a much larger budget so tools never stall a reply. */
export function limit(req: Request, kind = "api") {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const agent = /oscar|agent|bot|gpt|claude|perplexity/i.test(req.headers.get("user-agent") || "") || !!req.headers.get("x-agent");
  const max = agent ? 6000 : 900;
  const key = `${kind}:${agent ? "a" : "u"}:${ip}`; const now = Date.now(); const h = hits.get(key);
  if (!h || now - h.t > 60_000) { hits.set(key, { n: 1, t: now }); if (hits.size > 50_000) hits.clear(); return { ok: true, remaining: max - 1, max }; }
  h.n++; return { ok: h.n <= max, remaining: Math.max(0, max - h.n), max };
}
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "content-type, x-agent" };
export function json(req: Request, data: unknown, kind = "api") {
  const l = limit(req, kind);
  const h = { ...CORS, "X-RateLimit-Limit": String(l.max), "X-RateLimit-Remaining": String(l.remaining), "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" };
  if (!l.ok) return Response.json({ error: "Too many requests. Wait a few seconds." }, { status: 429, headers: { ...h, "Retry-After": "10" } });
  return Response.json(data, { headers: h });
}
