import Link from "next/link";
import { Nav, Foot } from "@/components/Nav";
import { AskBox } from "@/components/AskBox";
import { ForYou } from "@/components/ForYou";
import { Figure } from "@/components/Figure";
import { SubjectIcon, IconArrow, IconClock, IconImage, IconPaper, IconTarget, IconCode } from "@/components/icons";
import { LEVELS, meta, sources, boardOf, levelLabel } from "@/lib/data";

type SP = Promise<Record<string, string | undefined>>;
const n = (x: number) => x.toLocaleString("en-IN");
const SCHOOL = LEVELS.filter((l) => l.id !== "ug");

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams; const m = meta(); const src = sources();
  const cls = SCHOOL.some((l) => l.id === sp.class) ? sp.class! : "10";
  const subjects = Object.entries(m.levels[cls]?.subjects || {}).sort((a, b) => b[1] - a[1]);
  const official = src.filter((s) => /cisce/i.test(s.publisher)).slice(0, 6);
  return (
    <>
      <Nav at="/chalk" />
      <main>
        <section className="hero"><div className="wrap hero-grid">
          <div>
            <h1 className="display">Practise ICSE the way the paper is set.</h1>
            <p className="lede">Timed specimen-style papers, worked solutions and a tutor that reads a photo of your question. Classes 1 to 12, ICSE and ISC. Free, with no account.</p>
            <AskBox />
            <div className="trust"><span><b>{n(m.total)}</b> questions</span><span><b>{Object.keys(m.subjects).length}</b> subjects</span><span>CISCE paper pattern</span><span>Updated daily</span></div>
          </div>
          <Figure />
        </div></section>

        <ForYou />

        <section className="section" id="subjects"><div className="wrap">
          <div className="section-head">
            <div><h2 className="display">Pick a subject</h2><p className="sub">{boardOf(cls)} {levelLabel(cls)}. Every subject has easy, medium and hard questions with the working shown.</p></div>
          </div>
          <div className="class-row" role="list" aria-label="Class">
            {SCHOOL.map((l) => <Link key={l.id} role="listitem" href={`/?class=${l.id}#subjects`} scroll={false} className="chip" aria-pressed={l.id === cls}>{l.label}</Link>)}
          </div>
          <div className="subjects" style={{ marginTop: 16 }}>
            {subjects.map(([s, c]) => (
              <Link key={s} href={`/practice?level=${cls}&subjects=${encodeURIComponent(s)}`} className="subj">
                <span className="ic"><SubjectIcon subject={s} size={28} /></span>
                <span className="stack" style={{ gap: 2 }}><b>{s}</b><small>{n(c)} questions</small></span>
              </Link>
            ))}
          </div>
        </div></section>

        <section className="section"><div className="wrap grid two" style={{ alignItems: "center", gap: 48 }}>
          <div>
            <h2 className="display">Sit a paper before the paper.</h2>
            <p className="lede">Paper mode builds a fresh paper in the CISCE specimen pattern: Section A short questions, Section B in parts, marks in the margin and a clock that keeps going.</p>
            <ul className="stack" style={{ listStyle: "none", padding: 0, margin: "22px 0 26px", gap: 12 }}>
              <li className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><IconClock size={18} /><span><b>Real timing.</b> <span className="muted">Most ICSE papers are 80 marks in two hours, ISC theory papers 70 marks in three. Or take a 25 minute sprint.</span></span></li>
              <li className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><IconTarget size={18} /><span><b>Marked like the board.</b> <span className="muted">Multiple choice is marked for you; written answers show the solution so you can mark yourself honestly.</span></span></li>
              <li className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><IconPaper size={18} /><span><b>Know where marks went.</b> <span className="muted">A breakdown by section and topic, and the topics to revise next.</span></span></li>
            </ul>
            <div className="row"><Link href={`/paper?level=${cls}`} className="btn primary lg">Start a paper<IconArrow size={17} /></Link><Link href="/papers" className="btn lg">Official specimen papers</Link></div>
          </div>
          <PaperPreview />
        </div></section>

        <section className="section"><div className="wrap">
          <div className="section-head"><div><h2 className="display">Three ways to study</h2></div></div>
          <div className="grid three">
            <Link href="/practice" className="card stack" style={{ gap: 12, padding: 22 }}><span className="mode-ic"><IconTarget size={20} /></span><span className="h3">Quick practice</span><span className="muted">Ten questions from your subjects. Each one shows the working, and your streak grows on every day you hit your goal.</span></Link>
            <Link href={`/paper?level=${cls}`} className="card stack" style={{ gap: 12, padding: 22 }}><span className="mode-ic"><IconPaper size={20} /></span><span className="h3">Paper mode</span><span className="muted">A timed paper in the specimen pattern with section marks, a score breakdown and solutions at the end.</span></Link>
            <Link href="/ask" className="card stack" style={{ gap: 12, padding: 22 }}><span className="mode-ic"><IconImage size={20} /></span><span className="h3">Ask with a photo</span><span className="muted">Snap a question from your textbook or attach a PDF. Chalk reads it and explains it the way an examiner expects.</span></Link>
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <div className="section-head">
            <div><h2 className="display">From the council itself</h2><p className="sub">Specimen papers, syllabi and regulations, linked straight to CISCE. Chalk never rehosts them.</p></div>
            <Link className="btn" href="/papers">All official links</Link>
          </div>
          <div className="list">
            {official.map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noopener" className="qitem">
                <span className="ic"><IconPaper size={20} /></span>
                <span><p className="qt" style={{ marginBottom: 4 }}>{s.name}</p><span className="faint" style={{ fontSize: 13.5 }}>{s.publisher}</span></span>
                <span className="go"><IconArrow size={16} /></span>
              </a>
            ))}
          </div>
        </div></section>

        <section className="section"><div className="wrap">
          <div className="card" style={{ padding: "28px clamp(20px, 4vw, 40px)", display: "grid", gap: 24, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", alignItems: "center" }}>
            <div>
              <span className="mode-ic"><IconCode size={20} /></span>
              <h2 className="h2" style={{ marginTop: 14 }}>Built for Oscar and other agents</h2>
              <p className="muted" style={{ margin: "8px 0 0" }}>A free JSON API for questions, papers and sources, with generous limits and no key. Oscar searches Chalk when you ask it to quiz you.</p>
              <div className="row" style={{ marginTop: 18 }}><Link className="btn" href="/developers">Read the API</Link><a className="btn quiet" href="https://oscar-dun.vercel.app" target="_blank" rel="noopener">Open Oscar</a></div>
            </div>
            <pre className="code" style={{ margin: 0 }}>{`GET /api/search?q=refraction&level=10
GET /api/paper?level=10&subject=Physics
GET /api/questions/{id}`}</pre>
          </div>
        </div></section>
      </main>
      <Foot at="/" />
    </>
  );
}

function PaperPreview() {
  return (
    <div className="paper-preview" aria-hidden>
      <div className="sheet">
        <div className="sheet-head" style={{ paddingBottom: 12 }}>
          <div style={{ fontFamily: "var(--serif)", fontSize: 20, fontWeight: 500 }}>ICSE Class 10 Physics</div>
          <div className="sheet-meta" style={{ marginTop: 6, fontSize: 12.5 }}><span>Maximum marks: 80</span><span>Time allowed: two hours</span></div>
        </div>
        <div style={{ textAlign: "center", fontFamily: "var(--serif)", fontSize: 16, margin: "14px 0 6px" }}>Section A</div>
        {[["(i)", "A ray of light passes from air into glass. Which quantity stays the same?", "[1]"], ["(ii)", "A machine has a velocity ratio of 4 and an efficiency of 80%. Find its mechanical advantage.", "[2]"], ["(iii)", "State the principle of moments.", "[2]"]].map(([a, b, c]) => (
          <div key={a} style={{ display: "grid", gridTemplateColumns: "30px 1fr auto", gap: 6, padding: "7px 0", fontSize: 13.5, borderTop: "1px solid var(--paper-line)" }}><span style={{ color: "var(--paper-muted)" }}>{a}</span><span>{b}</span><span style={{ color: "var(--paper-muted)" }}>{c}</span></div>
        ))}
      </div>
      <div className="sheet" />
      <div className="score-card">
        <div className="row between"><span className="muted" style={{ fontSize: 13 }}>Your paper</span><span className="pill accent">68 of 80</span></div>
        <div className="stack" style={{ gap: 8, marginTop: 12, fontSize: 13 }}>
          {[["Section A", 36, 40], ["Section B", 32, 40]].map(([s, a, b]) => <div key={s as string}><div className="row between"><span>{s}</span><span className="muted num">{a}/{b}</span></div><div className="meter" style={{ marginTop: 5 }}><i style={{ width: `${((a as number) / (b as number)) * 100}%` }} /></div></div>)}
        </div>
      </div>
    </div>
  );
}
