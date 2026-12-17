/** Oscar Study mark: Oscar's ring opened into a book, the spine as the centre stroke. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--fg)" />
      <path d="M16 10.2c-2.3-1.6-5.2-2.1-7.8-1.6v13.6c2.6-.5 5.5 0 7.8 1.6 2.3-1.6 5.2-2.1 7.8-1.6V8.6c-2.6-.5-5.5 0-7.8 1.6Z" stroke="var(--bg)" strokeWidth="1.9" strokeLinejoin="round" />
      <path d="M16 10.2v13.6" stroke="var(--accent)" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}
