import type { Metadata } from "next";
import { Nav, Foot } from "@/components/Nav";
import { sources, levelLabel } from "@/lib/data";
export const metadata: Metadata = { title: "Official papers and sources" };
export default function Papers() {
  const all = sources(); const groups = [...new Set(all.map((s) => s.kind))];
  return (
    <><Nav at="/papers" />
      <main className="wrap" style={{ paddingTop: 36, paddingBottom: 56 }}>
        <h1 style={{ fontSize: 34, letterSpacing: "-0.03em", margin: "0 0 8px" }}>Official papers and sources</h1>
        <p style={{ color: "var(--muted)", maxWidth: 640, margin: "0 0 30px" }}>Oscar Study links to the boards and agencies that publish exam papers, so you always get the original. Links are checked automatically every day.</p>
        {groups.map((g) => (
          <section key={g} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 12px" }}>{g}</h2>
            <div className="grid">{all.filter((s) => s.kind === g).map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noopener" className="card">
                <div className="meta">{s.publisher}</div><h3 style={{ marginTop: 4 }}>{s.name}</h3>
                <div className="row" style={{ marginTop: 10 }}>{(s.boards || s.exams || []).slice(0, 2).map((b) => <span key={b} className="pill">{b}</span>)}{s.states?.map((x) => <span key={x} className="pill accent">{x}</span>)}<span className="pill">{s.levels.length > 3 ? `${levelLabel(s.levels[0])} to ${levelLabel(s.levels.at(-1)!)}` : s.levels.map(levelLabel).join(", ")}</span></div>
              </a>))}</div>
          </section>
        ))}
      </main><Foot /></>
  );
}
