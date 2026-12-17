import Link from "next/link";
import { Logo } from "./Logo";
import { ProfileButton } from "./Onboarding";

export function Nav({ at }: { at?: string }) {
  const L = (href: string, label: string, cls = "") => <Link href={href} className={`navlink ${cls}`} aria-current={at === href ? "page" : undefined}>{label}</Link>;
  return (
    <header className="nav">
      <div className="wrap">
        <Link href="/" className="brand" aria-label="Oscar Study home"><Logo size={28} /><span className="bt">Oscar Study</span></Link>
        {L("/search", "Questions")}{L("/practice", "Practice")}{L("/papers", "Papers", "hide-sm")}{L("/developers", "API", "hide-sm")}
        <span className="spacer" />
        <ProfileButton />
      </div>
    </header>
  );
}

export function Foot() {
  return (
    <footer className="foot"><div className="wrap">
      <span>Oscar Study · free for students, parents, teachers and AI agents</span>
      <span className="row"><Link href="/papers">Official sources</Link><Link href="/developers">API</Link><a href="https://oscar-dun.vercel.app">Ask Oscar</a></span>
    </div></footer>
  );
}

export const Diff = ({ d }: { d: string }) => <span className={`pill ${d}`}>{d[0].toUpperCase() + d.slice(1)}</span>;
