// Builds data/meta.json: counts per level, subject, topic and difficulty, for the UI and the API.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { SOURCES_ICSE as SOURCES } from "./icse.mjs";
const DIR = new URL("../data/questions/", import.meta.url);
const meta = { updated: new Date().toISOString(), total: 0, levels: {}, subjects: {}, difficulty: {}, sources: SOURCES.length };
for (const f of readdirSync(DIR)) {
  const list = JSON.parse(readFileSync(new URL(f, DIR), "utf8")); const lvl = f.replace(".json", "");
  meta.levels[lvl] = { count: list.length, subjects: {} }; meta.total += list.length;
  for (const q of list) {
    meta.levels[lvl].subjects[q.subject] = (meta.levels[lvl].subjects[q.subject] || 0) + 1;
    meta.subjects[q.subject] = (meta.subjects[q.subject] || 0) + 1;
    meta.difficulty[q.difficulty] = (meta.difficulty[q.difficulty] || 0) + 1;
  }
}
writeFileSync(new URL("../data/meta.json", import.meta.url), JSON.stringify(meta, null, 1));
writeFileSync(new URL("../data/sources.json", import.meta.url), JSON.stringify(SOURCES, null, 1));
console.log(`${meta.total} questions across ${Object.keys(meta.levels).length} levels`);
