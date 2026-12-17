import Link from "next/link";
import type { Metadata } from "next";
import { Nav, Foot, Diff } from "@/components/Nav";
import { SearchBox } from "@/components/AskBox";
import { SubjectIcon, IconChevron } from "@/components/icons";
import { search, LEVELS, meta, levelLabel, boardOf } from "@/lib/data";

export const metadata: Metadata = { title: "Questions", description: "Search ICSE and ISC questions by class, subject, topic and difficulty, each with a worked solution." };
type SP = Promise<Record<string, string | undefined>>;
const TYPES: [string, string][] = [["mcq", "Multiple choice"], ["short", "Short answer"], ["numeric", "Numerical"]];

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams; const page = Math.max(1, Number(sp.page) || 1);
  const r = search({ q: sp.q, level: sp.level, subject: sp.subject, difficulty: sp.difficulty, type: sp.type }, 30, (page - 1) * 30);
  const m = meta();
  const subjects = Object.keys(sp.level ? m.levels[sp.level]?.subjects || {} : m.subjects).sort();
  const href = (patch: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, page: undefined, ...patch })) if (v) u.set(k, v); return `/search?${u}`; };
  const title = sp.q ? `Results for ${sp.q}` : [sp.level && levelLabel(sp.level), sp.subject].filter(Boolean).join(", ") || "All questions";
  const levels = LEVELS.filter((l) => l.id !== "ug");
  return (
    <>
      <Nav at="/search" />
      <main className="wrap narrow" style={{ paddingTop: 32, paddingBottom: 56 }}>
        <h1 className="display" style={{ fontSize: "clamp(30px, 4.4vw, 42px)", marginBottom: 18 }}>{title}</h1>
        <SearchBox initial={sp.q || ""} />
        <form className="filters" action="/search">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          <select className="sel" name="level" defaultValue={sp.level || ""} aria-label="Class"><option value="">Every class</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
          <select className="sel" name="subject" defaultValue={sp.subject || ""} aria-label="Subject"><option value="">Every subject</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select>
          <select className="sel" name="difficulty" defaultValue={sp.difficulty || ""} aria-label="Difficulty"><option value="">Any difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
          <select className="sel" name="type" defaultValue={sp.type || ""} aria-label="Question type"><option value="">Any type</option>{TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button className="btn primary sm">Apply</button>
          {(sp.level || sp.subject || sp.difficulty || sp.type) && <Link className="btn quiet sm" href={sp.q ? `/search?q=${encodeURIComponent(sp.q)}` : "/search"}>Clear</Link>}
          <span className="spacer" />
          <span className="muted num" style={{ fontSize: 14 }}>{r.total.toLocaleString("en-IN")} questions</span>
        </form>
        {r.items.length ? (
          <div className="list">
            {r.items.map((q) => (
              <Link key={q.id} href={`/q/${q.id}`} className="qitem">
                <span className="ic"><SubjectIcon subject={q.subject} size={22} /></span>
                <span>
                  <p className="qt">{q.q}</p>
                  <span className="row" style={{ gap: 6 }}><Diff d={q.difficulty} /><span className="pill">{boardOf(q.level)} {levelLabel(q.level).replace("Class ", "")}</span><span className="pill">{q.subject}, {q.topic}</span></span>
                </span>
                <span className="go"><IconChevron size={18} /></span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card" style={{ textAlign: "center", padding: 40 }}>
            <h3 className="h3">Nothing matches yet</h3>
            <p className="muted" style={{ margin: "8px 0 16px" }}>Try a broader topic or remove a filter. You can also ask Chalk, which can explain any ICSE question.</p>
            <div className="row" style={{ justifyContent: "center" }}><Link className="btn" href="/search">Clear filters</Link>{sp.q && <Link className="btn primary" href={`/ask?q=${encodeURIComponent(sp.q)}`}>Ask Chalk</Link>}</div>
          </div>
        )}
        {r.total > 30 && (
          <div className="row" style={{ justifyContent: "center", marginTop: 24 }}>
            {page > 1 && <Link className="btn" href={href({ page: String(page - 1) })}>Previous</Link>}
            <span className="muted num" style={{ fontSize: 14 }}>Page {page} of {Math.ceil(r.total / 30)}</span>
            {page * 30 < r.total && <Link className="btn" href={href({ page: String(page + 1) })}>Next</Link>}
          </div>
        )}
      </main>
      <Foot at="/search" />
    </>
  );
}
