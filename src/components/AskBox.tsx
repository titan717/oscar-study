"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ACCEPT, pick, type Picked } from "@/lib/files";
import { LEVEL_OPTIONS, readProfile } from "@/lib/progress";
import { IconAttach, IconClose, IconFile, IconUp } from "./icons";

const IDEAS = ["Explain the remainder theorem with an example", "Photo of a question: solve it step by step", "Quiz me on ICSE Class 10 refraction"];

/** The one composer: ask a question, attach a photo, PDF or notes, pick the class. Sends to the Ask page. */
export function AskBox({ onSend, compact = false, busy = false, autoFocus = false }: { onSend?: (q: string, files: Picked[], level: string) => void; compact?: boolean; busy?: boolean; autoFocus?: boolean }) {
  const r = useRouter(); const [q, setQ] = useState(""); const [files, setFiles] = useState<Picked[]>([]); const [err, setErr] = useState("");
  const [level, setLevel] = useState("10"); const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null); const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const p = readProfile(); if (p.level) setLevel(p.level); }, []);
  useEffect(() => { const t = ta.current; if (t) { t.style.height = "auto"; t.style.height = Math.min(220, t.scrollHeight) + "px"; } }, [q]);
  const add = async (list: FileList | File[]) => {
    setErr("");
    for (const f of Array.from(list).slice(0, 6 - files.length)) { try { const p = await pick(f); setFiles((x) => [...x, p]); } catch (e: any) { setErr(e.message); } }
  };
  const send = (text = q) => {
    if (busy || (!text.trim() && !files.length)) return;
    if (onSend) { onSend(text.trim(), files, level); setQ(""); setFiles([]); return; }
    try { sessionStorage.setItem("chalk.pending", JSON.stringify({ q: text.trim(), files, level })); } catch { setErr("Those files are too large to send together. Try one at a time."); return; }
    r.push("/ask");
  };
  return (
    <>
      <form className="ask" data-drag={drag} onSubmit={(e) => { e.preventDefault(); send(); }}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}>
        {files.length > 0 && (
          <div className="ask-files">
            {files.map((f, i) => (
              <span key={i} className="file-chip">
                {f.image ? <img src={f.image} alt="" /> : <span className="fi"><IconFile size={16} /></span>}
                <span>{f.name}</span>
                <button type="button" className="icon-btn" style={{ width: 26, height: 26 }} aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, k) => k !== i))}><IconClose size={14} /></button>
              </span>
            ))}
          </div>
        )}
        <label htmlFor="ask-q" className="sr">Ask Chalk</label>
        <textarea id="ask-q" ref={ta} rows={1} value={q} autoFocus={autoFocus} onChange={(e) => setQ(e.target.value)} placeholder={compact ? "Ask a follow-up" : "Ask anything from your syllabus, or attach a photo of a question"}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          onPaste={(e) => { const imgs = Array.from(e.clipboardData.files); if (imgs.length) { e.preventDefault(); add(imgs); } }} />
        <div className="ask-bar">
          <button type="button" className="icon-btn" aria-label="Attach a photo, PDF or notes" title="Attach a photo, PDF or notes" onClick={() => input.current?.click()}><IconAttach size={18} /></button>
          <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ""; }} />
          <select className="mini-sel" value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Class">{LEVEL_OPTIONS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
          <span className="spacer" />
          <button className="ask-go" disabled={busy || (!q.trim() && !files.length)} aria-label="Send"><IconUp size={18} /></button>
        </div>
      </form>
      {err && <p role="alert" style={{ color: "var(--bad)", fontSize: 13.5, margin: "8px 4px 0" }}>{err}</p>}
      {!compact && <div className="suggest">{IDEAS.map((i) => <button key={i} type="button" onClick={() => (i.startsWith("Photo") ? input.current?.click() : send(i))}>{i}</button>)}</div>}
    </>
  );
}

/** Plain search field for the question bank. */
export function SearchBox({ initial = "" }: { initial?: string }) {
  const r = useRouter(); const [q, setQ] = useState(initial);
  return (
    <form className="ask" style={{ marginTop: 0, maxWidth: "none", borderRadius: 16 }} role="search" onSubmit={(e) => { e.preventDefault(); const u = new URLSearchParams(location.search); u.set("q", q.trim()); u.delete("page"); r.push(`/search?${u}`); }}>
      <div className="row" style={{ gap: 4, flexWrap: "nowrap", padding: "0 4px 0 12px" }}>
        <label htmlFor="sq" className="sr">Search questions</label>
        <input id="sq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a topic, chapter or keyword" autoComplete="off" enterKeyHint="search" style={{ flex: 1, height: 44, border: 0, outline: 0, background: "transparent", fontSize: 15.5 }} />
        <button className="ask-go" aria-label="Search" disabled={!q.trim()}><IconUp size={18} /></button>
      </div>
    </form>
  );
}
