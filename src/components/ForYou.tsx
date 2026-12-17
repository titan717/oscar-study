"use client";
import Link from "next/link";
import { useProgress, streakOf, dayKey, boardOf, levelName } from "@/lib/progress";
import { IconFlame, IconArrow } from "./icons";

const WD = ["S", "M", "T", "W", "T", "F", "S"];
/** Continue strip: streak, today's goal and what to revise, from progress kept on this device. */
export function ForYou() {
  const s = useProgress();
  if (!s || !s.profile.done || !s.profile.level) return null;
  const { profile: p, days, papers } = s;
  const goal = p.dailyGoal || 10; const today = days[dayKey()] || 0; const streak = streakOf(days);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { k: dayKey(d), w: WD[d.getDay()], today: i === 6 }; });
  const weak = Object.entries(p.topics || {}).filter(([, v]) => v.seen >= 2 && v.right / v.seen < 0.7).sort((a, b) => a[1].right / a[1].seen - b[1].right / b[1].seen)[0];
  const last = papers[0];
  const q = `level=${p.level}${p.subjects.length ? `&subjects=${encodeURIComponent(p.subjects.join(","))}` : ""}`;
  return (
    <section className="section" style={{ paddingTop: 56 }}><div className="wrap">
      <div className="section-head"><div><h2 className="h2">Welcome back</h2><p className="sub">{boardOf(p.level)} {levelName(p.level)}{p.subjects.length ? ` · ${p.subjects.slice(0, 3).join(", ")}${p.subjects.length > 3 ? ` and ${p.subjects.length - 3} more` : ""}` : ""}</p></div></div>
      <div className="continue">
        <div className="card" style={{ padding: 20 }}>
          <div className="row between"><span className="muted" style={{ fontSize: 13.5 }}>Today</span><span className="num muted" style={{ fontSize: 13.5 }}>{Math.min(today, goal)} of {goal}</span></div>
          <div className="stat-big" style={{ marginTop: 10 }}>{today >= goal ? "Goal reached" : `${goal - today} to go`}</div>
          <div className="meter" style={{ marginTop: 14 }}><i style={{ width: `${Math.min(100, (today / goal) * 100)}%` }} /></div>
          <div className="row" style={{ marginTop: 18 }}><Link className="btn primary" href={`/practice?${q}`}>Continue practising<IconArrow size={16} /></Link><Link className="btn" href={`/paper?level=${p.level}`}>Sit a paper</Link></div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          <div className="row between"><span className="muted" style={{ fontSize: 13.5 }}>Streak</span><IconFlame size={18} className={streak ? "" : "faint"} /></div>
          <div className="stat-big" style={{ marginTop: 10 }}>{streak} day{streak === 1 ? "" : "s"}</div>
          <div className="week">{week.map((d) => <i key={d.k} className={`${days[d.k] ? "on" : ""} ${d.today ? "today" : ""}`} title={d.k}>{d.w}</i>)}</div>
        </div>
        <div className="card" style={{ padding: 20 }}>
          {last ? (
            <>
              <div className="row between"><span className="muted" style={{ fontSize: 13.5 }}>Last paper</span><span className="pill">{Math.round((last.got / last.total) * 100)}%</span></div>
              <div className="stat-big" style={{ marginTop: 10 }}>{last.got} of {last.total}</div>
              <p className="muted" style={{ margin: "10px 0 0", fontSize: 13.5 }}>{last.title}</p>
            </>
          ) : weak ? (
            <>
              <div className="muted" style={{ fontSize: 13.5 }}>Revise next</div>
              <div className="h2" style={{ marginTop: 10 }}>{weak[0]}</div>
              <p className="muted" style={{ margin: "8px 0 14px", fontSize: 13.5 }}>{weak[1].right} of {weak[1].seen} right so far.</p>
              <Link className="btn sm" href={`/search?level=${p.level}&q=${encodeURIComponent(weak[0])}`}>Practise this topic</Link>
            </>
          ) : (
            <>
              <div className="muted" style={{ fontSize: 13.5 }}>Revise next</div>
              <p style={{ margin: "10px 0 0" }}>Answer a few questions and Chalk will point out the topics that need another look.</p>
            </>
          )}
        </div>
      </div>
    </div></section>
  );
}
