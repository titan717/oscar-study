"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AskBox } from "./AskBox";
import { Md } from "./Md";
import { toWire, ocr, type Picked } from "@/lib/files";
import { IconFile } from "./icons";

type Src = { n: number; url: string; title?: string };
type Turn = { q: string; files: Picked[]; level: string; answer: string; steps: string[]; sources: Src[]; bank: { id: string; q: string; subject: string; topic: string }[]; state: "wait" | "stream" | "done" | "error"; error?: string };

/** Only the sources the answer actually cites, so loose search hits don't look like references. */
const cited = (t: Turn) => t.sources.filter((s) => new RegExp(`\\[${s.n}\\](?!\\()`).test(t.answer));

/** Ask Chalk: a short thread with the tutor. Photos and PDFs go with the question; answers stream in with sources. */
export function AskThread() {
  const [turns, setTurns] = useState<Turn[]>([]); const end = useRef<HTMLDivElement>(null);
  const busy = turns.some((t) => t.state === "wait" || t.state === "stream");
  const patch = (i: number, f: (t: Turn) => Turn) => setTurns((a) => a.map((t, k) => (k === i ? f(t) : t)));
  const ask = async (q: string, files: Picked[], level: string) => {
    const i = turns.length;
    const history = turns.flatMap((t) => [{ role: "user" as const, content: t.q || "(attached a file)" }, { role: "assistant" as const, content: t.answer }]).filter((x) => x.content);
    setTurns((a) => [...a, { q, files, level, answer: "", steps: [], sources: [], bank: [], state: "wait" }]);
    try {
      // Read photos on the device first, so the question reaches the tutor as text as well as an image.
      if (files.some((f) => f.image && !f.text)) {
        patch(i, (t) => ({ ...t, steps: ["Reading the photo"] }));
        files = await Promise.all(files.map(async (f) => (f.image && !f.text ? { ...f, text: await ocr(f.image) } : f)));
        patch(i, (t) => ({ ...t, files, steps: [...t.steps, "Working it out"] }));
      }
      const r = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q, level, history, files: files.map(toWire) }) });
      if (!r.ok || !r.body) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "Chalk couldn't answer just now. Try again."); }
      const rd = r.body.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); const lines = buf.split("\n"); buf = lines.pop() || "";
        for (const line of lines) {
          const s = line.replace(/^data:\s*/, "").trim(); if (!s || s[0] !== "{") continue;
          let e: any; try { e = JSON.parse(s); } catch { continue; }
          if (e.type === "token") patch(i, (t) => ({ ...t, state: "stream", answer: t.answer + e.text }));
          else if (e.type === "step" && e.label) patch(i, (t) => ({ ...t, steps: t.steps.includes(e.label) ? t.steps : [...t.steps, e.label].slice(-3) }));
          else if (e.type === "sources") patch(i, (t) => ({ ...t, sources: (e.items || []).map((x: any) => ({ n: x.n, url: x.url, title: x.title })) }));
          else if (e.type === "bank") patch(i, (t) => ({ ...t, bank: e.items || [] }));
          else if (e.type === "error") patch(i, (t) => ({ ...t, state: "error", error: e.message || "Something went wrong." }));
        }
      }
      patch(i, (t) => ({ ...t, state: t.state === "error" ? "error" : t.answer ? "done" : "error", error: t.error || (t.answer ? undefined : "No answer came back. Try asking again.") }));
    } catch (e: any) { patch(i, (t) => ({ ...t, state: "error", error: e.message })); }
  };
  useEffect(() => {
    const u = new URLSearchParams(location.search); const q = u.get("q");
    if (q) { history.replaceState(null, "", "/ask"); ask(q, [], u.get("level") || JSON.parse(localStorage.getItem("study.profile") || "{}").level || "10"); return; }
    const raw = sessionStorage.getItem("chalk.pending"); if (!raw) return; sessionStorage.removeItem("chalk.pending");
    try { const p = JSON.parse(raw); ask(p.q || "", p.files || [], p.level || "10"); } catch {}
  }, []); // eslint-disable-line
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns.length, turns.at(-1)?.state]);

  return (
    <div className="wrap narrow" style={{ minHeight: "calc(100dvh - 62px)", display: "flex", flexDirection: "column" }}>
      {!turns.length ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "40px 0" }}>
          <h1 className="display" style={{ fontSize: "clamp(34px, 5vw, 52px)" }}>Ask Chalk</h1>
          <p className="lede" style={{ marginTop: 10 }}>Type a question, or attach a photo of one from your textbook, a PDF or your notes. Chalk reads it and explains it the way an ICSE examiner expects.</p>
          <AskBox onSend={ask} autoFocus />
        </div>
      ) : (
        <>
          <div className="thread" style={{ flex: 1 }}>
            {turns.map((t, i) => (
              <div key={i} className="stack" style={{ gap: 18 }}>
                <div className="msg-user">
                  {t.files.length > 0 && <div className="att">{t.files.map((f, k) => f.image ? <img key={k} src={f.image} alt={f.name} /> : <span key={k} className="file-chip"><span className="fi"><IconFile size={16} /></span><span>{f.name}</span></span>)}</div>}
                  {t.q || <span className="muted">Read the attached file and solve the question in it.</span>}
                </div>
                <div className="msg-ai">
                  {(t.state === "wait" || (t.state === "stream" && !t.answer)) && <div className="steps">{(t.steps.length ? t.steps : [t.files.some((f) => f.image) ? "Reading the image" : "Thinking"]).map((s, k, a) => <span key={s}>{k === a.length - 1 ? <i className="dot-pulse" /> : <i style={{ width: 7 }} />}{s}</span>)}</div>}
                  {t.answer && <Md text={t.answer} sources={t.sources} />}
                  {t.state === "error" && <p role="alert" style={{ color: "var(--bad)" }}>{t.error}</p>}
                  {t.state === "done" && cited(t).length > 0 && <div className="sources">{cited(t).slice(0, 6).map((s) => <a key={s.n} href={s.url} target="_blank" rel="noopener" title={s.title}>{s.n}. {(() => { try { return new URL(s.url).hostname.replace(/^www\./, ""); } catch { return s.url; } })()}</a>)}</div>}
                  {t.state === "done" && t.bank.length > 0 && (
                    <div style={{ marginTop: 18 }}>
                      <div className="muted" style={{ fontSize: 13.5, marginBottom: 8 }}>Practise similar questions</div>
                      <div className="list">{t.bank.slice(0, 3).map((b) => <Link key={b.id} href={`/q/${b.id}`} className="qitem" style={{ gridTemplateColumns: "1fr auto" }}><span><p className="qt" style={{ marginBottom: 4 }}>{b.q}</p><span className="faint" style={{ fontSize: 13 }}>{b.subject} · {b.topic}</span></span></Link>)}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="dock"><AskBox onSend={ask} compact busy={busy} /></div>
        </>
      )}
    </div>
  );
}
