/* Chalk icon set. Subject icons are drawn on a 32 grid with a 1.6 stroke and one tinted fill shape,
   so they read at 20 px in lists and at 44 px on subject tiles. */
import type { ReactNode } from "react";

type P = { size?: number; className?: string };
const Svg = ({ size = 24, className, children, vb = 32 }: P & { children: ReactNode; vb?: number }) => (
  <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    {children}
  </svg>
);
const F = "var(--icon-fill)";

export const SUBJECT_ICONS: Record<string, (p: P) => ReactNode> = {
  Mathematics: (p) => (
    <Svg {...p}>
      <path d="M5 27 27 5v22H5Z" fill={F} stroke="none" />
      <path d="M5 27 27 5v22H5Z" />
      <path d="M21 27v-6h6" />
      <path d="M11 27v-2.4M15 27v-2.4M19 27v-2.4M23 27v-4.4M27 23h-2.4M27 19h-2.4M27 15h-2.4M27 11h-2.4" strokeWidth={1.2} />
      <circle cx="9.5" cy="9.5" r="4.5" />
      <path d="M7.6 9.5h3.8M9.5 7.6v3.8" strokeWidth={1.3} />
    </Svg>
  ),
  Physics: (p) => (
    <Svg {...p}>
      <path d="M16 4v6" />
      <path d="M8 4h16" />
      <path d="m16 10 7 12" strokeWidth={1.2} strokeDasharray="1.6 2.2" />
      <path d="m16 10-4.6 13.4" />
      <circle cx="10.6" cy="25.4" r="3.6" fill={F} />
      <path d="M5.4 28.8c2.4 1.4 8.6 1.4 11 0" strokeWidth={1.2} opacity=".7" />
      <circle cx="23.6" cy="23.4" r="2" strokeWidth={1.2} opacity=".55" />
    </Svg>
  ),
  Chemistry: (p) => (
    <Svg {...p}>
      <path d="M12.6 4h6.8M13.6 4v8.4L6.4 25a2.4 2.4 0 0 0 2.1 3.6h15a2.4 2.4 0 0 0 2.1-3.6l-7.2-12.6V4" />
      <path d="M9.1 20.4h13.8l2.8 4.8a2.2 2.2 0 0 1-1.9 3.3H8.2a2.2 2.2 0 0 1-1.9-3.3l2.8-4.8Z" fill={F} stroke="none" />
      <circle cx="14" cy="24.6" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="18.6" cy="23" r=".9" fill="currentColor" stroke="none" />
      <circle cx="17.4" cy="17.4" r=".9" strokeWidth={1.1} />
      <path d="M13.6 9h2.4M13.6 12h1.6" strokeWidth={1.2} />
    </Svg>
  ),
  Biology: (p) => (
    <Svg {...p}>
      <path d="M6 26C6 13 13.5 5.5 27 5.5 27 19 19.5 26 6 26Z" fill={F} />
      <path d="M6 26 20 12" />
      <path d="M11.2 20.8h5.4M14.8 17.2h5M17.8 14.2V9.6M14.8 17.2v-4.6M11.2 20.8v-4.4" strokeWidth={1.2} />
    </Svg>
  ),
  "History and Civics": (p) => (
    <Svg {...p}>
      <path d="M16 4 4.5 10h23L16 4Z" fill={F} />
      <path d="M4.5 10h23" />
      <path d="M7.5 13v10M12.5 13v10M19.5 13v10M24.5 13v10" />
      <path d="M5.5 13h21M5.5 23h21M3.5 27h25" />
      <circle cx="16" cy="7.8" r=".9" fill="currentColor" stroke="none" />
    </Svg>
  ),
  Geography: (p) => (
    <Svg {...p}>
      <circle cx="16" cy="16" r="11.5" />
      <path d="M10.4 9.6c2.2.4 3 2 4.8 2.2 1.6.2 1.8 2 .6 2.8-1.6 1.2-3.8.2-4.8 1.8-.8 1.4.6 3.4-.4 4.8-.8 1-2.4.8-3.6-.4A11.5 11.5 0 0 1 6 11c1.2-.8 2.8-1.6 4.4-1.4ZM20.4 18.4c1.4-.6 3.4.2 4 1.6-.8 2.4-2.6 4.4-4.8 5.4-.8-1.2-.6-3.2-.2-4.4.2-1 .4-2 1-2.6Z" fill={F} stroke="none" />
      <path d="M4.5 16h23" strokeWidth={1.1} opacity=".55" />
      <path d="M16 4.5c3.4 3.4 4.8 7.2 4.8 11.5S19.4 24.1 16 27.5c-3.4-3.4-4.8-7.2-4.8-11.5S12.6 7.9 16 4.5Z" strokeWidth={1.1} opacity=".55" />
    </Svg>
  ),
  English: (p) => (
    <Svg {...p}>
      <path d="M16 9.4C13.2 7.2 9 6.4 4.5 6.8v17.4c4.5-.4 8.7.4 11.5 2.6 2.8-2.2 7-3 11.5-2.6V6.8c-4.5-.4-8.7.4-11.5 2.6Z" />
      <path d="M16 9.4v17.4" />
      <path d="M16 9.4c2.8-2.2 7-3 11.5-2.6v17.4c-4.5-.4-8.7.4-11.5 2.6V9.4Z" fill={F} stroke="none" />
      <path d="M8 12.2c1.8-.1 3.4.2 4.8.8M8 16.2c1.8-.1 3.4.2 4.8.8M8 20.2c1.4 0 2.6.2 3.6.6" strokeWidth={1.2} />
      <path d="M20 13.4h.01M23.4 13h.01" strokeWidth={2.4} />
      <path d="M20 13.4c0 1.6-.6 2.6-1.4 3.2M23.4 13c0 1.6-.6 2.6-1.4 3.2" strokeWidth={1.3} />
    </Svg>
  ),
  "Computer Applications": (p) => (
    <Svg {...p}>
      <rect x="4" y="5.5" width="24" height="17" rx="2.6" />
      <path d="M4 9.5h24" />
      <rect x="4" y="5.5" width="24" height="4" rx="2" fill={F} stroke="none" />
      <path d="m11.6 13.4-2.8 2.6 2.8 2.6M20.4 13.4l2.8 2.6-2.8 2.6M17.4 12.8l-2.8 6.4" strokeWidth={1.4} />
      <path d="M12 27h8M16 22.5V27" />
    </Svg>
  ),
  "Computer Science": (p) => (
    <Svg {...p}>
      <rect x="8.5" y="8.5" width="15" height="15" rx="2.4" fill={F} />
      <rect x="12.5" y="12.5" width="7" height="7" rx="1.2" />
      <path d="M12.5 4.5v4M16 4.5v4M19.5 4.5v4M12.5 23.5v4M16 23.5v4M19.5 23.5v4M4.5 12.5h4M4.5 16h4M4.5 19.5h4M23.5 12.5h4M23.5 16h4M23.5 19.5h4" />
    </Svg>
  ),
  EVS: (p) => (
    <Svg {...p}>
      <path d="M16 27V15" />
      <path d="M16 17.4c-.6-5.2-4-8-9.4-8 0 5.6 3.4 8.4 9.4 8Z" fill={F} />
      <path d="M16 14.6c.4-5.6 3.8-9.2 10-9.2 0 6.2-3.6 9.4-10 9.2Z" fill={F} />
      <path d="M8 27h16" />
      <path d="M10.4 12.4c1.8.8 3.4 2.2 4.6 4M21.6 8.6c-1.8 1.2-3.4 3-4.6 5" strokeWidth={1.1} opacity=".6" />
    </Svg>
  ),
  Science: (p) => (
    <Svg {...p}>
      <circle cx="16" cy="16" r="2.6" fill={F} />
      <ellipse cx="16" cy="16" rx="11.5" ry="4.6" />
      <ellipse cx="16" cy="16" rx="11.5" ry="4.6" transform="rotate(60 16 16)" />
      <ellipse cx="16" cy="16" rx="11.5" ry="4.6" transform="rotate(120 16 16)" />
    </Svg>
  ),
  Hindi: (p) => (
    <Svg {...p}>
      <rect x="4.5" y="4.5" width="23" height="23" rx="5" fill={F} stroke="none" />
      <path d="M7.5 9.5h17" />
      <path d="M12.5 9.5v5.2c0 2.4-1.4 3.8-3.4 3.8M9 14.4c2.4-.4 5.4.4 6.4 3s-.6 5.8-3.6 6.6" />
      <path d="M20.5 9.5V24M17 15.4h3.5" />
    </Svg>
  ),
  "General awareness": (p) => (
    <Svg {...p}>
      <path d="M11.4 21.2c-2.6-1.8-4-4.4-4-7.4a8.6 8.6 0 0 1 17.2 0c0 3-1.4 5.6-4 7.4v2.4h-9.2v-2.4Z" fill={F} />
      <path d="M12.4 27h7.2" />
      <path d="M16 23.6v-6.4l-2.2-2.2M16 17.2l2.2-2.2" strokeWidth={1.3} />
    </Svg>
  ),
  Economics: (p) => (
    <Svg {...p}>
      <path d="M5 27h22" />
      <rect x="7" y="17" width="4.4" height="10" rx="1" fill={F} />
      <rect x="13.8" y="12" width="4.4" height="15" rx="1" fill={F} />
      <rect x="20.6" y="7" width="4.4" height="20" rx="1" fill={F} />
      <path d="m6 12 7-6 5 3.6L26 4" strokeWidth={1.3} />
    </Svg>
  ),
  Accounts: (p) => (
    <Svg {...p}>
      <rect x="6" y="4" width="20" height="24" rx="2.4" fill={F} />
      <path d="M16 4v24M10 10h3M10 15h3M10 20h3M19 10h3M19 15h3M19 22h3" strokeWidth={1.3} />
      <path d="M18.5 19.5h4.5" />
    </Svg>
  ),
  Commerce: (p) => (
    <Svg {...p}>
      <path d="M5 13h22l-2 4H7z" fill={F} />
      <path d="M6 13 9 6h14l3 7M8 17v10h16V17M13 27v-6h6v6" />
    </Svg>
  ),
};
export const subjectKeys = Object.keys(SUBJECT_ICONS);
export function SubjectIcon({ subject, size = 24, className }: P & { subject: string }) {
  const I = SUBJECT_ICONS[subject] || SUBJECT_ICONS[subject.replace(/^ISC /, "")] || SUBJECT_ICONS.Science;
  return <>{I({ size, className })}</>;
}

/* Interface icons, 24 grid. */
const U = ({ size = 18, className, children }: P & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{children}</svg>
);
export const IconArrow = (p: P) => <U {...p}><path d="M5 12h14M13 6l6 6-6 6" /></U>;
export const IconUp = (p: P) => <U {...p}><path d="M12 19V5M6 11l6-6 6 6" /></U>;
export const IconSearch = (p: P) => <U {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></U>;
export const IconAttach = (p: P) => <U {...p}><path d="m20.4 11.6-7.9 7.9a5 5 0 0 1-7.1-7.1l8.3-8.3a3.4 3.4 0 0 1 4.8 4.8l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" /></U>;
export const IconImage = (p: P) => <U {...p}><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m4 17 4.6-4.4a1.6 1.6 0 0 1 2.2 0L16 17.6M14 15.4l1.6-1.5a1.6 1.6 0 0 1 2.2 0L20 16" /></U>;
export const IconFile = (p: P) => <U {...p}><path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8L14 3.5Z" /><path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" /></U>;
export const IconClose = (p: P) => <U {...p}><path d="M6 6l12 12M18 6 6 18" /></U>;
export const IconClock = (p: P) => <U {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></U>;
export const IconFlame = (p: P) => <U {...p}><path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.4-2.2-5.6-3.6-7.6-.3 1.8-1.2 3-2.4 3.6.2-3.2-1.2-5.8-3.8-7.8.2 3-1.6 5.2-3 7.2A7.6 7.6 0 0 0 5.5 15c0 3.5 2.6 6 6.5 6Z" /></U>;
export const IconCheck = (p: P) => <U {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></U>;
export const IconPaper = (p: P) => <U {...p}><path d="M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z" /><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4" /></U>;
export const IconTarget = (p: P) => <U {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></U>;
export const IconSpark = (p: P) => <U {...p}><path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6 6l2.6 2.6M15.4 15.4 18 18M18 6l-2.6 2.6M8.6 15.4 6 18" /></U>;
export const IconBook = (p: P) => <U {...p}><path d="M12 6.6C10 5 7.3 4.5 4 4.8v13.4c3.3-.3 6 .2 8 1.8 2-1.6 4.7-2.1 8-1.8V4.8c-3.3-.3-6 .2-8 1.8ZM12 6.6V20" /></U>;
export const IconCode = (p: P) => <U {...p}><path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.4 5.5l-2.8 13" /></U>;
export const IconChevron = (p: P) => <U {...p}><path d="m9 6 6 6-6 6" /></U>;
