import { test } from "node:test";
import assert from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
const DIR = new URL("../data/questions/", import.meta.url);
const all = readdirSync(DIR).flatMap((f) => JSON.parse(readFileSync(new URL(f, DIR), "utf8")));
test("every question is well formed", () => {
  const ids = new Set();
  for (const q of all) {
    assert.ok(q.id && !ids.has(q.id), `dup id ${q.id}`); ids.add(q.id);
    for (const k of ["level", "subject", "topic", "difficulty", "q", "answer", "solution", "source"]) assert.ok(q[k] !== undefined && q[k] !== "", `${q.id} missing ${k}`);
    assert.ok(!/\b(undefined|NaN|Infinity)\b/.test([q.q, q.answer, q.solution, ...(q.options || [])].join(" | ")), `${q.id} has a bad value: ${q.q} | ${q.answer}`);
    if (q.type === "mcq") { assert.equal(q.options.length, 4, `${q.id} options ${q.options}`); assert.equal(new Set(q.options).size, 4, `${q.id} dup options ${q.options}`); assert.ok(q.options.includes(q.answer), `${q.id} answer not in options`); }
  }
});
test("covers Pre-KG to university", () => {
  const lv = new Set(all.map((q) => q.level));
  for (const l of ["pre-kg", "lkg", "ukg", "1", "5", "10", "12", "ug"]) assert.ok(lv.has(l), l);
});
