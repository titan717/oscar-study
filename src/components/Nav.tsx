import Link from "next/link";
import { Logo } from "./Logo";
import { ProfileButton } from "./Onboarding";
import { NavShade } from "./NavShade";
import { IconPaper, IconSearch, IconSpark, IconTarget } from "./icons";

const LINKS: [string, string][] = [["/practice", "Practise"], ["/paper", "Paper mode"], ["/search", "Questions"], ["/ask", "Ask Chalk"]];
export function Nav({ at }: { at?: string }) {
  return (
    <>
      <header className="nav" id="nav">
        <NavShade />
        <div className="wrap">
          <Link href="/" className="brand" aria-label="Chalk home"><Logo size={28} /><span className="bt">Chalk</span></Link>
          {LINKS.map(([href, label]) => <Link key={href} href={href} className="navlink hide-sm" aria-current={at === href ? "page" : undefined}>{label}</Link>)}
          <Link href="/papers" className="navlink hide-sm" aria-current={at === "/papers" ? "page" : undefined}>Official papers</Link>
          <span className="spacer" />
          <ProfileButton />
        </div>
      </header>
    </>
  );
}

/** Bottom tab bar on phones. */
export function TabBar({ at }: { at?: string }) {
  const T: [string, string, React.ReactNode][] = [["/practice", "Practise", <IconTarget key="t" size={20} />], ["/paper", "Paper", <IconPaper key="p" size={20} />], ["/search", "Questions", <IconSearch key="s" size={20} />], ["/ask", "Ask", <IconSpark key="a" size={20} />]];
  return <nav className="tabbar" aria-label="Sections">{T.map(([h, l, i]) => <Link key={h} href={h} aria-current={at === h ? "page" : undefined}>{i}{l}</Link>)}</nav>;
}

export function Foot({ at }: { at?: string }) {
  return (
    <>
      <footer className="foot"><div className="wrap">
        <div style={{ maxWidth: 320 }}>
          <span className="brand" style={{ color: "var(--fg)" }}><Logo size={24} />Chalk</span>
          <p style={{ margin: "12px 0 0" }}>Free ICSE and ISC practice with worked solutions. No account. Made with Oscar.</p>
        </div>
        <div className="cols">
          <div><b>Study</b><Link href="/practice">Practise</Link><Link href="/paper">Paper mode</Link><Link href="/search">Questions</Link><Link href="/ask">Ask Chalk</Link></div>
          <div><b>Sources</b><Link href="/papers">Official papers</Link><a href="https://cisce.org/" target="_blank" rel="noopener">CISCE</a></div>
          <div><b>Build</b><Link href="/developers">API for agents</Link><a href="https://oscar-dun.vercel.app" target="_blank" rel="noopener">Oscar</a></div>
        </div>
      </div></footer>
      <TabBar at={at} />
    </>
  );
}

export const Diff = ({ d }: { d: string }) => <span className={`pill ${d}`}>{d[0].toUpperCase() + d.slice(1)}</span>;
