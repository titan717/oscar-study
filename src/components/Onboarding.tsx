"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { readProfile, writeProfile, useProfile, LEVEL_OPTIONS, boardOf, levelName, type StudyProfile } from "@/lib/progress";
import { SubjectIcon } from "./icons";

export { readProfile, writeProfile, useProfile, recordAnswer } from "@/lib/progress";
export type { StudyProfile } from "@/lib/progress";

const SUBJECTS_BY: Record<string, string[]> = {
  early: ["Mathematics", "English", "EVS", "General awareness"],
  primary: ["Mathematics", "English", "EVS", "Science", "Hindi"],
  middle: ["Mathematics", "Physics", "Chemistry", "Biology", "History and Civics", "Geography", "English", "Computer Applications"],
  senior: ["Mathematics", "Physics", "Chemistry", "Biology", "Computer Science", "Economics", "Accounts", "Commerce", "English"],
};
const band = (l?: string) => (!l ? "middle" : /pre-kg|lkg|ukg/.test(l) ? "early" : Number(l) <= 5 ? "primary" : Number(l) <= 10 ? "middle" : "senior");
const GOALS: [string, string, number][] = [["light", "10 questions a day", 10], ["steady", "25 questions a day", 25], ["boards", "Board exam prep, 50 a day", 50]];

export function Onboarding({ onClose }: { onClose: () => void }) {
  const [p, setP] = useState<StudyProfile>(() => readProfile());
  const [i, setI] = useState(0);
  const steps = ["level", "subjects", "goal", "privacy"] as const;
  const step = steps[i];
  const done = (skip = false) => {
    const base = skip ? readProfile() : p;
    writeProfile({ ...base, done: true, usage: base.personalize ? { visits: 1, hours: Array.from({ length: 24 }, (_, h) => (h === new Date().getHours() ? 1 : 0)), first: Date.now(), last: Date.now() } : undefined });
    onClose();
  };
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && done(true); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }); // eslint-disable-line
  const toggle = (s: string) => setP({ ...p, subjects: p.subjects.includes(s) ? p.subjects.filter((x) => x !== s) : [...p.subjects, s] });
  const T: Record<string, [string, string]> = {
    level: ["Which class are you in?", "Chalk follows the CISCE syllabus: ICSE up to Class 10, ISC for Classes 11 and 12."],
    subjects: ["Pick your subjects", `Practice and papers lean towards these. ${p.level ? `${boardOf(p.level)} ${levelName(p.level)}.` : ""}`],
    goal: ["Set a daily goal", "Your streak grows on every day you reach it. You can change it any time."],
    privacy: ["Learn from how you study?", "Off unless you switch it on. Everything stays on this device."],
  };
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="sheet-bg" role="dialog" aria-modal="true" aria-labelledby="ob-t" onClick={(e) => e.target === e.currentTarget && done(true)}>
      <div className="dialog">
        <div className="row between">
          <div className="dots" aria-label={`Step ${i + 1} of ${steps.length}`}>{steps.map((s, k) => <i key={s} className={k <= i ? "on" : ""} />)}</div>
          <button className="btn quiet sm" onClick={() => done(true)}>Skip</button>
        </div>
        <h2 id="ob-t">{T[step][0]}</h2>
        <p>{T[step][1]}</p>
        {step === "level" && <div className="chips">{LEVEL_OPTIONS.map(([id, l]) => <button key={id} className="chip" aria-pressed={p.level === id} onClick={() => setP({ ...p, level: id, subjects: [] })}>{l}</button>)}</div>}
        {step === "subjects" && <div className="chips">{SUBJECTS_BY[band(p.level)].map((s) => <button key={s} className="chip" aria-pressed={p.subjects.includes(s)} onClick={() => toggle(s)}><SubjectIcon subject={s} size={18} />{s}</button>)}</div>}
        {step === "goal" && <div className="stack">{GOALS.map(([id, l, n]) => <button key={id} className="switch" aria-checked={p.goal === id} role="radio" onClick={() => setP({ ...p, goal: id, dailyGoal: n })}><span className="t"><b>{l}</b></span><span className="knob"><i /></span></button>)}</div>}
        {step === "privacy" && (
          <button role="switch" aria-checked={p.personalize} className="switch" onClick={() => setP({ ...p, personalize: !p.personalize })}>
            <span className="t"><b>Personalise my practice</b><span>Remembers when you study and which topics you find hard, so Chalk can pick what to practise next.</span></span>
            <span className="knob"><i /></span>
          </button>
        )}
        <div className="row between" style={{ marginTop: 26 }}>
          <button className="btn" onClick={() => (i ? setI(i - 1) : done(true))}>{i ? "Back" : "Not now"}</button>
          <button className="btn primary" disabled={step === "level" && !p.level} onClick={() => (i >= steps.length - 1 ? done() : setI(i + 1))}>{i >= steps.length - 1 ? "Start studying" : "Continue"}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Opens onboarding on the first visit and shows the saved class in the header. */
export function ProfileButton() {
  const [p] = useProfile(); const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!p) return;
    if (!p.done && !sessionStorage.getItem("study.ob")) { sessionStorage.setItem("study.ob", "1"); setOpen(true); }
    if (p.done && p.personalize && p.usage && Date.now() - p.usage.last > 30 * 60_000) {
      const h = [...p.usage.hours]; h[new Date().getHours()]++;
      writeProfile({ ...p, usage: { ...p.usage, visits: p.usage.visits + 1, hours: h, last: Date.now() } });
    }
    const o = () => setOpen(true); addEventListener("chalk:profile", o); return () => removeEventListener("chalk:profile", o);
  }, [!!p, p?.done]); // eslint-disable-line
  return (
    <>
      <button className="btn sm" onClick={() => setOpen(true)} aria-label="Your class and subjects">{p?.level ? `${boardOf(p.level)} · ${levelName(p.level)}` : "Choose class"}</button>
      {open && <Onboarding onClose={() => setOpen(false)} />}
    </>
  );
}
