"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { QuestionCard, type QC } from "./QuestionCard";
import { readProfile, LEVEL_OPTIONS, boardOf, levelName, readDays, dayKey } from "@/lib/progress";
import { SubjectIcon, IconArrow } from "./icons";

type Item = QC & { subject: string; difficulty: string };
/** Practice sets: choose class, subjects and difficulty, answer, then see a topic breakdown. */
export function Practice({ subjects }: { subjects: Record<string, string[]> }) {
  const [level, setLevel] = useState<string | null>(null); const [picked, setPicked] = useState<string[]>([]); const [diff, setDiff] = useState(""); const [size, setSize] = useState(10);
  const [items, setItems] = useState<Item[] | null>(null); const [i, setI] = useState(0); const [answered, setAnswered] = useState(false);
  const [log, setLog] = useState<{ topic: string; subject: string; ok: boolean }[]>([]); const [phase, setPhase] = useState<"setup" | "run" | "done">("setup");
  useEffect(() => {
    const u = new URLSearchParams(location.search); const p = readProfile();
    const lv = u.get("level") || p.level || "10"; setLevel(lv);
    const s = (u.get("subjects") || p.subjects.join(",")).split(",").filter((x) => subjects[lv]?.includes(x)); setPicked(s);
    if (u.get("subjects")) start(lv, s, "", 10);
  }, []); // eslint-disable-line
  const start = (lv = level!, sj = picked, d = diff, n = size) => {
    setPhase("run"); setItems(null); setI(0); setLog([]); setAnswered(false);
    fetch(`/api/practice?level=${lv}&n=${n}${sj.length ? `&subjects=${encodeURIComponent(sj.join(","))}` : ""}${d ? `&difficulty=${d}` : ""}&seed=${Date.now() % 1e9}`).then((r) => r.json()).then((j) => setItems(j.items || []));
  };
  useEffect(() => {
    if (phase !== "run" || !answered) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Enter") next(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }); // eslint-disable-line
  if (!level) return null;
  const list = subjects[level] || [];
  const next = () => { if (!items) return; if (i >= items.length - 1) setPhase("done"); else { setI(i + 1); setAnswered(false); } };

  if (phase === "setup") return (
    <div>
      <h1 className="display" style={{ fontSize: "clamp(34px, 5vw, 48px)" }}>Practise</h1>
      <p className="lede" style={{ marginTop: 10 }}>Short sets with the working shown after every answer. {boardOf(level)} {levelName(level)}.</p>
      <div className="stack" style={{ gap: 22, marginTop: 30 }}>
        <div><div className="h3" style={{ marginBottom: 10 }}>Class</div><select className="sel" value={level} onChange={(e) => { setLevel(e.target.value); setPicked([]); }} aria-label="Class">{LEVEL_OPTIONS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></div>
        <div>
          <div className="row between" style={{ marginBottom: 10 }}><span className="h3">Subjects</span>{picked.length > 0 && <button className="btn quiet sm" onClick={() => setPicked([])}>Clear</button>}</div>
          <div className="chips">{list.map((s) => <button key={s} className="chip" aria-pressed={picked.includes(s)} onClick={() => setPicked(picked.includes(s) ? picked.filter((x) => x !== s) : [...picked, s])}><SubjectIcon subject={s} size={18} />{s}</button>)}</div>
          <p className="faint" style={{ fontSize: 13.5, margin: "10px 0 0" }}>{picked.length ? `${picked.length} selected` : "None selected means a mix of every subject."}</p>
        </div>
        <div className="row" style={{ gap: 24 }}>
          <div><div className="h3" style={{ marginBottom: 10 }}>Difficulty</div><div className="seg">{[["", "Mixed"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]].map(([v, l]) => <button key={v} aria-pressed={diff === v} onClick={() => setDiff(v)}>{l}</button>)}</div></div>
          <div><div className="h3" style={{ marginBottom: 10 }}>Length</div><div className="seg">{[10, 20, 30].map((v) => <button key={v} aria-pressed={size === v} onClick={() => setSize(v)}>{v} questions</button>)}</div></div>
        </div>
        <div className="row"><button className="btn primary lg" onClick={() => start()}>Start practising<IconArrow size={17} /></button><Link className="btn lg" href={`/paper?level=${level}`}>Sit a timed paper instead</Link></div>
      </div>
    </div>
  );

  if (phase === "run") {
    if (items === null) return <p className="muted">Picking questions…</p>;
    if (!items.length) return <div className="card empty"><h2 className="h2">Nothing to practise here yet</h2><p className="muted">Try another subject or difficulty.</p><button className="btn" onClick={() => setPhase("setup")}>Change the set</button></div>;
    const q = items[i]; const right = log.filter((x) => x.ok).length;
    return (
      <div>
        <div className="row between" style={{ fontSize: 14 }}>
          <span className="row" style={{ gap: 8 }}><SubjectIcon subject={q.subject} size={18} /><span>{q.subject}</span><span className="faint">·</span><span className="muted">{q.topic}</span></span>
          <span className="muted num">{i + 1} of {items.length} · {right} right</span>
        </div>
        <div className="meter" style={{ marginTop: 12 }}><i style={{ width: `${((i + (answered ? 1 : 0)) / items.length) * 100}%` }} /></div>
        <QuestionCard key={q.id} q={q} keys onDone={(ok) => { setAnswered(true); setLog((l) => [...l, { topic: q.topic, subject: q.subject, ok }]); }} />
        <div className="row between" style={{ marginTop: 20 }}>
          <button className="btn quiet sm" onClick={() => setPhase("done")}>End the set</button>
          <button className="btn primary" disabled={!answered} onClick={next}>{i === items.length - 1 ? "See results" : "Next question"}<IconArrow size={16} /></button>
        </div>
      </div>
    );
  }

  const right = log.filter((x) => x.ok).length; const topics = new Map<string, { n: number; ok: number }>();
  for (const x of log) { const t = topics.get(x.topic) || { n: 0, ok: 0 }; topics.set(x.topic, { n: t.n + 1, ok: t.ok + (x.ok ? 1 : 0) }); }
  const miss = [...topics].filter(([, v]) => v.ok < v.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n);
  const today = readDays()[dayKey()] || 0; const goal = readProfile().dailyGoal || 10;
  return (
    <div>
      <h1 className="display" style={{ fontSize: "clamp(34px, 5vw, 48px)" }}>{log.length ? `${right} of ${log.length}` : "Set ended"}</h1>
      <p className="lede" style={{ marginTop: 10 }}>{!log.length ? "No answers this time." : right === log.length ? "Every one right. Try a harder set or a timed paper." : `Worth another look: ${miss.slice(0, 3).map(([t]) => t.toLowerCase()).join(", ")}.`} {today >= goal ? "Today's goal is done." : `${goal - today} more today to reach your goal.`}</p>
      {log.length > 0 && <div className="card breakdown" style={{ marginTop: 26, padding: 20 }}>{[...topics].map(([t, v]) => <div key={t} className="line"><span>{t}</span><span className={`meter ${v.ok === v.n ? "ok" : v.ok ? "warn" : "bad"}`}><i style={{ width: `${(v.ok / v.n) * 100}%` }} /></span><span>{v.ok}/{v.n}</span></div>)}</div>}
      <div className="row" style={{ marginTop: 22 }}>
        <button className="btn primary" onClick={() => start()}>Another set</button>
        {miss[0] && <Link className="btn" href={`/search?level=${level}&q=${encodeURIComponent(miss[0][0])}`}>Study {miss[0][0].toLowerCase()}</Link>}
        <button className="btn quiet" onClick={() => setPhase("setup")}>Change the set</button>
      </div>
    </div>
  );
}
