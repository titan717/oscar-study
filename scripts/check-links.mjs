// Checks every official source link and records its status, so the UI can flag a moved page.
import { writeFileSync } from "node:fs";
import { SOURCES_ICSE as SOURCES } from "./icse.mjs";
const out = {};
await Promise.all(SOURCES.map(async (s) => {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 15000);
  try { const r = await fetch(s.url, { method: "GET", redirect: "follow", signal: ac.signal, headers: { "user-agent": "OscarStudyLinkCheck/1.0 (+https://oscar-study.vercel.app)" } }); out[s.id] = { status: r.status, ok: r.status !== 404 && r.status !== 410, at: new Date().toISOString() }; }
  catch (e) { out[s.id] = { status: 0, ok: true, unverified: true, error: String(e?.name || e), at: new Date().toISOString() }; }
  clearTimeout(t);
}));
writeFileSync(new URL("../data/links.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(Object.values(out).filter((x) => !x.ok).length, "dead links of", SOURCES.length, "(403 and network errors count as reachable: many government sites block bots)");
