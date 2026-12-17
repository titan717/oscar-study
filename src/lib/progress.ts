"use client";
/* Progress kept on this device: study days for the streak, topic accuracy and finished papers. */
import { useEffect, useState } from "react";

export type StudyProfile = {
  done?: boolean; level?: string; subjects: string[]; goal?: string; personalize: boolean; city?: string; dailyGoal?: number;
  usage?: { visits: number; hours: number[]; first: number; last: number };
  topics?: Record<string, { seen: number; right: number }>;
};
export type PaperResult = { at: number; title: string; level: string; subject: string; got: number; total: number; minutes: number; used: number; sections: Record<string, [number, number]> };
const KEY = "study.profile", DAYS = "chalk.days", PAPERS = "chalk.papers";
const EMPTY: StudyProfile = { subjects: [], personalize: false };
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const emit = () => window.dispatchEvent(new Event("study:profile"));
export const readProfile = (): StudyProfile => ({ ...EMPTY, ...read(KEY, {}) });
export function writeProfile(p: StudyProfile) { localStorage.setItem(KEY, JSON.stringify(p)); emit(); }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const readDays = (): Record<string, number> => read(DAYS, {});
export const readPapers = (): PaperResult[] => read(PAPERS, []);
/** One answered question: counts towards today's goal and the topic's accuracy. */
export function recordAnswer(topic: string, right: boolean) {
  const p = readProfile(); const t = { ...(p.topics || {}) }; const c = t[topic] || { seen: 0, right: 0 };
  t[topic] = { seen: c.seen + 1, right: c.right + (right ? 1 : 0) };
  const d = readDays(); d[dayKey()] = (d[dayKey()] || 0) + 1; localStorage.setItem(DAYS, JSON.stringify(d));
  writeProfile({ ...p, topics: t });
}
export function recordPaper(r: PaperResult) { localStorage.setItem(PAPERS, JSON.stringify([r, ...readPapers()].slice(0, 40))); emit(); }
export function streakOf(days: Record<string, number>) {
  let n = 0; const d = new Date(); if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function useProgress() {
  const [s, set] = useState<{ profile: StudyProfile; days: Record<string, number>; papers: PaperResult[] } | null>(null);
  useEffect(() => { const f = () => set({ profile: readProfile(), days: readDays(), papers: readPapers() }); f(); window.addEventListener("study:profile", f); window.addEventListener("storage", f); return () => { window.removeEventListener("study:profile", f); window.removeEventListener("storage", f); }; }, []);
  return s;
}
export function useProfile(): [StudyProfile | null, (p: StudyProfile) => void] { const s = useProgress(); return [s?.profile || null, writeProfile]; }
export const LEVEL_OPTIONS: [string, string][] = [["pre-kg", "Pre-KG"], ["lkg", "LKG"], ["ukg", "UKG"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), `Class ${i + 1}`] as [string, string])];
export const boardOf = (l?: string) => (l && /^(11|12)$/.test(l) ? "ISC" : "ICSE");
export const levelName = (l?: string) => LEVEL_OPTIONS.find(([id]) => id === l)?.[1] || (l === "ug" ? "University" : l || "");
