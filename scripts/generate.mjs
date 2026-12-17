// Grows the question bank. Run with no args for the daily batch (seeded by date, so reruns are idempotent),
// or GEN_SEED=n GEN_PER=k to add a specific batch. Existing questions are kept; duplicates are dropped by hash.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { GEN, rng } from "./generators.mjs";
import { CURATED } from "./curated.mjs";

const DIR = new URL("../data/questions/", import.meta.url);
mkdirSync(DIR, { recursive: true });
const day = Math.floor(Date.now() / 86400000);
const seed = Number(process.env.GEN_SEED || day);
const per = Number(process.env.GEN_PER || 6);
const CAP = Number(process.env.GEN_CAP || 400); // per generator per level, so the bank stays varied rather than huge
const SCHOOL_BOARDS = ["CBSE", "ICSE / ISC", "State board"];
const hid = (s) => createHash("sha1").update(s).digest("hex").slice(0, 10);

const shards = {};
const load = (lvl) => (shards[lvl] ??= existsSync(new URL(`${lvl}.json`, DIR)) ? JSON.parse(readFileSync(new URL(`${lvl}.json`, DIR), "utf8")) : []);
let added = 0;
const add = (q) => {
  const list = load(q.level);
  if (list.some((x) => x.id === q.id)) return;
  list.push(q); added++;
};

for (const [gid, g] of Object.entries(GEN)) {
  for (const level of g.levels) {
    const have = load(level).filter((x) => x.gen === gid).length;
    if (have >= CAP) continue;
    const r = rng(seed * 7919 + gid.length * 131 + level.length * 17 + [...gid].reduce((a, c) => a + c.charCodeAt(0), 0) + [...level].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    for (let i = 0; i < per; i++) {
      const q = g.make(r);
      if (!q || q.options === undefined && q.type === "mcq") continue;
      add({ id: `${level}-${hid(level + q.q)}`, level, subject: g.subject, topic: g.topic, gen: gid, boards: /^(ug|pg)$/.test(level) ? [] : SCHOOL_BOARDS, exams: g.exam || [], added: new Date(day * 86400000).toISOString().slice(0, 10), ...q });
    }
  }
}
for (const [level, subject, topic, difficulty, q, answer, solution, options] of CURATED) {
  add({ id: `${level}-${hid(level + q)}`, level, subject, topic, type: options ? "mcq" : "short", difficulty, q, options, answer, solution, marks: difficulty === "hard" ? 3 : difficulty === "medium" ? 2 : 1, boards: /^(ug|pg)$/.test(level) ? [] : SCHOOL_BOARDS, exams: [], source: { kind: "curated", name: `Oscar Study concept bank, ${subject}`, ref: `Aligned to the NCERT ${subject} syllabus` }, added: "2026-12-17" });
}
for (const [lvl, list] of Object.entries(shards)) writeFileSync(new URL(`${lvl}.json`, DIR), JSON.stringify(list));
console.log(`added ${added} questions (seed ${seed})`);
