// Grows the question bank. Run with no args for the daily batch (seeded by date, so reruns are idempotent),
// or GEN_SEED=n GEN_PER=k to add a specific batch. Existing questions are kept; duplicates are dropped by hash.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { GEN, rng } from "./generators.mjs";
import { CURATED } from "./curated.mjs";
import { GEN_ICSE } from "./icse.mjs";
import { CURATED_ICSE } from "./curated-icse.mjs";
import { GEN_ICSE3 } from "./icse-gen3.mjs";
import { GEN_ICSE2 } from "./icse-more.mjs";
import { CURATED_ICSE2 } from "./curated-icse-2.mjs";

const DIR = new URL("../data/questions/", import.meta.url);
mkdirSync(DIR, { recursive: true });
const day = Math.floor(Date.now() / 86400000);
const seed = Number(process.env.GEN_SEED || day);
const per = Number(process.env.GEN_PER || 6);
const perIcse = Number(process.env.GEN_PER_ICSE || per);
const CAP = Number(process.env.GEN_CAP || 400); // per generator per level, so the bank stays varied rather than huge
// Chalk is ICSE and ISC only: Classes 1 to 10 follow CISCE (ICSE), 11 and 12 follow ISC.
const boardsFor = (lvl) => (/^(ug|pg)$/.test(lvl) ? [] : /^(11|12)$/.test(lvl) ? ["ISC"] : ["ICSE"]);
const SUBJECT = { Maths: "Mathematics", "Social science": "Geography", Science: "Science" };
const subj = (s, lvl) => (s === "Computer science" ? (/^(11|12|ug)$/.test(lvl) ? "Computer Science" : "Computer Applications") : SUBJECT[s] || s);
const cls = (lvl) => (/^\d+$/.test(lvl) ? `Class ${["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][+lvl]}` : lvl.toUpperCase());
const icseRef = (q) => q.source.kind === "generated" ? `CISCE ${/^(11|12)$/.test(q.level) ? "ISC" : /^(9|10)$/.test(q.level) ? "ICSE" : "curriculum"} ${cls(q.level)}, ${q.subject}` : `Set against the CISCE ${q.subject} syllabus, ${cls(q.level)}`;
const ALL = { ...GEN, ...GEN_ICSE, ...GEN_ICSE2, ...GEN_ICSE3 };
const hid = (s) => createHash("sha1").update(s).digest("hex").slice(0, 10);

const shards = {};
const load = (lvl) => (shards[lvl] ??= existsSync(new URL(`${lvl}.json`, DIR)) ? JSON.parse(readFileSync(new URL(`${lvl}.json`, DIR), "utf8")) : []);
for (const f of ["pre-kg","lkg","ukg","1","2","3","4","5","6","7","8","9","10","11","12","ug"]) load(f);
let added = 0;
const add = (q) => {
  const list = load(q.level);
  if (list.some((x) => x.id === q.id)) return;
  list.push(q); added++;
};

for (const [gid, g] of Object.entries(ALL)) {
  for (const level of g.levels) {
    const have = load(level).filter((x) => x.gen === gid).length;
    if (have >= CAP) continue;
    const r = rng(seed * 7919 + gid.length * 131 + level.length * 17 + [...gid].reduce((a, c) => a + c.charCodeAt(0), 0) + [...level].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    const k = GEN_ICSE[gid] || GEN_ICSE2[gid] || GEN_ICSE3[gid] ? perIcse : per;
    for (let i = 0; i < k; i++) {
      const q = g.make(r);
      if (!q || q.options === undefined && q.type === "mcq") continue;
      add({ id: `${level}-${hid(level + q.q)}`, level, subject: subj(g.subject, level), topic: g.topic, gen: gid, boards: boardsFor(level), exams: level === "ug" ? g.exam || [] : [], added: new Date(day * 86400000).toISOString().slice(0, 10), ...q });
    }
  }
}
for (const [level, subject, topic, difficulty, q, answer, solution, options] of CURATED) {
  add({ id: `${level}-${hid(level + q)}`, level, subject, topic, type: options ? "mcq" : "short", difficulty, q, options, answer, solution, marks: difficulty === "hard" ? 3 : difficulty === "medium" ? 2 : 1, boards: boardsFor(level), exams: [], source: { kind: "curated", name: `Chalk concept bank, ${subject}` }, added: "2026-12-17" });
}
for (const [level, subject, topic, difficulty, q, answer, solution, options] of [...CURATED_ICSE, ...CURATED_ICSE2]) {
  const r = rng([...q].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  add({ id: `${level}-${hid(level + q)}`, level, subject, topic, type: "mcq", difficulty, q, options: r.shuffle(options), answer, solution, marks: difficulty === "hard" ? 3 : difficulty === "medium" ? 2 : 1, boards: boardsFor(level), exams: [], source: { kind: "curated", name: `Chalk ICSE concept bank, ${subject}` }, added: "2026-12-17" });
}
// Normalise everything to ICSE and ISC: boards, subject names, exam tags and syllabus references.
for (const lvl of Object.keys(shards)) for (const q of shards[lvl]) {
  q.boards = boardsFor(q.level); q.subject = subj(q.subject, q.level);
  // ICSE teaches science as Physics, Chemistry and Biology from Class VI, so general Science items move by topic.
  if (q.subject === "Science" && /^(6|7|8|9|10)$/.test(q.level)) q.subject = /light|electric|force|pressure|sound|gravit|motion|energy|magnet|heat|measure/i.test(q.topic) ? "Physics" : /separat|acid|atom|molecul|chemical|matter|element|reaction|metal|water|air/i.test(q.topic) ? "Chemistry" : "Biology";
  if (q.level !== "ug") q.exams = [];
  q.source.name = q.source.name.replace("Oscar Study", "Chalk");
  if (q.level !== "ug") q.source.ref = icseRef(q);
  // Write "x²" and "+ x", never "1x²" or "+ 1x".
  const tidy = (v) => typeof v === "string" ? v.replace(/(^|[\s(+\-−=])1([xy])(?=[²³\s+\-−=),]|$)/g, "$1$2") : v;
  q.q = tidy(q.q); q.answer = tidy(q.answer); q.solution = tidy(q.solution); if (q.options) q.options = q.options.map(tidy);
}
for (const [lvl, list] of Object.entries(shards)) writeFileSync(new URL(`${lvl}.json`, DIR), JSON.stringify(list));
console.log(`added ${added} questions (seed ${seed})`);
