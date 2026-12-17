import Link from "next/link";
import { Nav, Foot } from "@/components/Nav";
import { AskBox } from "@/components/AskBox";
import { ForYou } from "@/components/ForYou";
import { Logo } from "@/components/Logo";
import { LEVELS, meta, sources, EXAMS } from "@/lib/data";

export const revalidate = 3600;

export default function Home() {
  const m = meta(); const src = sources();
  const n = (x: number) => x.toLocaleString("en-IN");
  const subjects = Object.entries(m.subjects).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <Nav at="/" />
      <main>
        <section className="hero"><div className="wrap">
          <div style={{ display: "inline-flex" }}><Logo size={56} /></div>
          <h1>Every exam question, Pre‑KG to university</h1>
          <p className="lede">Practice questions with worked solutions, difficulty levels and the official papers behind them. India first: CBSE, ICSE, state boards, JEE, NEET and more.</p>
          <AskBox />
          <div className="stats wrap narrow" style={{ padding: 0 }}>
            <div className="stat"><b>{n(m.total)}</b><span>questions with solutions</span></div>
            <div className="stat"><b>{LEVELS.length}</b><span>levels, Pre-KG to university</span></div>
            <div className="stat"><b>{Object.keys(m.subjects).length}</b><span>subjects</span></div>
            <div className="stat"><b>{m.sources}</b><span>official sources linked</span></div>
          </div>
        </div></section>

        <ForYou />

        <section className="section"><div className="wrap">
          <h2>Browse by level</h2>
          <p className="sub">Start where you are. Every level has easy, medium and hard questions.</p>
          <div className="levels">
            {LEVELS.map((l) => <Link key={l.id} href={`/search?level=${l.id}`} className="lvl"><b>{l.label}</b><span>{n(m.levels[l.id]?.count || 0)} questions</span></Link>)}
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <h2>Subjects</h2>
          <p className="sub">From counting and colours to calculus, circuits and constitutional law.</p>
          <div className="chips" style={{ justifyContent: "flex-start" }}>
            {subjects.map(([s, c]) => <Link key={s} href={`/search?subject=${encodeURIComponent(s)}`} className="chip">{s} <span style={{ color: "var(--faint)" }}>{n(c)}</span></Link>)}
          </div>
          <div className="chips" style={{ justifyContent: "flex-start", marginTop: 14 }}>
            {Object.entries(EXAMS).map(([id, l]) => <Link key={id} href={`/search?exam=${id}`} className="chip ghost">{l}</Link>)}
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <div className="grid four">
            <div className="card"><h3>Every answer is checked</h3><p className="meta">Numeric questions are computed, not guessed, so the answer and the working always agree. Concept questions are written against NCERT chapters.</p></div>
            <div className="card"><h3>Sources you can trust</h3><p className="meta">Each question says where it comes from. Official papers link straight to CBSE, NCERT, NTA, CISCE and state boards; we never rehost them.</p></div>
            <div className="card"><h3>Grows every day</h3><p className="meta">A scheduled job adds new questions each morning and rechecks every source link. Last update {new Date(m.updated).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.</p></div>
            <div className="card"><h3>Built for AI agents too</h3><p className="meta">A free JSON API with generous limits, so Oscar and other assistants can quote real questions, solutions and sources. <Link href="/developers" style={{ color: "var(--accent)" }}>Read the API</Link></p></div>
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
            <div><h2>Official papers</h2><p className="sub" style={{ margin: 0 }}>Sample papers, previous years and syllabi from the boards that set them.</p></div>
            <Link className="btn" href="/papers">See all {src.length}</Link>
          </div>
          <div className="grid" style={{ marginTop: 22 }}>
            {src.slice(0, 8).map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener" className="card"><div className="meta">{s.publisher}</div><h3 style={{ marginTop: 4 }}>{s.name}</h3><span className="pill" style={{ marginTop: 8 }}>{s.kind}</span></a>)}
          </div>
        </div></section>
      </main>
      <Foot />
    </>
  );
}
