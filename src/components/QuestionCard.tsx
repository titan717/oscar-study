"use client";
import { useEffect, useState } from "react";
import { recordAnswer } from "@/lib/progress";
import { IconCheck, IconClose } from "./icons";

export type QC = { id: string; q: string; type: string; options?: string[]; answer: string; solution: string; topic: string; subject?: string; marks?: number };
/** One question: pick an option (keys 1 to 4 or A to D), or reveal the answer, then the worked solution. */
export function QuestionCard({ q, onDone, keys = false }: { q: QC; onDone?: (right: boolean) => void; keys?: boolean }) {
  const [pick, setPick] = useState<string | null>(null); const [show, setShow] = useState(false);
  const choose = (o: string) => { if (pick) return; setPick(o); setShow(true); const ok = o === q.answer; recordAnswer(q.topic, ok); onDone?.(ok); };
  useEffect(() => {
    if (!keys || !q.options?.length) return;
    const f = (e: KeyboardEvent) => { if ((e.target as HTMLElement)?.tagName === "TEXTAREA" || (e.target as HTMLElement)?.tagName === "INPUT") return; const i = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase()); if (i >= 0 && q.options![i]) choose(q.options![i]); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }); // eslint-disable-line
  const ok = pick === q.answer;
  return (
    <div>
      <p className="question">{q.q}</p>
      {q.options?.length ? (
        <div className="opts">
          {q.options.map((o, i) => {
            const st = pick ? (o === q.answer ? "right" : o === pick ? "wrong" : "") : "";
            return <button key={o} className={`opt ${st}`} disabled={!!pick} onClick={() => choose(o)} aria-label={`Option ${"ABCD"[i]}: ${o}`}><span className="k">{st === "right" ? <IconCheck size={15} /> : st === "wrong" ? <IconClose size={15} /> : "ABCD"[i]}</span>{o}</button>;
          })}
        </div>
      ) : !show ? <button className="btn primary lg" onClick={() => { setShow(true); onDone?.(true); }}>Show the answer</button> : null}
      {show && (
        <div className="solution" aria-live="polite">
          {pick && <div className={`verdict ${ok ? "ok" : "no"}`} style={{ marginBottom: 10 }}>{ok ? <><IconCheck size={16} />Correct</> : <><IconClose size={16} />Not quite</>}</div>}
          <h4>Answer</h4>
          <p className="answer">{q.answer}</p>
          <h4>Working</h4>
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{q.solution}</p>
        </div>
      )}
    </div>
  );
}
