/* Chalk mark: a slate with a chalk tick on it and the stick that wrote it. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="logo">
      <rect x="1" y="1" width="30" height="30" rx="8.5" fill="var(--logo-slate)" />
      <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="none" stroke="var(--logo-edge)" />
      <path d="M8.2 16.6 13 21.2 23.6 9.6" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8.9 17.9 12.8 21.4M14.6 19.6 22.6 11" fill="none" stroke="var(--logo-dust)" strokeWidth=".8" strokeLinecap="round" opacity=".7" />
      <rect x="20.6" y="20.4" width="8.2" height="3.6" rx="1.4" transform="rotate(-38 24.7 22.2)" fill="var(--logo-stick)" />
      <rect x="20.6" y="20.4" width="2.4" height="3.6" rx="1" transform="rotate(-38 24.7 22.2)" fill="var(--accent)" opacity=".9" />
    </svg>
  );
}
export function Wordmark({ size = 28 }: { size?: number }) {
  return <span className="brand"><Logo size={size} /><span className="bt">Chalk</span></span>;
}
