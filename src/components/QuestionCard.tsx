"use client";
import { useState } from "react";
import { recordAnswer } from "./Onboarding";

export type QC = { id: string; q: string; type: string; options?: string[]; answer: string; solution: string; topic: string };
/** One question: pick an option (or reveal), then the worked solution. Results feed the device's topic accuracy. */
export function QuestionCard({ q, onDone, big = true }: { q: QC; onDone?: (right: boolean) => void; big?: boolean }) {
  const [pick, setPick] = useState<string | null>(null); const [show, setShow] = useState(false);
  const choose = (o: string) => { if (pick) return; setPick(o); setShow(true); const ok = o === q.answer; recordAnswer(q.topic, ok); onDone?.(ok); };
  return (
    <div>
      <p className="question" style={big ? undefined : { fontSize: 20 }}>{q.q}</p>
      {q.options?.length ? (
        <div className="opts" role="list">
          {q.options.map((o, i) => {
            const st = pick ? (o === q.answer ? "right" : o === pick ? "wrong" : "") : "";
            return <button key={o} className={`opt ${st}`} disabled={!!pick} onClick={() => choose(o)} aria-label={`Option ${"ABCD"[i]}: ${o}`}><span className="k">{"ABCD"[i]}</span>{o}</button>;
          })}
        </div>
      ) : !show ? <button className="btn primary lg" onClick={() => { setShow(true); onDone?.(true); }}>Show answer</button> : null}
      {show && (
        <div className="solution" aria-live="polite">
          <h4>{pick ? (pick === q.answer ? "Correct" : `Not quite. The answer is`) : "Answer"}</h4>
          <p className="answer">{q.answer}</p>
          <h4>Solution</h4>
          <p style={{ margin: 0 }}>{q.solution}</p>
        </div>
      )}
    </div>
  );
}
