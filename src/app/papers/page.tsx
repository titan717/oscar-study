import type { Metadata } from "next";
import Link from "next/link";
import { Nav, Foot } from "@/components/Nav";
import { IconPaper } from "@/components/icons";
import { sources, levelLabel } from "@/lib/data";
export const metadata: Metadata = { title: "Official CISCE papers", description: "Links to CISCE specimen papers, syllabuses, regulations and publications for ICSE and ISC." };
export default function Papers() {
  const all = sources(); const groups = [...new Set(all.map((s) => s.kind))];
  const span = (l: string[]) => (l.length > 2 ? `${levelLabel(l[0])} to ${levelLabel(l.at(-1)!)}` : l.map(levelLabel).join(" and "));
  return (
    <><Nav at="/papers" />
      <main className="wrap narrow" style={{ paddingTop: 36, paddingBottom: 56 }}>
        <h1 className="display" style={{ fontSize: "clamp(32px, 4.6vw, 46px)" }}>Official CISCE papers</h1>
        <p className="lede" style={{ marginTop: 10, marginBottom: 32 }}>Chalk links straight to the council for specimen papers, syllabuses and regulations, so you always read the original. When you want to practise in the same shape, <Link href="/paper" style={{ color: "var(--accent)" }}>Paper mode</Link> sets a fresh one.</p>
        {groups.map((g) => (
          <section key={g} style={{ marginBottom: 34 }}>
            <h2 className="h3" style={{ marginBottom: 12 }}>{g}</h2>
            <div className="list">{all.filter((s) => s.kind === g).map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noopener" className="qitem">
                <span className="ic"><IconPaper size={20} /></span>
                <span><p className="qt" style={{ marginBottom: 6 }}>{s.name}</p><span className="row" style={{ gap: 6 }}>{(s.boards || []).slice(0, 2).map((b) => <span key={b} className="pill">{b}</span>)}<span className="pill">{span(s.levels)}</span></span></span>
                <span className="go" aria-hidden>↗</span>
              </a>))}</div>
          </section>
        ))}
        <p className="faint" style={{ fontSize: 13.5 }}>Chalk is independent and is not affiliated with CISCE. Papers stay on cisce.org; Chalk does not rehost them.</p>
      </main><Foot at="/papers" /></>
  );
}
