"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useProfile } from "./Onboarding";

type Q = { id: string; q: string; topic: string; subject: string; difficulty: string };
/** Personal shelf on the home page: questions for the saved level and subjects, weakest topics first. */
export function ForYou() {
  const [p] = useProfile(); const [items, setItems] = useState<Q[]>([]);
  useEffect(() => {
    if (!p?.done || !p.level) return;
    const weak = Object.entries(p.topics || {}).filter(([, v]) => v.seen >= 2 && v.right / v.seen < 0.7).map(([k]) => k);
    const u = new URLSearchParams({ level: p.level, limit: "6", answers: "0" }); if (weak[0]) u.set("q", weak[0]); else if (p.subjects[0]) u.set("subject", p.subjects[0]);
    fetch(`/api/search?${u}`).then((r) => r.json()).then((j) => setItems(j.items || [])).catch(() => {});
  }, [p?.done, p?.level]); // eslint-disable-line
  if (!p?.done || !p.level || !items.length) return null;
  const weak = Object.entries(p.topics || {}).filter(([, v]) => v.seen >= 2 && v.right / v.seen < 0.7).map(([k]) => k);
  return (
    <section className="section"><div className="wrap">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div><h2>For you</h2><p className="sub" style={{ margin: 0 }}>{weak[0] ? `You've been finding ${weak[0].toLowerCase()} tricky. Here's more of it.` : "Picked for your level and subjects."}</p></div>
        <Link className="btn accent" href={`/practice?level=${p.level}${p.subjects.length ? `&subjects=${encodeURIComponent(p.subjects.join(","))}` : ""}`}>Start a 10 question set</Link>
      </div>
      <div className="grid wide" style={{ marginTop: 22 }}>
        {items.map((q) => <Link key={q.id} href={`/q/${q.id}`} className="card"><div className="meta">{q.subject} · {q.topic}</div><h3 style={{ marginTop: 6, fontWeight: 500 }}>{q.q}</h3></Link>)}
      </div>
    </div></section>
  );
}
