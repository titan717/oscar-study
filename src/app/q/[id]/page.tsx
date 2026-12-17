import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Nav, Foot, Diff } from "@/components/Nav";
import { QuestionCard } from "@/components/QuestionCard";
import { SubjectIcon, IconSpark, IconTarget, IconPaper } from "@/components/icons";
import { bank, related, levelLabel, sources, boardOf } from "@/lib/data";

type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const q = bank().byId.get((await params).id); return { title: q ? `${q.topic}, ${boardOf(q.level)} ${levelLabel(q.level)}` : "Question", description: q?.q.slice(0, 150) };
}
export default async function QPage({ params }: P) {
  const q = bank().byId.get((await params).id); if (!q) notFound();
  const rel = related(q, 5);
  const papers = sources().filter((s) => s.levels.includes(q.level)).slice(0, 3);
  const ask = `/ask?q=${encodeURIComponent(`Explain this ${boardOf(q.level)} ${levelLabel(q.level)} ${q.subject} question step by step, then give me two similar ones to try: ${q.q}`)}&level=${q.level}`;
  return (
    <>
      <Nav />
      <main className="wrap narrow" style={{ paddingTop: 32, paddingBottom: 56 }}>
        <nav className="crumbs" aria-label="Breadcrumb">
          <SubjectIcon subject={q.subject} size={18} />
          <Link href={`/search?level=${q.level}`}>{boardOf(q.level)} {levelLabel(q.level)}</Link><span aria-hidden>/</span>
          <Link href={`/search?level=${q.level}&subject=${encodeURIComponent(q.subject)}`}>{q.subject}</Link><span aria-hidden>/</span>
          <Link href={`/search?level=${q.level}&q=${encodeURIComponent(q.topic)}`}>{q.topic}</Link>
        </nav>
        <div className="row" style={{ marginTop: 14, gap: 6 }}><Diff d={q.difficulty} /><span className="pill">{q.marks} mark{q.marks > 1 ? "s" : ""}</span></div>
        <QuestionCard q={q} />
        <p className="faint" style={{ fontSize: 13.5, marginTop: 14 }}>{q.source.kind === "generated" ? "Computed question: the answer is worked out by Chalk, not copied from a paper." : "Written by the Chalk team."}{q.source.ref ? ` Syllabus: ${q.source.ref}.` : ""}</p>
        <div className="row" style={{ marginTop: 18 }}>
          <Link className="btn primary" href={ask}><IconSpark size={16} />Ask Chalk about this</Link>
          <Link className="btn" href={`/practice?level=${q.level}&subjects=${encodeURIComponent(q.subject)}`}><IconTarget size={16} />Practise {q.subject}</Link>
          <Link className="btn quiet" href={`/paper?level=${q.level}&subject=${encodeURIComponent(q.subject)}`}><IconPaper size={16} />Sit a paper</Link>
        </div>
        {rel.length > 0 && (<><h2 className="h3" style={{ margin: "44px 0 12px" }}>More on {q.topic.toLowerCase()}</h2>
          <div className="list">{rel.map((x) => <Link key={x.id} href={`/q/${x.id}`} className="qitem" style={{ gridTemplateColumns: "1fr auto" }}><p className="qt" style={{ margin: 0 }}>{x.q}</p><Diff d={x.difficulty} /></Link>)}</div></>)}
        {papers.length > 0 && (<><h2 className="h3" style={{ margin: "40px 0 12px" }}>Official CISCE papers for this class</h2>
          <div className="list">{papers.map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener" className="qitem" style={{ gridTemplateColumns: "1fr auto" }}><span><p className="qt" style={{ marginBottom: 2 }}>{s.name}</p><span className="faint" style={{ fontSize: 13 }}>{s.publisher} · {s.kind}</span></span><span className="go">↗</span></a>)}</div></>)}
      </main>
      <Foot />
    </>
  );
}
