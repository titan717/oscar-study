import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const all = readdirSync(new URL("../data/questions/", import.meta.url)).flatMap((f) => JSON.parse(readFileSync(new URL(`../data/questions/${f}`, import.meta.url), "utf8")));

test("every multiple choice answer is one of its options, with no repeats", () => {
  for (const q of all) if (q.type === "mcq") { assert.ok(q.options.includes(q.answer), q.id); assert.equal(new Set(q.options).size, q.options.length, q.id); }
});
test("school questions are ICSE or ISC only", () => {
  for (const q of all) if (q.level !== "ug") { assert.deepEqual(q.boards, [/^(11|12)$/.test(q.level) ? "ISC" : "ICSE"], q.id); assert.deepEqual(q.exams, [], q.id); }
});
test("no unit coefficients like 1x² or + 1x", () => {
  for (const q of all) assert.ok(!/(^|[\s(+\-−=])1[xy](?=[²³\s+\-−=),]|$)/.test(q.q), `${q.id}: ${q.q}`);
});
test("no old brand names", () => {
  for (const q of all) assert.ok(!/Oscar Study/.test(JSON.stringify(q)), q.id);
});
