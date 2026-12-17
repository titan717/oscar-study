"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { QuestionCard, type QC } from "./QuestionCard";
import { readProfile } from "./Onboarding";

const LV: [string, string][] = [["pre-kg", "Pre-KG"], ["lkg", "LKG"], ["ukg", "UKG"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), `Grade ${i + 1}`] as [string, string]), ["ug", "University"]];
/** Ten-question sets for the saved level, with a score and the topics to revisit at the end. */
export function Practice() {
  const [level, setLevel] = useState<string | null>(null); const [subjects, setSubjects] = useState<string>("");
  const [items, setItems] = useState<(QC & { subject: string })[] | null>(null); const [i, setI] = useState(0);
  const [score, setScore] = useState<{ right: number; miss: string[] }>({ right: 0, miss: [] }); const [answered, setAnswered] = useState(false);
  useEffect(() => { const u = new URLSearchParams(location.search); const p = readProfile(); setLevel(u.get("level") || p.level || "10"); setSubjects(u.get("subjects") || p.subjects.join(",")); }, []);
  const load = (lv = level, sj = subjects) => { if (!lv) return; setItems(null); setI(0); setScore({ right: 0, miss: [] }); setAnswered(false); fetch(`/api/practice?level=${lv}&n=10${sj ? `&subjects=${encodeURIComponent(sj)}` : ""}`).then((r) => r.json()).then((j) => setItems(j.items || [])); };
  useEffect(() => { load(); }, [level]); // eslint-disable-line
  if (!level) return null;
  const done = items && i >= items.length;
  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 style={{ fontSize: 26, letterSpacing: "-0.03em", margin: 0 }}>Practice</h1>
        <select className="sel" value={level} onChange={(e) => { setSubjects(""); setLevel(e.target.value); }} aria-label="Level">{LV.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
      </div>
      {items === null && <p style={{ color: "var(--muted)" }}>Picking questions…</p>}
      {items && items.length === 0 && <div className="card" style={{ marginTop: 20 }}><h3>No multiple choice questions here yet</h3><p className="meta">Try another level or <button className="navlink" onClick={() => { setSubjects(""); load(level, ""); }}>all subjects</button>.</p></div>}
      {items && items.length > 0 && !done && (
        <>
          <div className="row" style={{ margin: "20px 0 4px", justifyContent: "space-between", color: "var(--muted)", fontSize: 14 }}><span>Question {i + 1} of {items.length} · {items[i].subject}</span><span>{score.right} correct</span></div>
          <div className="bar"><i style={{ width: `${(i / items.length) * 100}%` }} /></div>
          <QuestionCard key={items[i].id} q={items[i]} onDone={(ok) => { setAnswered(true); setScore((s) => ({ right: s.right + (ok ? 1 : 0), miss: ok ? s.miss : [...s.miss, items[i].topic] })); }} />
          <div className="row" style={{ marginTop: 18, justifyContent: "flex-end" }}><button className="btn primary" disabled={!answered} onClick={() => { setI(i + 1); setAnswered(false); }}>{i === items.length - 1 ? "See results" : "Next question"}</button></div>
        </>
      )}
      {done && items && (
        <div className="card" style={{ marginTop: 22, padding: 26 }}>
          <h2 style={{ margin: 0, fontSize: 30, letterSpacing: "-0.03em" }}>{score.right} / {items.length}</h2>
          <p className="meta" style={{ fontSize: 15 }}>{score.right === items.length ? "A perfect set." : score.miss.length ? `Revisit: ${[...new Set(score.miss)].join(", ")}.` : ""}</p>
          <div className="row" style={{ marginTop: 14 }}><button className="btn primary" onClick={() => load()}>Another set</button>{score.miss[0] && <Link className="btn" href={`/search?level=${level}&q=${encodeURIComponent(score.miss[0])}`}>Study {score.miss[0].toLowerCase()}</Link>}</div>
        </div>
      )}
    </div>
  );
}
