import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Nav, Foot, Diff } from "@/components/Nav";
import { QuestionCard } from "@/components/QuestionCard";
import { bank, related, levelLabel, sources, EXAMS } from "@/lib/data";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const q = bank().byId.get((await params).id); return { title: q ? `${q.topic}, ${levelLabel(q.level)}` : "Question", description: q?.q.slice(0, 150) };
}
export default async function QPage({ params }: P) {
  const q = bank().byId.get((await params).id); if (!q) notFound();
  const rel = related(q, 5);
  const papers = sources().filter((s) => s.levels.includes(q.level) && (!s.exams || s.exams.some((e) => q.exams.includes(e)))).slice(0, 3);
  const ask = `https://oscar-dun.vercel.app/?q=${encodeURIComponent(`Explain this ${levelLabel(q.level)} ${q.subject} question step by step, then give me 3 similar ones: ${q.q}`)}`;
  return (
    <>
      <Nav />
      <main className="wrap narrow" style={{ paddingTop: 32, paddingBottom: 56 }}>
        <nav className="row" style={{ fontSize: 14, color: "var(--muted)" }} aria-label="Breadcrumb">
          <Link href={`/search?level=${q.level}`}>{levelLabel(q.level)}</Link><span>/</span>
          <Link href={`/search?level=${q.level}&subject=${encodeURIComponent(q.subject)}`}>{q.subject}</Link><span>/</span>
          <Link href={`/search?level=${q.level}&q=${encodeURIComponent(q.topic)}`}>{q.topic}</Link>
        </nav>
        <div className="row" style={{ marginTop: 14 }}><Diff d={q.difficulty} /><span className="pill">{q.marks} mark{q.marks > 1 ? "s" : ""}</span>{q.exams.map((e) => <span key={e} className="pill accent">{EXAMS[e] || e}</span>)}{q.boards.slice(0, 3).map((b) => <span key={b} className="pill">{b}</span>)}</div>
        <QuestionCard q={q} />
        <p className="src">Source: {q.source.name}{q.source.ref ? `. ${q.source.ref}` : ""}. {q.source.kind === "generated" ? "Computed question; the answer is worked out, not looked up." : "Written by the Oscar Study team."}</p>
        <div className="row" style={{ marginTop: 18 }}>
          <a className="btn" href={ask} target="_blank" rel="noopener">Ask Oscar to explain</a>
          <Link className="btn" href={`/practice?level=${q.level}&subjects=${encodeURIComponent(q.subject)}`}>Practise {q.subject.toLowerCase()}</Link>
        </div>
        {rel.length > 0 && (<><h2 style={{ fontSize: 18, margin: "40px 0 12px" }}>More on {q.topic.toLowerCase()}</h2>
          <div className="list">{rel.map((x) => <Link key={x.id} href={`/q/${x.id}`} className="qitem"><p className="qt" style={{ margin: 0 }}>{x.q}</p></Link>)}</div></>)}
        {papers.length > 0 && (<><h2 style={{ fontSize: 18, margin: "36px 0 12px" }}>Official papers for this level</h2>
          <div className="grid">{papers.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener" className="card"><div className="meta">{s.publisher}</div><h3 style={{ marginTop: 4, fontSize: 15 }}>{s.name}</h3></a>)}</div></>)}
      </main>
      <Foot />
    </>
  );
}
