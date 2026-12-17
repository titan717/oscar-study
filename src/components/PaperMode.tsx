"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { readProfile, recordAnswer, recordPaper, LEVEL_OPTIONS, boardOf, levelName } from "@/lib/progress";
import { SubjectIcon, IconArrow, IconClock, IconCheck } from "./icons";

type Part = { id: string; q: string; options?: string[]; answer: string; solution: string; marks: number; topic: string; kind: "mcq" | "written"; difficulty: string };
type Paper = { title: string; level: string; subject: string; board: string; minutes: number; total: number; sections: { id: string; title: string; note: string; marks: number; questions: { n: number; marks: number; parts: Part[] }[] }[] };
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "xiv", "xv", "xvi", "xvii", "xviii", "xix", "xx"];
const LENGTHS: [string, string, string][] = [["sprint", "Sprint", "20 marks, 25 minutes"], ["half", "Half paper", "Half the marks and time"], ["full", "Full paper", "The specimen pattern"]];
const fmt = (s: number) => `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:` : ""}${String(Math.floor((s % 3600) / 60)).padStart(Math.floor(s / 3600) ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}`;

export function PaperMode({ subjects }: { subjects: Record<string, string[]> }) {
  const [level, setLevel] = useState<string | null>(null); const [subject, setSubject] = useState(""); const [length, setLength] = useState("half");
  const [paper, setPaper] = useState<Paper | null>(null); const [phase, setPhase] = useState<"setup" | "loading" | "sit" | "review">("setup");
  const [ans, setAns] = useState<Record<string, string>>({}); const [marks, setMarks] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(0); const [used, setUsed] = useState(0); const [saved, setSaved] = useState(false); const [err, setErr] = useState("");
  const started = useRef(0);
  useEffect(() => {
    const u = new URLSearchParams(location.search); const p = readProfile(); const lv = u.get("level") || p.level || "10"; setLevel(lv);
    const s = u.get("subject") || p.subjects.find((x) => subjects[lv]?.includes(x)) || subjects[lv]?.[0] || ""; setSubject(s);
  }, []); // eslint-disable-line
  // Clock: runs while sitting, hands the paper in at zero.
  useEffect(() => {
    if (phase !== "sit") return;
    const t = setInterval(() => { const gone = Math.floor((Date.now() - started.current) / 1000); const l = Math.max(0, (paper?.minutes || 0) * 60 - gone); setLeft(l); if (l === 0) submit(); }, 1000);
    return () => clearInterval(t);
  }); // eslint-disable-line
  useEffect(() => { if (phase !== "sit") return; const f = (e: BeforeUnloadEvent) => { e.preventDefault(); }; addEventListener("beforeunload", f); return () => removeEventListener("beforeunload", f); }, [phase]);
  const parts = useMemo(() => paper?.sections.flatMap((s) => s.questions.flatMap((q) => q.parts.map((p) => ({ ...p, section: s.id })))) || [], [paper]);
  if (!level) return null;

  const start = async () => {
    setPhase("loading"); setErr(""); setAns({}); setMarks({}); setSaved(false);
    const j = await fetch(`/api/paper?level=${level}&subject=${encodeURIComponent(subject)}&length=${length}&seed=${Date.now() % 1e9}`).then((r) => r.json()).catch(() => null);
    if (!j || j.error) { setErr(j?.error || "The paper couldn't be built. Try again."); setPhase("setup"); return; }
    setPaper(j); started.current = Date.now(); setLeft(j.minutes * 60); setPhase("sit"); scrollTo({ top: 0 });
  };
  function submit() {
    if (!paper) return;
    const m: Record<string, number> = {};
    for (const p of parts) if (p.kind === "mcq") { const ok = ans[p.id] === p.answer; m[p.id] = ok ? p.marks : 0; recordAnswer(p.topic, ok); }
    setMarks(m); setUsed(Math.round((Date.now() - started.current) / 1000)); setPhase("review"); scrollTo({ top: 0 });
  }
  const selfMark = (p: Part, v: number) => { setMarks((m) => ({ ...m, [p.id]: v })); recordAnswer(p.topic, v === p.marks); };

  if (phase === "setup" || phase === "loading") {
    const list = subjects[level] || [];
    return (
      <div>
        <h1 className="display" style={{ fontSize: "clamp(34px, 5vw, 48px)" }}>Paper mode</h1>
        <p className="lede" style={{ marginTop: 10 }}>A fresh paper in the CISCE specimen pattern, timed, then marked with a breakdown by section and topic.</p>
        <div className="stack" style={{ gap: 24, marginTop: 30 }}>
          <div><div className="h3" style={{ marginBottom: 10 }}>Class</div><select className="sel" value={level} onChange={(e) => { setLevel(e.target.value); setSubject(subjects[e.target.value]?.[0] || ""); }} aria-label="Class">{LEVEL_OPTIONS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></div>
          <div><div className="h3" style={{ marginBottom: 10 }}>Subject</div><div className="chips">{list.map((s) => <button key={s} className="chip" aria-pressed={subject === s} onClick={() => setSubject(s)}><SubjectIcon subject={s} size={18} />{s}</button>)}</div></div>
          <div><div className="h3" style={{ marginBottom: 10 }}>Length</div>
            <div className="mode-cards">{LENGTHS.map(([id, l, d]) => <button key={id} className="mode" aria-pressed={length === id} onClick={() => setLength(id)}><span className="mi"><IconClock size={18} /></span><b>{l}</b><p>{id === "full" ? (/^(9|10)$/.test(level) ? `80 marks, ${subject === "Mathematics" ? "2.5 hours" : "2 hours"}` : /^(11|12)$/.test(level) ? "70 marks, 3 hours" : "40 marks, 1 hour") : d}</p></button>)}</div>
          </div>
          {err && <p role="alert" style={{ color: "var(--bad)", margin: 0 }}>{err}</p>}
          <div className="row"><button className="btn primary lg" disabled={!subject || phase === "loading"} onClick={start}>{phase === "loading" ? "Setting the paper…" : "Start the paper"}<IconArrow size={17} /></button><Link className="btn lg" href="/papers">Official specimen papers</Link></div>
          <p className="faint" style={{ fontSize: 13.5, margin: 0 }}>The clock starts as soon as the paper opens. Questions come from the Chalk bank and follow the {boardOf(level)} pattern; they are not the council's own papers.</p>
        </div>
      </div>
    );
  }
  if (!paper) return null;

  const review = phase === "review";
  const done = parts.filter((p) => (ans[p.id] || "").trim()).length;
  const written = parts.filter((p) => p.kind === "written"); const unmarked = written.filter((p) => marks[p.id] === undefined).length;
  const got = Object.values(marks).reduce((a, b) => a + b, 0);
  const bySection = Object.fromEntries(paper.sections.map((s) => [s.id, [parts.filter((p) => p.section === s.id).reduce((a, p) => a + (marks[p.id] || 0), 0), s.marks] as [number, number]]));
  const byTopic = new Map<string, [number, number]>(); for (const p of parts) { const t = byTopic.get(p.topic) || [0, 0]; byTopic.set(p.topic, [t[0] + (marks[p.id] || 0), t[1] + p.marks]); }
  const save = () => { if (saved) return; recordPaper({ at: Date.now(), title: paper.title, level: paper.level, subject: paper.subject, got, total: paper.total, minutes: paper.minutes, used, sections: bySection }); setSaved(true); };

  return (
    <div>
      {!review && (
        <div className="timer" style={{ margin: "-36px calc(50% - 50vw) 0" }}><div className="wrap narrow">
          <span className={`clock ${left < 300 ? "low" : ""}`} role="timer" aria-live="off"><IconClock size={18} />{fmt(left)}</span>
          <span className="progress-line"><span className="meter"><i style={{ width: `${(done / parts.length) * 100}%` }} /></span></span>
          <span className="muted num hide-sm" style={{ fontSize: 13.5 }}>{done} of {parts.length} answered</span>
          <button className="btn primary sm" onClick={() => { if (done < parts.length && !confirm(`${parts.length - done} parts are unanswered. Hand the paper in anyway?`)) return; submit(); }}>Hand in</button>
        </div></div>
      )}

      {review && (
        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
          <div className="result-head">
            <Ring value={got} total={paper.total} />
            <div>
              <div className="muted" style={{ fontSize: 13.5 }}>{paper.title} · {used < 60 ? "under a minute" : `${Math.round(used / 60)} of ${paper.minutes} minutes`} used</div>
              <div className="display" style={{ fontSize: 40, marginTop: 6 }}>{got} of {paper.total}</div>
              <p className="muted" style={{ margin: "8px 0 0" }}>{unmarked ? `Mark your ${unmarked} written answer${unmarked === 1 ? "" : "s"} below against the solutions to finish the score.` : "Every answer is marked."}</p>
            </div>
          </div>
          <div className="breakdown" style={{ marginTop: 22 }}>
            {paper.sections.map((s) => <div key={s.id} className="line"><b>{s.title}</b><span className="meter"><i style={{ width: `${(bySection[s.id][0] / s.marks) * 100}%` }} /></span><span>{bySection[s.id][0]}/{s.marks}</span></div>)}
            <div className="faint" style={{ fontSize: 13, margin: "10px 0 2px" }}>By topic, weakest first</div>
            {[...byTopic].sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 6).map(([t, [a, b]]) => <div key={t} className="line"><span className="muted">{t}</span><span className={`meter ${a === b ? "ok" : a ? "warn" : "bad"}`}><i style={{ width: `${(a / b) * 100}%` }} /></span><span>{a}/{b}</span></div>)}
          </div>
          <div className="row" style={{ marginTop: 22 }}>
            <button className="btn primary" onClick={save} disabled={saved}>{saved ? <><IconCheck size={16} />Saved to your progress</> : unmarked ? "Save with unmarked as zero" : "Save result"}</button>
            <button className="btn" onClick={() => { setPhase("setup"); setPaper(null); }}>New paper</button>
            <Link className="btn quiet" href={`/practice?level=${paper.level}&subjects=${encodeURIComponent(paper.subject)}`}>Practise {paper.subject}</Link>
          </div>
        </div>
      )}

      <article className="sheet" style={{ marginTop: review ? 0 : 24 }}>
        <header className="sheet-head">
          <div className="row" style={{ justifyContent: "center", gap: 8, color: "var(--paper-muted)", fontSize: 13.5 }}><SubjectIcon subject={paper.subject} size={18} />{paper.board} · {levelName(paper.level)}</div>
          <h1 style={{ marginTop: 8 }}>{paper.subject}</h1>
          <div className="sheet-meta"><span>Maximum marks: {paper.total}</span><span>Time allowed: {paper.minutes >= 60 ? `${paper.minutes / 60} hour${paper.minutes === 60 ? "" : "s"}` : `${paper.minutes} minutes`}</span></div>
          <p className="rule">Answers to this paper must be written on the sheet. The intended marks for questions or parts of questions are given in brackets [ ].</p>
        </header>
        {paper.sections.map((s) => (
          <section key={s.id} id={`section-${s.id}`}>
            <h2>{s.title} ({s.marks} marks)</h2>
            <p className="note">{s.note}</p>
            {s.questions.map((q) => (
              <div key={q.n} className="pq">
                <div className="pq-n"><span>Question {q.n}</span>{review && <span className="num" style={{ fontWeight: 500, color: "var(--paper-muted)" }}>{q.parts.reduce((a, p) => a + (marks[p.id] || 0), 0)}/{q.marks}</span>}</div>
                {q.parts.map((p, k) => (
                  <div key={p.id} className="part">
                    <span className="pn">({ROMAN[k]})</span>
                    <p className="pt">{p.q}</p>
                    <span className="pm">[{p.marks}]</span>
                    <div className="body">
                      {p.kind === "mcq" && p.options ? (
                        <div className="p-opts">{p.options.map((o, i) => {
                          const st = review ? (o === p.answer ? "right" : ans[p.id] === o ? "wrong" : "") : "";
                          return <button key={o} className={`p-opt ${st}`} disabled={review} aria-pressed={ans[p.id] === o} onClick={() => setAns({ ...ans, [p.id]: o })}><span className="k">{"abcd"[i]}</span>{o}</button>;
                        })}</div>
                      ) : (
                        <textarea className="p-write" aria-label={`Answer to question ${q.n} part ${ROMAN[k]}`} readOnly={review} placeholder={review ? "No answer written" : "Write your answer and working"} value={ans[p.id] || ""} onChange={(e) => setAns({ ...ans, [p.id]: e.target.value })} />
                      )}
                      {review && (
                        <div className="p-sol">
                          <b>Answer</b><div className="ans">{p.answer}</div>
                          <b>Working</b><div style={{ whiteSpace: "pre-wrap" }}>{p.solution}</div>
                          {p.kind === "written" && (
                            <div className="selfmark" role="group" aria-label="Mark this answer">
                              <span>Your mark:</span>
                              {[...new Set([p.marks, Math.max(1, Math.floor(p.marks / 2)), 0])].map((v) => <button key={v} aria-pressed={marks[p.id] === v} onClick={() => selfMark(p, v)}>{v === p.marks ? `Full, ${v}` : v ? `Part, ${v}` : "None, 0"}</button>)}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </section>
        ))}
      </article>
      {!review && <div className="row" style={{ justifyContent: "flex-end", marginTop: 20 }}><button className="btn primary lg" onClick={() => { if (done < parts.length && !confirm(`${parts.length - done} parts are unanswered. Hand the paper in anyway?`)) return; submit(); }}>Hand in the paper</button></div>}
    </div>
  );
}

function Ring({ value, total }: { value: number; total: number }) {
  const r = 56, c = 2 * Math.PI * r, k = total ? value / total : 0;
  return (
    <svg className="ring" viewBox="0 0 132 132" role="img" aria-label={`${Math.round(k * 100)} percent`}>
      <circle cx="66" cy="66" r={r} fill="none" stroke="var(--surface2)" strokeWidth="9" />
      <circle cx="66" cy="66" r={r} fill="none" stroke="var(--accent)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${c * k} ${c}`} transform="rotate(-90 66 66)" style={{ transition: "stroke-dasharray .6s var(--ease)" }} />
      <text x="66" y="72" textAnchor="middle" fontSize="22" fontWeight="600" fill="var(--fg)">{Math.round(k * 100)}%</text>
    </svg>
  );
}
