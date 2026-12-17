"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const IDEAS = ["Class 10 quadratic equations", "Ohm's law numericals", "JEE kinematics", "NEET genetics", "Grade 3 multiplication", "Pre-KG counting", "GATE algorithms", "CBSE trigonometry"];
export function AskBox({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  const r = useRouter(); const [q, setQ] = useState(initial);
  const go = (v = q) => r.push(`/search?q=${encodeURIComponent(v.trim())}`);
  return (
    <>
      <form className="ask" style={compact ? { margin: 0, maxWidth: "none" } : undefined} onSubmit={(e) => { e.preventDefault(); go(); }} role="search">
        <label htmlFor="ask" className="sr" style={{ position: "absolute", left: -9999 }}>Search questions</label>
        <input id="ask" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a topic, chapter or exam" autoComplete="off" enterKeyHint="search" />
        <button className="go" aria-label="Search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
      </form>
      {!compact && <div className="chips">{IDEAS.map((i) => <button key={i} className="chip ghost" onClick={() => go(i)}>{i}</button>)}</div>}
    </>
  );
}
