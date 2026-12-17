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
  ...Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1), label: `Class ${i + 1}`, short: `${i + 1}` })),
  { id: "ug", label: "University", short: "Uni" },
];
export const EXAMS: Record<string, string> = { "jee-main": "JEE Main", "jee-adv": "JEE Advanced", neet: "NEET", cuet: "CUET", gate: "GATE" };
/** Chalk is ICSE and ISC only: Classes 1 to 10 follow the CISCE ICSE curriculum, 11 and 12 follow ISC. */
export const boardOf = (level: string) => (level === "ug" ? "University" : /^(11|12)$/.test(level) ? "ISC" : "ICSE");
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
  const ranked = out.map((x) => { const k = x.q.topic, t = x.q.q.toLowerCase().replace(/[^a-z ]+/g, " ").split(/\s+/).filter(Boolean).slice(0, 4).join(" "); const n = seen.get(k) || 0, m = seen.get("~" + t) || 0; seen.set(k, n + 1); seen.set("~" + t, m + 1); return { ...x, r: x.s - n * 0.15 - m * 0.4 }; }).sort((a, b) => b.r - a.r);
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
  // Prefer different question shapes on the same topic, then fill with the rest.
  const st = (x: Question) => x.q.toLowerCase().replace(/[^a-z ]+/g, " ").split(/\s+/).filter(Boolean).slice(0, 4).join(" ");
  const pool = bank().all.filter((x) => x.id !== q.id && x.level === q.level && x.topic === q.topic);
  const seen = new Set([st(q)]); const first = pool.filter((x) => !seen.has(st(x)) && seen.add(st(x)));
  return [...first, ...pool.filter((x) => !first.includes(x))].slice(0, n);
}

export type PaperPart = { id: string; q: string; options?: string[]; answer: string; solution: string; marks: number; topic: string; kind: "mcq" | "written"; difficulty: string };
export type Paper = { title: string; level: string; subject: string; board: string; minutes: number; total: number; sections: { id: string; title: string; note: string; marks: number; questions: { n: number; marks: number; parts: PaperPart[] }[] }[] };
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx"];
export const roman = (i: number) => ROMAN[i] || String(i + 1);
/** Pattern for a full paper, from the CISCE specimen papers: ICSE 80 marks in 2 hours (Mathematics 2.5), ISC theory 70 marks in 3 hours. */
export function pattern(level: string, subject: string) {
  if (/^(9|10)$/.test(level)) return { marks: 80, minutes: subject === "Mathematics" ? 150 : 120, a: 40 };
  if (/^(11|12)$/.test(level)) return { marks: 70, minutes: 180, a: 28 };
  return { marks: 40, minutes: 60, a: 20 };
}
/** Builds a specimen-style paper: Section A is compulsory short questions, Section B longer questions in parts. */
export function paper(o: { level: string; subject?: string; length?: "full" | "half" | "sprint"; seed?: number }): Paper | null {
  const level = normLevel(o.level) || "10"; const { all } = bank();
  const inLevel = all.filter((q) => q.level === level);
  const subjects = [...new Set(inLevel.map((q) => q.subject))];
  const subject = o.subject && subjects.includes(o.subject) ? o.subject : subjects.sort((a, b) => inLevel.filter((q) => q.subject === b).length - inLevel.filter((q) => q.subject === a).length)[0];
  if (!subject) return null;
  const pool = inLevel.filter((q) => q.subject === subject);
  const pat = pattern(level, subject);
  const len = o.length || "half";
  const scale = len === "full" ? 1 : len === "half" ? 0.5 : 0;
  const total = len === "sprint" ? 20 : Math.round(pat.marks * scale);
  const minutes = len === "sprint" ? 25 : Math.round(pat.minutes * scale);
  const aMarks = len === "sprint" ? 10 : Math.round(pat.a * scale);
  let s = (o.seed || Date.now()) >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const shuffled = [...pool].sort(() => rnd() - 0.5); const used = new Set<string>(); const perTopic = new Map<string, number>(); const stems = new Set<string>();
  // Same template with different numbers ("Find the 6th term of the G.P. …") should appear once per paper.
  const stem = (q: Question) => q.q.toLowerCase().replace(/[^a-z ]+/g, " ").split(/\s+/).filter(Boolean).slice(0, 5).join(" ");
  const take = (ok: (q: Question) => boolean, cap = 3) => { for (const q of shuffled) { if (used.has(q.id) || !ok(q) || stems.has(stem(q))) continue; const c = perTopic.get(q.topic) || 0; if (c >= cap) continue; used.add(q.id); stems.add(stem(q)); perTopic.set(q.topic, c + 1); return q; } for (const q of shuffled) if (!used.has(q.id) && ok(q)) { used.add(q.id); return q; } return null; };
  const part = (q: Question, i: number, marks: number, kind: "mcq" | "written"): PaperPart => ({ id: q.id, q: q.q, options: kind === "mcq" ? q.options : undefined, answer: q.answer, solution: q.solution, marks, topic: q.topic, kind, difficulty: q.difficulty });
  // Section A: Question 1 is multiple choice, one mark each; Question 2 is short written answers, two marks each.
  const mcqN = Math.max(4, Math.round(aMarks * 0.5)); const shortN = Math.max(1, Math.round((aMarks - mcqN) / 2));
  const q1: PaperPart[] = []; for (let i = 0; i < mcqN; i++) { const q = take((x) => x.type === "mcq" && x.difficulty !== "hard"); if (q) q1.push(part(q, i, 1, "mcq")); }
  const q2: PaperPart[] = []; for (let i = 0; i < shortN; i++) { const q = take((x) => x.difficulty !== "hard"); if (q) q2.push(part(q, i, 2, "written")); }
  const A = [{ n: 1, parts: q1 }, { n: 2, parts: q2 }].filter((x) => x.parts.length).map((x) => ({ ...x, marks: x.parts.reduce((a, p) => a + p.marks, 0) }));
  // Section B: questions of about ten marks, each in three parts of 3, 3 and 4 marks.
  const bMarks = total - A.reduce((a, x) => a + x.marks, 0); const B: { n: number; marks: number; parts: PaperPart[] }[] = [];
  let left = bMarks, n = 3;
  while (left > 0) {
    const plan = left >= 10 ? [3, 3, 4] : left === 9 ? [3, 3, 3] : left === 8 ? [4, 4] : left === 7 ? [3, 4] : left === 6 ? [3, 3] : [left];
    const parts: PaperPart[] = [];
    for (const m of plan) { const q = take((x) => (m >= 4 ? x.difficulty !== "easy" : true)); if (q) parts.push(part(q, parts.length, m, "written")); }
    if (!parts.length) break;
    const marks = parts.reduce((a, p) => a + p.marks, 0); B.push({ n: n++, marks, parts }); left -= marks;
  }
  const board = boardOf(level);
  const sections = [
    { id: "A", title: "Section A", note: "Attempt all questions from this section.", marks: A.reduce((a, x) => a + x.marks, 0), questions: A },
    { id: "B", title: "Section B", note: "Attempt all questions from this section. Show your working.", marks: B.reduce((a, x) => a + x.marks, 0), questions: B },
  ].filter((x) => x.questions.length);
  return { title: `${board} ${levelLabel(level)} ${subject}`, level, subject, board, minutes, total: sections.reduce((a, x) => a + x.marks, 0), sections };
}
