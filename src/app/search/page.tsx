import Link from "next/link";
import type { Metadata } from "next";
import { Nav, Foot, Diff } from "@/components/Nav";
import { AskBox } from "@/components/AskBox";
import { search, LEVELS, EXAMS, meta, levelLabel } from "@/lib/data";

export const metadata: Metadata = { title: "Questions" };
type SP = Promise<Record<string, string | undefined>>;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams; const page = Math.max(1, Number(sp.page) || 1);
  const r = search({ q: sp.q, level: sp.level, subject: sp.subject, difficulty: sp.difficulty, exam: sp.exam }, 30, (page - 1) * 30);
  const subjects = Object.keys(sp.level ? meta().levels[sp.level]?.subjects || {} : meta().subjects).sort();
  const href = (patch: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, page: undefined, ...patch })) if (v) u.set(k, v); return `/search?${u}`; };
  const title = sp.q ? `“${sp.q}”` : [sp.level && levelLabel(sp.level), sp.subject, sp.exam && EXAMS[sp.exam]].filter(Boolean).join(" · ") || "All questions";
  return (
    <>
      <Nav at="/search" />
      <main className="wrap narrow" style={{ paddingTop: 28, paddingBottom: 48 }}>
        <AskBox initial={sp.q || ""} compact />
        <form className="filters" action="/search">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          <select className="sel" name="level" defaultValue={sp.level || ""} aria-label="Level"><option value="">All levels</option>{LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
          <select className="sel" name="subject" defaultValue={sp.subject || ""} aria-label="Subject"><option value="">All subjects</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select>
          <select className="sel" name="difficulty" defaultValue={sp.difficulty || ""} aria-label="Difficulty"><option value="">Any difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
          <select className="sel" name="exam" defaultValue={sp.exam || ""} aria-label="Exam"><option value="">Any exam</option>{Object.entries(EXAMS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button className="btn primary" style={{ height: 36 }}>Apply</button>
        </form>
        <div className="row" style={{ justifyContent: "space-between", margin: "8px 0 14px" }}>
          <h1 style={{ fontSize: 22, letterSpacing: "-0.02em", margin: 0, fontWeight: 600 }}>{title}</h1>
          <span className="meta" style={{ color: "var(--muted)", fontSize: 14 }}>{r.total.toLocaleString("en-IN")} questions</span>
        </div>
        {r.items.length ? (
          <div className="list">
            {r.items.map((q) => (
              <Link key={q.id} href={`/q/${q.id}`} className="qitem">
                <p className="qt">{q.q}</p>
                <div className="row"><Diff d={q.difficulty} /><span className="pill">{levelLabel(q.level)}</span><span className="pill">{q.subject} · {q.topic}</span>{q.exams.slice(0, 2).map((e) => <span key={e} className="pill accent">{EXAMS[e] || e}</span>)}</div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card" style={{ textAlign: "center", padding: 36 }}><h3>No questions match yet</h3><p className="meta">Try a broader topic, or remove a filter. New questions are added every day.</p><Link className="btn" href="/search" style={{ marginTop: 10 }}>Clear filters</Link></div>
        )}
        {r.total > 30 && (
          <div className="row" style={{ justifyContent: "center", marginTop: 20 }}>
            {page > 1 && <Link className="btn" href={href({ page: String(page - 1) })}>Previous</Link>}
            <span style={{ color: "var(--muted)", fontSize: 14 }}>Page {page} of {Math.ceil(r.total / 30)}</span>
            {page * 30 < r.total && <Link className="btn" href={href({ page: String(page + 1) })}>Next</Link>}
          </div>
        )}
      </main>
      <Foot />
    </>
  );
}
