"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type StudyProfile = {
  done?: boolean; level?: string; board?: string; state?: string; subjects: string[]; goal?: string; exam?: string;
  personalize: boolean; city?: string;
  usage?: { visits: number; hours: number[]; first: number; last: number };
  topics?: Record<string, { seen: number; right: number }>;
};
const KEY = "study.profile";
const EMPTY: StudyProfile = { subjects: [], personalize: false };
export function readProfile(): StudyProfile { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return EMPTY; } }
export function writeProfile(p: StudyProfile) { localStorage.setItem(KEY, JSON.stringify(p)); window.dispatchEvent(new Event("study:profile")); }
export function useProfile(): [StudyProfile | null, (p: StudyProfile) => void] {
  const [p, setP] = useState<StudyProfile | null>(null);
  useEffect(() => { const f = () => setP(readProfile()); f(); window.addEventListener("study:profile", f); return () => window.removeEventListener("study:profile", f); }, []);
  return [p, writeProfile];
}
/** Practice results: per-topic accuracy, kept on this device. */
export function recordAnswer(topic: string, right: boolean) {
  const p = readProfile(); const t = { ...(p.topics || {}) }; const c = t[topic] || { seen: 0, right: 0 };
  t[topic] = { seen: c.seen + 1, right: c.right + (right ? 1 : 0) }; writeProfile({ ...p, topics: t });
}

const LEVELS = [["pre-kg", "Pre-KG"], ["lkg", "LKG"], ["ukg", "UKG"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), `Grade ${i + 1}`]), ["ug", "University"]] as const;
const BOARDS = ["CBSE", "ICSE / ISC", "State board", "IB", "Cambridge"];
const STATES = ["Karnataka", "Maharashtra", "Tamil Nadu", "Kerala", "Andhra Pradesh", "Telangana", "Uttar Pradesh", "West Bengal", "Other"];
const SUBJECTS_BY: Record<string, string[]> = {
  early: ["Maths", "English", "EVS", "General awareness"],
  primary: ["Maths", "English", "EVS", "Hindi"],
  middle: ["Maths", "Science", "Social science", "English", "Hindi"],
  senior: ["Maths", "Physics", "Chemistry", "Biology", "Economics", "Accountancy", "English", "Computer science"],
  ug: ["Maths", "Computer science", "Electrical engineering", "Economics", "Management", "Law", "Medicine"],
};
const band = (l?: string) => !l ? "middle" : /pre-kg|lkg|ukg/.test(l) ? "early" : l === "ug" ? "ug" : Number(l) <= 5 ? "primary" : Number(l) <= 10 ? "middle" : "senior";
const GOALS = [["daily", "Daily practice"], ["boards", "Board exams"], ["entrance", "JEE, NEET or CUET"], ["homework", "Homework help"], ["teach", "I teach or I'm a parent"]] as const;

export function Onboarding({ onClose }: { onClose: () => void }) {
  const [p, setP] = useState<StudyProfile>(() => readProfile());
  const [i, setI] = useState(0);
  const school = p.level && p.level !== "ug";
  const steps = ["level", ...(school ? ["board"] : []), "subjects", "goal", "privacy"];
  const step = steps[Math.min(i, steps.length - 1)];
  useEffect(() => {
    // Suggest the state board from the network's region; the user can change it and nothing is stored unless they finish.
    fetch("/api/context").then((r) => r.json()).then((c) => { if (c?.country === "IN") setP((x) => ({ ...x, city: c.city, state: x.state || STATES.find((s) => c.region && s.toLowerCase().startsWith(String(c.region).toLowerCase().slice(0, 4))) })); }).catch(() => {});
  }, []);
  const done = (skip = false) => { writeProfile({ ...(skip ? readProfile() : p), done: true, usage: p.personalize ? { visits: 1, hours: Array.from({ length: 24 }, (_, h) => (h === new Date().getHours() ? 1 : 0)), first: Date.now(), last: Date.now() } : undefined }); onClose(); };
  const next = () => (i >= steps.length - 1 ? done() : setI(i + 1));
  const toggle = (s: string) => setP({ ...p, subjects: p.subjects.includes(s) ? p.subjects.filter((x) => x !== s) : [...p.subjects, s] });
  const T: Record<string, [string, string]> = {
    level: ["What are you studying?", "Questions, difficulty and papers match your level."],
    board: ["Which board?", p.city ? `We suggested a board for ${p.city}. Change it if it's wrong.` : "We'll show your board's papers first."],
    subjects: ["Pick your subjects", "Your practice sets and home page lean towards these."],
    goal: ["What's the goal?", "This sets how practice is paced."],
    privacy: ["Personalize Oscar Study?", "Off unless you switch it on. Everything stays on this device."],
  };
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="sheet-bg" role="dialog" aria-modal="true" aria-labelledby="ob-t" onClick={(e) => e.target === e.currentTarget && done(true)}>
      <div className="sheet">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="dots" aria-label={`Step ${i + 1} of ${steps.length}`}>{steps.map((s, k) => <i key={s} className={k <= i ? "on" : ""} />)}</div>
          <button className="navlink" onClick={() => done(true)}>Skip</button>
        </div>
        <h2 id="ob-t" style={{ marginTop: 20 }}>{T[step][0]}</h2>
        <p>{T[step][1]}</p>
        {step === "level" && <div className="chips" style={{ justifyContent: "flex-start" }}>{LEVELS.map(([id, l]) => <button key={id} className={`chip ${p.level === id ? "on" : ""}`} onClick={() => setP({ ...p, level: id, subjects: [] })}>{l}</button>)}</div>}
        {step === "board" && (
          <>
            <div className="chips" style={{ justifyContent: "flex-start" }}>{BOARDS.map((b) => <button key={b} className={`chip ${p.board === b ? "on" : ""}`} onClick={() => setP({ ...p, board: b })}>{b}</button>)}</div>
            {p.board === "State board" && <div className="chips" style={{ justifyContent: "flex-start" }}>{STATES.map((s) => <button key={s} className={`chip ${p.state === s ? "on" : "ghost"}`} onClick={() => setP({ ...p, state: s })}>{s}</button>)}</div>}
          </>
        )}
        {step === "subjects" && <div className="chips" style={{ justifyContent: "flex-start" }}>{SUBJECTS_BY[band(p.level)].map((s) => <button key={s} className={`chip ${p.subjects.includes(s) ? "on" : ""}`} onClick={() => toggle(s)}>{s}</button>)}</div>}
        {step === "goal" && <div className="chips" style={{ justifyContent: "flex-start" }}>{GOALS.map(([id, l]) => <button key={id} className={`chip ${p.goal === id ? "on" : ""}`} onClick={() => setP({ ...p, goal: id })}>{l}</button>)}</div>}
        {step === "privacy" && (
          <button role="switch" aria-checked={p.personalize} className="switch" onClick={() => setP({ ...p, personalize: !p.personalize })}>
            <span className="t"><b>Learn from how I study</b><span>Times you study, topics you get right or wrong, and your approximate city. Used to pick what to practise next.</span></span>
            <span className="knob"><i /></span>
          </button>
        )}
        <div className="row" style={{ marginTop: 26, justifyContent: "space-between" }}>
          <button className="btn" onClick={() => (i ? setI(i - 1) : done(true))}>{i ? "Back" : "Not now"}</button>
          <button className="btn primary" onClick={next}>{i >= steps.length - 1 ? "Start studying" : "Continue"}</button>
        </div>
      </div>
    </div>
  , document.body);
}

/** Opens onboarding on the first visit, and shows the current level in the header. */
export function ProfileButton() {
  const [p] = useProfile(); const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!p) return;
    if (!p.done && !sessionStorage.getItem("study.ob")) { sessionStorage.setItem("study.ob", "1"); setOpen(true); }
    if (p.done && p.personalize && p.usage && Date.now() - p.usage.last > 30 * 60_000) {
      const h = [...p.usage.hours]; h[new Date().getHours()]++;
      writeProfile({ ...p, usage: { ...p.usage, visits: p.usage.visits + 1, hours: h, last: Date.now() } });
    }
  }, [!!p, p?.done]); // eslint-disable-line
  const lvl = p?.level ? (LEVELS.find(([id]) => id === p.level)?.[1] || p.level) : null;
  return (
    <>
      <button className="btn profile-btn" onClick={() => setOpen(true)} aria-label="Your study profile">{lvl ? `${lvl}${p?.board ? ` · ${p.board === "State board" && p.state ? p.state : p.board}` : ""}` : "Personalize"}</button>
      {open && <Onboarding onClose={() => setOpen(false)} />}
    </>
  );
}
