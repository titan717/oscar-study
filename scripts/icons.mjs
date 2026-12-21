// Dasu icon set: detailed, layered SVG icons (64x64) with a darker base layer for the chunky 3D look.
import { mkdirSync, writeFileSync } from "node:fs";

let gid = 0;
const lg = (a, b, dir = "v") => { const id = `g${++gid}`; return { id, def: `<linearGradient id="${id}" x1="0" y1="0" x2="${dir === "v" ? 0 : 1}" y2="${dir === "v" ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>` }; };
const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"><defs>${defs.join("")}</defs>${body}</svg>`;
const shine = (d) => `<path d="${d}" fill="#fff" opacity=".45"/>`;

const icons = {};

// ---------- Game stats ----------
{ const o = lg("#FFD23F", "#FF9600"), r = lg("#FF9600", "#FF4B1F"), i = lg("#FFF8C4", "#FFD23F");
  const flame = (a, b, c) => `<path d="M32 4 C40 14 52 24 52 40 C52 52 43 60 32 60 C21 60 12 52 12 40 C12 30 18 24 22 18 C23 26 27 30 31 30 C34 22 33 12 32 4 Z" fill="url(#${a})"/>
<path d="M32 4 C40 14 52 24 52 40 C52 52 43 60 32 60 C42 54 46 46 44 36 C42 26 36 18 32 4 Z" fill="url(#${b})" opacity=".55"/>
<path d="M32 30 C38 36 42 42 42 48 C42 54 37 58 32 58 C26 58 22 54 22 48 C22 42 27 38 32 30 Z" fill="url(#${c})"/>`;
  icons.streak = svg([o.def, r.def, i.def], flame(o.id, r.id, i.id) + shine("M20 34 C20 28 23 24 25 22 C25 28 23 32 20 34 Z"));
  const g1 = lg("#E5E7EB", "#AFAFAF"), g2 = lg("#AFAFAF", "#8A8A8A"), g3 = lg("#F7F7F7", "#E5E5E5");
  icons["streak-off"] = svg([g1.def, g2.def, g3.def], flame(g1.id, g2.id, g3.id)); }

{ const a = lg("#E9B8FF", "#B65CFF"), b = lg("#C77DFF", "#8E2DE2");
  icons.gem = svg([a.def, b.def], `<path d="M14 10 H50 L60 26 L32 58 L4 26 Z" fill="url(#${b.id})"/>
<path d="M14 10 H50 L60 26 H4 Z" fill="url(#${a.id})"/><path d="M4 26 H60 L32 58 Z" fill="url(#${b.id})"/>
<path d="M22 26 L32 58 L42 26 Z" fill="#fff" opacity=".22"/><path d="M14 10 L22 26 L32 10 Z M32 10 L42 26 L50 10 Z" fill="#fff" opacity=".28"/>
<path d="M18 14 L24 14 L20 22 Z" fill="#fff" opacity=".8"/>`); }

{ const a = lg("#FF8A8A", "#FF4B4B"), b = lg("#FF4B4B", "#D92F2F");
  const heart = "M32 56 C26 51 6 38 6 22 C6 13 13 6 21 6 C26 6 30 9 32 13 C34 9 38 6 43 6 C51 6 58 13 58 22 C58 38 38 51 32 56 Z";
  icons.heart = svg([a.def, b.def], `<path d="${heart}" fill="url(#${b.id})"/><path d="${heart}" transform="translate(0 -3)" fill="url(#${a.id})"/>${shine("M14 18 C15 13 19 11 23 12 C19 14 17 17 16 22 Z")}`);
  icons["heart-empty"] = svg([], `<path d="${heart}" fill="#E5E5E5"/><path d="${heart}" transform="translate(0 -3)" fill="#F1F1F1" stroke="#D4D4D4" stroke-width="2"/>`);
  const c = lg("#9BE8FF", "#1CB0F6");
  icons["heart-infinite"] = svg([a.def, b.def, c.def], `<path d="${heart}" fill="url(#${b.id})"/><path d="${heart}" transform="translate(0 -3)" fill="url(#${a.id})"/><path d="M20 28 C20 22 28 22 32 28 C36 34 44 34 44 28 C44 22 36 22 32 28 C28 34 20 34 20 28 Z" stroke="#fff" stroke-width="4" fill="none"/>`); }

{ const a = lg("#FFE066", "#FFC800"), b = lg("#FFC800", "#E8A200");
  icons.xp = svg([a.def, b.def], `<path d="M38 2 L10 36 H28 L24 62 L54 24 H36 Z" fill="url(#${b.id})" transform="translate(1 2)"/><path d="M38 2 L10 36 H28 L24 62 L54 24 H36 Z" fill="url(#${a.id})"/>${shine("M34 8 L18 30 H24 Z")}`); }

{ const a = lg("#FFE066", "#FFB800"), b = lg("#E8A200", "#B87A00");
  icons.crown = svg([a.def, b.def], `<path d="M6 20 L20 32 L32 10 L44 32 L58 20 L52 50 H12 Z" fill="url(#${a.id})"/><rect x="12" y="48" width="40" height="8" rx="3" fill="url(#${b.id})"/>
<circle cx="6" cy="20" r="4" fill="#FF4B4B"/><circle cx="58" cy="20" r="4" fill="#FF4B4B"/><circle cx="32" cy="10" r="4.5" fill="#1CB0F6"/><circle cx="32" cy="38" r="5" fill="#58CC02"/>${shine("M16 36 L20 32 L24 40 L22 46 H16 Z")}`); }

{ const a = lg("#FFE066", "#FFB800"), b = lg("#E8A200", "#A86E00");
  icons.trophy = svg([a.def, b.def], `<path d="M14 10 C4 10 4 30 18 32" stroke="url(#${b.id})" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M50 10 C60 10 60 30 46 32" stroke="url(#${b.id})" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M14 6 H50 V22 C50 34 42 42 32 42 C22 42 14 34 14 22 Z" fill="url(#${a.id})"/><rect x="27" y="40" width="10" height="10" fill="url(#${b.id})"/><path d="M18 50 H46 L48 58 H16 Z" fill="#8B5A2B"/><path d="M18 50 H46 V53 H18 Z" fill="#A86B3A"/>
<path d="M32 14 l2.6 5.4 5.9.8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8z" fill="#fff" opacity=".75"/>${shine("M19 10 H24 V24 C24 30 26 34 28 36 C22 34 19 28 19 22 Z")}`); }

{ const w = lg("#C8864B", "#8B5A2B"), wd = lg("#8B5A2B", "#5E3A18"), g = lg("#FFE066", "#E8A200");
  const base = `<rect x="6" y="28" width="52" height="30" rx="5" fill="url(#${wd.id})"/><rect x="6" y="28" width="52" height="26" rx="5" fill="url(#${w.id})"/><rect x="6" y="36" width="52" height="5" fill="url(#${g.id})"/><rect x="27" y="32" width="10" height="14" rx="2" fill="url(#${g.id})"/><circle cx="32" cy="40" r="2" fill="#5E3A18"/>`;
  icons.chest = svg([w.def, wd.def, g.def], `${base}<path d="M6 30 C6 14 14 8 32 8 C50 8 58 14 58 30 Z" fill="url(#${w.id})"/><path d="M6 26 H58 V31 H6 Z" fill="url(#${g.id})"/>${shine("M12 24 C12 16 18 12 26 12 C20 15 16 19 15 25 Z")}`);
  icons["chest-open"] = svg([w.def, wd.def, g.def], `<path d="M10 28 L6 6 C20 2 44 2 58 6 L54 28 Z" fill="url(#${wd.id})"/>${base}<path d="M14 30 C20 20 44 20 50 30 Z" fill="#FFE066"/><circle cx="24" cy="24" r="4" fill="#B65CFF"/><circle cx="38" cy="22" r="4" fill="#FFC800"/>`); }

{ const a = lg("#E0F7FF", "#7DD3FC"), b = lg("#7DD3FC", "#0EA5E9");
  icons.freeze = svg([a.def, b.def], `<rect x="8" y="10" width="48" height="48" rx="10" fill="url(#${b.id})"/><rect x="8" y="6" width="48" height="46" rx="10" fill="url(#${a.id})"/>
<path d="M32 14 V44 M19 21 L45 37 M45 21 L19 37" stroke="#0EA5E9" stroke-width="3.5" stroke-linecap="round"/><path d="M28 16 L32 20 L36 16 M28 42 L32 38 L36 42" stroke="#0EA5E9" stroke-width="3" fill="none" stroke-linecap="round"/>${shine("M14 12 H26 C20 14 16 18 14 24 Z")}`); }

{ const r = lg("#FF8A8A", "#FF4B4B");
  icons.target = svg([r.def], `<circle cx="30" cy="34" r="26" fill="url(#${r.id})"/><circle cx="30" cy="34" r="19" fill="#fff"/><circle cx="30" cy="34" r="12" fill="url(#${r.id})"/><circle cx="30" cy="34" r="5" fill="#fff"/>
<path d="M30 34 L54 10" stroke="#3C3C3C" stroke-width="3.5" stroke-linecap="round"/><path d="M50 6 L58 6 L58 14 L54 10 Z" fill="#1CB0F6"/>`); }

{ const a = lg("#FFE066", "#FFC800");
  icons.star = svg([a.def], `<path d="M32 4 l8.3 17 18.7 2.7 -13.5 13.2 3.2 18.6 -16.7 -8.8 -16.7 8.8 3.2 -18.6 -13.5 -13.2 18.7 -2.7z" fill="url(#${a.id})" stroke="#E8A200" stroke-width="2.5" stroke-linejoin="round"/>${shine("M24 22 L30 12 L32 20 Z")}`); }

{ const a = lg("#D1D5DB", "#9CA3AF");
  icons.lock = svg([a.def], `<path d="M20 28 V20 C20 12 26 8 32 8 C38 8 44 12 44 20 V28" stroke="#9CA3AF" stroke-width="6" fill="none"/><rect x="12" y="26" width="40" height="32" rx="7" fill="url(#${a.id})"/><circle cx="32" cy="40" r="5" fill="#6B7280"/><rect x="30" y="42" width="4" height="9" rx="2" fill="#6B7280"/>`); }

{ const a = lg("#89E219", "#58CC02");
  icons.check = svg([a.def], `<circle cx="32" cy="34" r="26" fill="#58A700"/><circle cx="32" cy="31" r="26" fill="url(#${a.id})"/><path d="M19 32 L28 41 L46 22" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
  const r = lg("#FF8A8A", "#FF4B4B");
  icons.cross = svg([r.def], `<circle cx="32" cy="34" r="26" fill="#D92F2F"/><circle cx="32" cy="31" r="26" fill="url(#${r.id})"/><path d="M22 21 L42 41 M42 21 L22 41" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`); }

{ const a = lg("#93C5FD", "#1CB0F6");
  icons.bulb = svg([a.def], `<path d="M32 4 C20 4 12 13 12 24 C12 32 17 37 21 41 C23 43 24 46 24 49 H40 C40 46 41 43 43 41 C47 37 52 32 52 24 C52 13 44 4 32 4 Z" fill="#FFD23F"/><path d="M32 4 C44 4 52 13 52 24 C52 32 47 37 43 41 C41 43 40 46 40 49 H34 C36 40 46 34 46 22 C46 12 40 6 32 4 Z" fill="#FFB800"/>
<rect x="24" y="49" width="16" height="5" rx="2" fill="#9CA3AF"/><rect x="26" y="54" width="12" height="5" rx="2.5" fill="#6B7280"/><path d="M26 30 L30 36 L32 26 L34 36 L38 30" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${shine("M20 18 C22 12 26 9 30 9 C26 12 23 16 22 22 Z")}`); }

{ const a = lg("#60A5FA", "#2563EB"), b = lg("#93C5FD", "#3B82F6");
  icons.oscar = svg([a.def, b.def], `<path d="M8 12 C8 8 11 6 15 6 H49 C53 6 56 8 56 12 V40 C56 44 53 46 49 46 H28 L16 58 V46 H15 C11 46 8 44 8 40 Z" fill="url(#${a.id})"/>
<path d="M32 14 C33 22 35 24 43 26 C35 28 33 30 32 38 C31 30 29 28 21 26 C29 24 31 22 32 14 Z" fill="#fff"/><path d="M45 12 C45.5 15 46.5 16 49 16.5 C46.5 17 45.5 18 45 21 C44.5 18 43.5 17 41 16.5 C43.5 16 44.5 15 45 12 Z" fill="#fff" opacity=".85"/>`); }

{ const a = lg("#E5E7EB", "#9CA3AF");
  icons.settings = svg([a.def], `<path d="M28 4 H36 L38 12 L44 15 L51 10 L56 15 L52 22 L55 28 L62 30 V36 L55 38 L52 44 L56 51 L51 56 L44 52 L38 55 L36 62 H28 L26 55 L20 52 L13 56 L8 51 L12 44 L9 38 L2 36 V30 L9 28 L12 22 L8 15 L13 10 L20 15 L26 12 Z" fill="url(#${a.id})"/><circle cx="32" cy="33" r="10" fill="#fff"/><circle cx="32" cy="33" r="5" fill="#9CA3AF"/>`); }

// ---------- Leagues ----------
const leagues = { bronze: ["#E8A06A", "#B8693A"], silver: ["#E5E7EB", "#9CA3AF"], gold: ["#FFE066", "#E8A200"], emerald: ["#6EE7B7", "#059669"], sapphire: ["#93C5FD", "#2563EB"], ruby: ["#FDA4AF", "#E11D48"], amethyst: ["#D8B4FE", "#9333EA"], diamond: ["#E0F2FE", "#38BDF8"] };
for (const [k, [a1, a2]] of Object.entries(leagues)) {
  const a = lg(a1, a2);
  icons[`league-${k}`] = svg([a.def], `<path d="M32 4 L56 12 V30 C56 46 44 56 32 60 C20 56 8 46 8 30 V12 Z" fill="${a2}"/><path d="M32 2 L56 10 V28 C56 44 44 54 32 58 C20 54 8 44 8 28 V10 Z" fill="url(#${a.id})"/>
<path d="M32 10 L48 15 V28 C48 39 40 46 32 49 C24 46 16 39 16 28 V15 Z" fill="#fff" opacity=".28"/><path d="M32 18 l4.4 9 9.9 1.4 -7.2 7 1.7 9.8 -8.8 -4.6 -8.8 4.6 1.7 -9.8 -7.2 -7 9.9 -1.4z" fill="#fff"/>${shine("M14 14 L28 9 C22 14 18 20 16 30 L14 28 Z")}`);
}

// ---------- Subjects ----------
const tile = (c1, c2, inner, defs = []) => { const a = lg(c1, c2); return svg([a.def, ...defs], `<rect x="2" y="6" width="60" height="56" rx="16" fill="${c2}"/><rect x="2" y="2" width="60" height="56" rx="16" fill="url(#${a.id})"/>${inner}<path d="M8 12 C8 7 12 5 18 5 H30 C20 8 12 14 9 26 Z" fill="#fff" opacity=".22"/>`); };
icons["subj-mathematics"] = tile("#60A5FA", "#2563EB", `<path d="M14 18 H28 M21 11 V25" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 18 H50" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M16 36 L26 46 M26 36 L16 46" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 38 H50 M36 45 H50" stroke="#FFD23F" stroke-width="5" stroke-linecap="round"/>`);
icons["subj-physics"] = tile("#A78BFA", "#7C3AED", `<ellipse cx="32" cy="30" rx="22" ry="9" stroke="#fff" stroke-width="3.5" fill="none"/><ellipse cx="32" cy="30" rx="22" ry="9" transform="rotate(60 32 30)" stroke="#fff" stroke-width="3.5" fill="none"/><ellipse cx="32" cy="30" rx="22" ry="9" transform="rotate(-60 32 30)" stroke="#fff" stroke-width="3.5" fill="none"/><circle cx="32" cy="30" r="5.5" fill="#FFD23F"/>`);
icons["subj-chemistry"] = tile("#34D399", "#059669", `<path d="M25 10 H39 M27 10 V24 L14 46 C12 50 14 54 19 54 H45 C50 54 52 50 50 46 L37 24 V10" stroke="#fff" stroke-width="4" fill="none" stroke-linejoin="round"/><path d="M18 42 H46 L49 47 C50 50 48 52 45 52 H19 C16 52 14 50 15 47 Z" fill="#FFD23F"/><circle cx="28" cy="36" r="3" fill="#fff"/><circle cx="36" cy="30" r="2" fill="#fff"/>`);
icons["subj-biology"] = tile("#4ADE80", "#16A34A", `<path d="M14 50 C14 26 30 12 52 12 C52 36 38 50 14 50 Z" fill="#fff"/><path d="M14 50 C24 40 34 30 46 18" stroke="#16A34A" stroke-width="3.5" stroke-linecap="round"/><path d="M26 38 L24 28 M34 30 L32 22 M30 34 L40 34 M38 26 L46 27" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round"/>`);
icons["subj-history"] = tile("#FBBF24", "#D97706", `<path d="M14 14 H44 C48 14 50 17 50 20 V48 H20 C16 48 14 45 14 42 Z" fill="#FFF7E0"/><path d="M14 14 C10 14 8 17 8 20 C8 23 10 26 14 26" fill="#FDE68A" stroke="#B45309" stroke-width="2"/><path d="M50 48 C54 48 56 45 56 42 C56 39 54 36 50 36" fill="#FDE68A" stroke="#B45309" stroke-width="2"/><path d="M22 24 H42 M22 31 H42 M22 38 H36" stroke="#B45309" stroke-width="3" stroke-linecap="round"/>`);
icons["subj-civics"] = tile("#FB923C", "#EA580C", `<path d="M12 24 L32 12 L52 24 Z" fill="#fff"/><path d="M22 22 C22 14 42 14 42 22" fill="#FFD23F"/><rect x="14" y="26" width="36" height="4" fill="#fff"/><path d="M18 30 V44 M26 30 V44 M38 30 V44 M46 30 V44" stroke="#fff" stroke-width="4"/><rect x="11" y="45" width="42" height="6" rx="2" fill="#fff"/><path d="M32 6 V12" stroke="#fff" stroke-width="2"/><path d="M32 6 H38 V9 H32" fill="#FFD23F"/>`);
icons["subj-geography"] = tile("#22D3EE", "#0891B2", `<circle cx="32" cy="30" r="20" fill="#0EA5E9"/><path d="M20 18 C24 22 22 28 28 30 C32 32 30 38 26 42 C22 40 16 34 14 28 C15 24 17 20 20 18 Z M36 12 C42 14 48 18 50 26 C46 28 42 26 40 30 C38 34 42 38 40 44 C36 44 34 38 34 34 C34 28 30 24 34 18 Z" fill="#4ADE80"/><circle cx="32" cy="30" r="20" stroke="#fff" stroke-width="3" fill="none"/><path d="M32 50 V56 M22 56 H42" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`);
icons["subj-english"] = tile("#F472B6", "#DB2777", `<path d="M14 46 L40 14 C42 12 46 12 48 14 C50 16 50 20 48 22 L22 54 L12 56 Z" fill="#fff"/><path d="M40 14 L48 22" stroke="#DB2777" stroke-width="3"/><path d="M14 46 L22 54" stroke="#DB2777" stroke-width="2.5"/><path d="M36 50 H52" stroke="#FFD23F" stroke-width="4" stroke-linecap="round"/>`);
icons["subj-literature"] = tile("#F87171", "#DC2626", `<path d="M10 14 C10 12 12 10 14 10 H30 C32 10 34 12 34 14 V30 C34 40 28 46 22 46 C16 46 10 40 10 30 Z" fill="#fff"/><circle cx="17" cy="22" r="2.6" fill="#DC2626"/><circle cx="27" cy="22" r="2.6" fill="#DC2626"/><path d="M16 32 Q22 38 28 32" stroke="#DC2626" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M30 22 C30 20 32 18 34 18 H50 C52 18 54 20 54 22 V38 C54 48 48 54 42 54 C36 54 30 48 30 38 Z" fill="#FFD23F"/><circle cx="37" cy="30" r="2.6" fill="#92400E"/><circle cx="47" cy="30" r="2.6" fill="#92400E"/><path d="M36 44 Q42 38 48 44" stroke="#92400E" stroke-width="3" fill="none" stroke-linecap="round"/>`);
icons["subj-computer"] = tile("#64748B", "#334155", `<rect x="10" y="12" width="44" height="30" rx="4" fill="#0F172A"/><path d="M20 22 L15 27 L20 32 M44 22 L49 27 L44 32" stroke="#5EEAD4" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M35 19 L29 35" stroke="#FFD23F" stroke-width="3.5" stroke-linecap="round"/><path d="M6 46 H58 L54 52 H10 Z" fill="#CBD5E1"/>`);
icons["subj-economics"] = tile("#FFD84D", "#E0A800", `<path d="M12 50 H54" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><rect x="14" y="34" width="8" height="14" rx="2" fill="#fff"/><rect x="27" y="26" width="8" height="22" rx="2" fill="#fff"/><rect x="40" y="16" width="8" height="32" rx="2" fill="#B45309"/><path d="M14 26 L28 16 L36 20 L50 8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
icons["subj-commerce"] = tile("#FFB547", "#FF9600", `<rect x="8" y="20" width="48" height="32" rx="6" fill="#fff"/><path d="M24 20 V14 C24 12 26 10 28 10 H36 C38 10 40 12 40 14 V20" stroke="#fff" stroke-width="4" fill="none"/><rect x="8" y="30" width="48" height="5" fill="#FED7AA"/><rect x="28" y="28" width="8" height="9" rx="2" fill="#C2410C"/>`);
icons["subj-hindi"] = tile("#FACC15", "#CA8A04", `<path d="M44 8 C30 14 22 28 20 46 L24 46 C28 32 36 20 48 12 Z" fill="#fff"/><path d="M44 8 C46 18 40 30 26 40" stroke="#0D9488" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="18" r="4" fill="#2563EB"/><circle cx="40" cy="18" r="2" fill="#14B8A6"/><path d="M14 48 H34 L32 56 H16 Z" fill="#1E293B"/><path d="M20 46 L18 50" stroke="#1E293B" stroke-width="3" stroke-linecap="round"/>`);

// ---------- Navigation (two-tone, they tint with the theme) ----------
const nav = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${inner}</svg>`;
icons["nav-learn"] = nav(`<path d="M8 30 L32 10 L56 30 V54 C56 56 54 58 52 58 H40 V42 H24 V58 H12 C10 58 8 56 8 54 Z" fill="#FF8A2A"/><path d="M4 32 L32 8 L60 32" stroke="#C9471A" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="24" y="40" width="16" height="18" rx="3" fill="#C9471A"/><circle cx="32" cy="26" r="5" fill="#FFD23F"/>`);
icons["nav-practice"] = nav(`<rect x="4" y="24" width="8" height="16" rx="3" fill="#1CB0F6"/><rect x="52" y="24" width="8" height="16" rx="3" fill="#1CB0F6"/><rect x="10" y="16" width="10" height="32" rx="4" fill="#1899D6"/><rect x="44" y="16" width="10" height="32" rx="4" fill="#1899D6"/><rect x="20" y="28" width="24" height="8" rx="3" fill="#9CA3AF"/>`);
icons["nav-papers"] = nav(`<rect x="14" y="10" width="38" height="48" rx="5" fill="#CE82FF" transform="rotate(8 33 34)"/><rect x="10" y="6" width="38" height="48" rx="5" fill="#fff" stroke="#9333EA" stroke-width="3"/><path d="M18 18 H40 M18 26 H40 M18 34 H32" stroke="#9333EA" stroke-width="3.5" stroke-linecap="round"/><circle cx="38" cy="44" r="7" fill="#FF4B4B"/><path d="M35 44 L37.5 46.5 L41.5 41.5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`);
icons["nav-league"] = icons["league-gold"];
icons["nav-profile"] = nav(`<circle cx="32" cy="22" r="13" fill="#14B8A6"/><path d="M8 58 C8 44 18 36 32 36 C46 36 56 44 56 58 Z" fill="#14B8A6"/><circle cx="32" cy="22" r="13" fill="#5EEAD4" opacity=".5"/>`);
icons["nav-ask"] = icons.oscar;

// ---------- Path node glyphs (white, drawn on coloured nodes) ----------
icons["node-star"] = nav(`<path d="M32 6 l7.6 15.5 17.1 2.5 -12.4 12 2.9 17 -15.2 -8 -15.2 8 2.9 -17 -12.4 -12 17.1 -2.5z" fill="#fff"/>`);
icons["node-book"] = nav(`<path d="M6 14 C14 10 24 10 31 16 V54 C24 48 14 48 6 52 Z M58 14 C50 10 40 10 33 16 V54 C40 48 50 48 58 52 Z" fill="#fff"/>`);
icons["node-dumbbell"] = nav(`<rect x="4" y="24" width="8" height="16" rx="3" fill="#fff"/><rect x="52" y="24" width="8" height="16" rx="3" fill="#fff"/><rect x="11" y="16" width="10" height="32" rx="4" fill="#fff"/><rect x="43" y="16" width="10" height="32" rx="4" fill="#fff"/><rect x="20" y="28" width="24" height="8" rx="3" fill="#fff"/>`);
icons["node-trophy"] = nav(`<path d="M16 8 H48 V22 C48 32 41 38 32 38 C23 38 16 32 16 22 Z" fill="#fff"/><path d="M16 12 C6 12 6 28 18 30 M48 12 C58 12 58 28 46 30" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="28" y="38" width="8" height="10" fill="#fff"/><rect x="18" y="48" width="28" height="8" rx="3" fill="#fff"/>`);
icons["node-check"] = nav(`<path d="M12 34 L26 48 L52 18" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
icons["node-paper"] = nav(`<path d="M14 6 H40 L52 18 V58 H14 Z" fill="#fff"/><path d="M40 6 V18 H52" fill="#E5E5E5"/><path d="M22 28 H44 M22 36 H44 M22 44 H36" stroke="#AFAFAF" stroke-width="3.5" stroke-linecap="round"/>`);
icons["node-flash"] = nav(`<rect x="10" y="14" width="34" height="42" rx="5" fill="#fff" opacity=".6" transform="rotate(-10 27 35)"/><rect x="20" y="8" width="34" height="42" rx="5" fill="#fff"/><path d="M30 22 H44 M30 30 H44 M30 38 H38" stroke="#AFAFAF" stroke-width="3.5" stroke-linecap="round"/>`);

// ---------- UI glyphs: one weight (6.5 on 64), round caps, white so the app tints them ----------
const ui = (body) => svg([], `<g fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round">${body}</g>`);
icons["ui-close"] = ui(`<path d="M18 18 L46 46 M46 18 L18 46"/>`);
icons["ui-check"] = ui(`<path d="M14 33 L27 46 L50 20"/>`);
icons["ui-back"] = ui(`<path d="M50 32 H16 M30 16 L14 32 L30 48"/>`);
icons["ui-up"] = ui(`<path d="M32 52 V14 M16 30 L32 14 L48 30"/>`);
icons["ui-down"] = ui(`<path d="M32 12 V50 M16 34 L32 50 L48 34"/>`);
icons["ui-chevron"] = ui(`<path d="M24 14 L42 32 L24 50"/>`);
icons["ui-external"] = ui(`<path d="M28 14 H16 C14 14 12 16 12 18 V48 C12 50 14 52 16 52 H46 C48 52 50 50 50 48 V36 M36 12 H52 V28 M52 12 L30 34"/>`);
icons["ui-download"] = ui(`<path d="M32 10 V40 M18 28 L32 42 L46 28 M12 52 H52"/>`);
icons["ui-saved"] = svg([], `<circle cx="32" cy="32" r="26" fill="#fff"/><path d="M20 33 L29 42 L45 23" stroke="#000" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>`).replace('<circle', '<mask id="m"><rect width="64" height="64" fill="#fff"/><path d="M20 33 L29 42 L45 23" stroke="#000" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></mask><circle mask="url(#m)"');
icons["ui-refresh"] = ui(`<path d="M50 30 A18 18 0 1 0 44 46 M50 14 V30 H34"/>`);
icons["ui-edit"] = ui(`<path d="M14 50 L16 40 L42 14 L50 22 L24 48 Z M36 20 L44 28"/>`);
icons["ui-add"] = ui(`<circle cx="32" cy="32" r="22"/><path d="M32 22 V42 M22 32 H42"/>`);
icons["ui-copy"] = ui(`<rect x="22" y="22" width="30" height="30" rx="5"/><path d="M14 40 V16 C14 14 16 12 18 12 H40"/>`);
icons["ui-photo"] = ui(`<rect x="10" y="14" width="44" height="36" rx="6"/><path d="M12 44 L26 30 L38 42 L44 36 L52 44"/><circle cx="42" cy="25" r="3"/>`);
icons["ui-new-chat"] = ui(`<path d="M10 16 C10 13 12 11 15 11 H49 C52 11 54 13 54 16 V40 C54 43 52 45 49 45 H26 L14 55 V45 C12 45 10 43 10 40 Z M32 20 V36 M24 28 H40"/>`);
icons["ui-play"] = svg([], `<path d="M22 12 L52 32 L22 52 Z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>`);
icons["ui-pause"] = svg([], `<rect x="16" y="12" width="11" height="40" rx="3" fill="#fff"/><rect x="37" y="12" width="11" height="40" rx="3" fill="#fff"/>`);
icons["ui-video"] = svg([], `<rect x="6" y="12" width="52" height="40" rx="9" fill="#fff"/><path d="M27 23 L42 32 L27 41 Z" fill="#000" opacity=".0"/>`).replace('<rect x="6"', '<mask id="v"><rect width="64" height="64" fill="#fff"/><path d="M27 22 L43 32 L27 42 Z" fill="#000" stroke="#000" stroke-width="3" stroke-linejoin="round"/></mask><rect mask="url(#v)" x="6"');
icons["ui-captions"] = ui(`<rect x="8" y="14" width="48" height="36" rx="7"/><path d="M28 27 C26 25 20 25 19 30 C18 36 25 39 28 36 M45 27 C43 25 37 25 36 30 C35 36 42 39 45 36"/>`);

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const dir of ["dasu/assets/icons", "public/icons"]) {
    mkdirSync(dir, { recursive: true });
    for (const [k, v] of Object.entries(icons)) writeFileSync(`${dir}/${k}.svg`, v);
  }
  console.log("icons:", Object.keys(icons).length);
}
