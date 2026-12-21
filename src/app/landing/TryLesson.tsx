"use client";
import { useMemo, useState } from "react";

type Q = { subject: string; icon: string; color: string; q: string; options: string[]; answer: string; why: string };
const QS: Q[] = [
  { subject: "Physics", icon: "subj-physics", color: "#A560E8", q: "The SI unit of moment of force is", options: ["N/m", "N m", "J s", "kg m"], answer: "N m", why: "Moment = force (N) × perpendicular distance (m), so the unit is newton metre." },
  { subject: "Chemistry", icon: "subj-chemistry", color: "#10B981", q: "Ammonia gas is dried using", options: ["conc. H₂SO₄", "P₂O₅", "quicklime", "CaCl₂"], answer: "quicklime", why: "Ammonia is basic, so it reacts with acidic drying agents and with CaCl₂. Quicklime (CaO) is used." },
  { subject: "Biology", icon: "subj-biology", color: "#58CC02", q: "Which chamber of the heart has the thickest wall?", options: ["Right atrium", "Left atrium", "Right ventricle", "Left ventricle"], answer: "Left ventricle", why: "It pumps blood to the whole body, so it needs the strongest muscle." },
];

export function TryLesson() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [done, setDone] = useState<null | boolean>(null);
  const [xp, setXp] = useState(0);
  const q = QS[i];
  const ok = done === true;
  const confetti = useMemo(() => Array.from({ length: 22 }, (_, k) => ({ x: (k * 37) % 100, d: (k % 5) * 60, c: ["#58CC02", "#FFC800", "#1CB0F6", "#FF4B4B", "#CE82FF"][k % 5] })), []);
  const check = () => {
    if (!pick) return;
    if (done !== null) { setI((i + 1) % QS.length); setPick(null); setDone(null); return; }
    const right = pick === q.answer;
    setDone(right);
    if (right) setXp((x) => x + 10);
  };
  return (
    <div className="try" aria-label="Try a Dasu question">
      <div className="try-top">
        <div className="try-bar"><span style={{ width: `${((i + (done !== null ? 1 : 0)) / QS.length) * 100}%` }} /></div>
        <span className="try-xp"><img src="/icons/xp.svg" alt="" width={20} height={20} />{xp} XP</span>
      </div>
      <div className="try-q">
        <img className="try-fox" src={done === null ? "/mascot/think.svg" : ok ? "/mascot/cheer.svg" : "/mascot/sad.svg"} alt="Dasu the monster" width={74} height={74} />
        <div className="try-bubble"><small style={{ color: q.color }}><img src={`/icons/${q.icon}.svg`} alt="" width={16} height={16} />{q.subject}</small>{q.q}</div>
      </div>
      <div className="try-opts" role="radiogroup">
        {q.options.map((o, k) => {
          const state = done === null ? (pick === o ? "sel" : "") : o === q.answer ? "right" : pick === o ? "wrong" : "";
          return (
            <button key={o} role="radio" aria-checked={pick === o} className={`try-opt ${state}`} disabled={done !== null} onClick={() => setPick(o)}>
              <kbd>{k + 1}</kbd>{o}
            </button>
          );
        })}
      </div>
      <div className={`try-foot ${done === null ? "" : ok ? "good" : "bad"}`}>
        {done !== null && (
          <div className="try-msg" aria-live="polite">
            <b>{ok ? "Excellent! +10 XP" : `Correct answer: ${q.answer}`}</b>
            <span>{q.why}</span>
          </div>
        )}
        <button className={`btn3d ${done === null ? (pick ? "green" : "grey") : ok ? "green" : "red"}`} onClick={check} disabled={!pick}>
          {done === null ? "Check" : "Continue"}
        </button>
      </div>
      {ok && <div className="confetti" aria-hidden>{confetti.map((c, k) => <i key={`${i}-${k}`} style={{ left: `${c.x}%`, background: c.c, animationDelay: `${c.d}ms` }} />)}</div>}
    </div>
  );
}
