import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export type Question = {
  id: string; level: string; subject: string; topic: string; type: "mcq" | "numeric" | "short" | "long" | "truefalse";
  difficulty: "easy" | "medium" | "hard"; q: string; options?: string[]; answer: string; solution: string; marks: number;
  boards: string[]; exams: string[]; source: { kind: "generated" | "curated" | "official"; name: string; ref?: string; url?: string }; added: string; gen?: string;
};
export type Source = { id: string; name: string; publisher: string; url: string; levels: string[]; boards?: string[]; exams?: string[]; states?: string[]; kind: string };

export const LEVELS: { id: string; label: string; short: string }[] = [
  { id: "pre-kg", label: "Pre-KG", short: "Pre-KG" }, { id: "lkg", label: "LKG", short: "LKG" }, { id: "ukg", label: "UKG", short: "UKG" },
  ...Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1), label: `Grade ${i + 1}`, short: `${i + 1}` })),
  { id: "ug", label: "University", short: "Uni" },
];
export const EXAMS: Record<string, string> = { "cbse-board": "CBSE boards", "jee-main": "JEE Main", "jee-adv": "JEE Advanced", neet: "NEET", cuet: "CUET", gate: "GATE", upsc: "UPSC" };
export const levelLabel = (id: string) => LEVELS.find((l) => l.id === id)?.label || id;

const root = path.join(process.cwd(), "data");
let cache: { all: Question[]; byId: Map<string, Question>; text: string[]; at: number } | null = null;
export function bank() {
  if (cache) return cache;
  const dir = path.join(root, "questions");
  const all: Question[] = readdirSync(dir).flatMap((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")));
  const order = new Map(LEVELS.map((l, i) => [l.id, i]));
  all.sort((a, b) => (order.get(a.level)! - order.get(b.level)!) || a.subject.localeCompare(b.subject) || a.topic.localeCompare(b.topic));
  cache = { all, byId: new Map(all.map((q) => [q.id, q])), text: all.map((q) => norm(`${q.q} ${q.topic} ${q.subject} ${levelLabel(q.level)} ${q.exams.map((e) => EXAMS[e] || e).join(" ")} ${q.answer} ${q.source.name} ${q.source.ref || ""}`)), at: Date.now() };
  return cache;
}
export const sources = (): Source[] => JSON.parse(readFileSync(path.join(root, "sources.json"), "utf8"));
export const meta = () => JSON.parse(readFileSync(path.join(root, "meta.json"), "utf8")) as { updated: string; total: number; levels: Record<string, { count: number; subjects: Record<string, number> }>; subjects: Record<string, number>; difficulty: Record<string, number>; sources: number };

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ");
const STOP = new Set(["the", "a", "an", "of", "for", "and", "to", "in", "on", "what", "is", "class", "grade", "questions", "question", "with", "find"]);

export type Filters = { q?: string; level?: string; subject?: string; difficulty?: string; exam?: string; board?: string; type?: string };
/** Ranked keyword search with filters. Small enough to hold in memory, so every query is a few milliseconds. */
export function normLevel(v?: string) {
  if (!v) return undefined;
  const t = v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (/^(pre ?kg|nursery|playgroup)$/.test(t)) return "pre-kg";
  if (/^(lkg|ukg)$/.test(t)) return t;
  if (/^(ug|uni|university|college|degree|btech|be|bsc|engineering)/.test(t)) return "ug";
  const m = t.match(/(\d{1,2})/); if (m && +m[1] >= 1 && +m[1] <= 12) return m[1];
  return LEVELS.some((l) => l.id === v) ? v : undefined;
}
export function search(f: Filters, limit = 20, offset = 0) {
  f = { ...f, level: normLevel(f.level) };
  const { all, text } = bank();
  const lvlFromQ = f.q?.match(/\b(?:class|grade|std)\s*(\d{1,2})\b/i)?.[1];
  const level = f.level || lvlFromQ;
  const terms = norm(f.q || "").split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t) && t !== lvlFromQ);
  const out: { q: Question; s: number }[] = [];
  for (let i = 0; i < all.length; i++) {
    const q = all[i];
    if (level && q.level !== level) continue;
    if (f.subject && q.subject.toLowerCase() !== f.subject.toLowerCase()) continue;
    if (f.difficulty && q.difficulty !== f.difficulty) continue;
    if (f.exam && !q.exams.includes(f.exam)) continue;
    if (f.board && q.boards.length && !q.boards.some((b) => b.toLowerCase().startsWith(f.board!.toLowerCase()))) continue;
    if (f.type && q.type !== f.type) continue;
    let s = 1;
    if (terms.length) {
      s = 0; const t = text[i];
      for (const w of terms) { if (t.includes(` ${w}`) || t.startsWith(w)) s += q.topic.toLowerCase().includes(w) ? 3 : q.subject.toLowerCase().includes(w) ? 2 : 1; }
      if (s < Math.max(1, Math.ceil(terms.length / 2))) continue;
    }
    if (q.source.kind === "curated") s += 0.5;
    out.push({ q, s });
  }
  out.sort((a, b) => b.s - a.s);
  // Spread topics: interleave so one generator doesn't fill the first page.
  const seen = new Map<string, number>();
  const ranked = out.map((x) => { const k = x.q.topic; const n = seen.get(k) || 0; seen.set(k, n + 1); return { ...x, r: x.s - n * 0.15 }; }).sort((a, b) => b.r - a.r);
  return { total: ranked.length, items: ranked.slice(offset, offset + limit).map((x) => x.q) };
}

export function practice(o: { level?: string; subjects?: string[]; difficulty?: string; n?: number; seed?: number }) {
  const { all } = bank();
  o = { ...o, level: normLevel(o.level) };
  const pool = all.filter((q) => (!o.level || q.level === o.level) && (!o.subjects?.length || o.subjects.includes(q.subject)) && (!o.difficulty || q.difficulty === o.difficulty) && q.type === "mcq");
  let s = (o.seed || Date.now()) >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const picked: Question[] = []; const topics = new Map<string, number>();
  for (const q of [...pool].sort(() => rnd() - 0.5)) { if (picked.length >= (o.n || 10)) break; const c = topics.get(q.topic) || 0; if (c >= 3) continue; topics.set(q.topic, c + 1); picked.push(q); }
  return picked;
}

export function related(q: Question, n = 4) {
  return bank().all.filter((x) => x.id !== q.id && x.level === q.level && x.topic === q.topic).slice(0, n);
}
