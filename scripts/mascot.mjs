// Dasu 2: a round, blue, fluffy study monster with cream horns, big eyes and a wide grin.
// One parts kit drives everything: the layered parts the app rigs and animates
// (dasu/assets/mascot/parts), the flat poses (dasu/assets/mascot, public/mascot),
// the wordmark logo and the app icons. All parts share one canvas, so they stack exactly.
//
// Every outline is computed here, not drawn in an editor: fur edges are built from
// a seeded tuft generator so the silhouette stays hand-made but repeatable.
import { mkdirSync, writeFileSync } from "node:fs";

export const C = {
  ink: "#1D2A4D", white: "#FFFFFF",
  fur: "#45ADF2", furHi: "#8DD4FF", furLo: "#2387D8", furDeep: "#1A63AE",
  belly: "#BFE7FF", bellyLo: "#93D2F7",
  horn: "#FBF3DF", hornLo: "#E3D2AC", hornDeep: "#C7B184",
  pad: "#9FDBFF", blush: "#FF9DB5",
  mouth: "#6B1838", tongue: "#FF7FA0", tongueLo: "#E85D84",
  iris: "#23315C", irisHi: "#3D5BA8",
  brand: "#58CC02", brandLo: "#3E9A00", brandHi: "#89E219",
  gold: "#FFC93C", goldLo: "#E89F00", tear: "#6CC8FF", fire1: "#FF5A2B", fire2: "#FFB020",
};
const S = 3.2; // outline width

// ------------------------------------------------------------- helpers
const r2 = (n) => Math.round(n * 100) / 100;
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** Closed fluffy outline around an ellipse: n tufts, each a flick that leans by `lean` radians. */
function fluff(cx, cy, rx, ry, { n = 22, amp = 0.09, lean = 0.35, seed = 1, from = 0, to = Math.PI * 2, closeVia = null } = {}) {
  const rnd = rng(seed);
  const span = to - from, full = Math.abs(span - Math.PI * 2) < 1e-6;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = from + (span * i) / n;
    const j = 1 + (rnd() - 0.5) * 0.035;
    pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j, a]);
  }
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const a0 = pts[i - 1][2], a1 = pts[i][2];
    const am = (a0 + a1) / 2 + (a1 - a0) * lean;
    const k = 1 + amp * (0.75 + rnd() * 0.5);
    const qx = cx + Math.cos(am) * rx * k, qy = cy + Math.sin(am) * ry * k;
    d += ` Q${r2(qx)} ${r2(qy)} ${r2(pts[i][0])} ${r2(pts[i][1])}`;
  }
  if (closeVia) d += ` ${closeVia}`;
  return d + (full || closeVia ? " Z" : "");
}
/** Short fur flicks scattered inside an ellipse, for texture. */
function flicks(cx, cy, rx, ry, count, seed, color, op = 0.45, w = 1.8, len = 6) {
  const rnd = rng(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.86;
    const x = cx + Math.cos(a) * rx * rr, y = cy + Math.sin(a) * ry * rr;
    const dir = Math.atan2(y - cy, x - cx) + Math.PI / 2 + (rnd() - 0.5) * 0.6;
    const l = len * (0.7 + rnd() * 0.6);
    const ex = x + Math.cos(dir) * l * 0.5, ey = y + Math.sin(dir) * l * 0.5 + l * 0.35;
    d += `M${r2(x)} ${r2(y)} q${r2((ex - x) * 0.4 + 1.5)} ${r2((ey - y) * 0.2)} ${r2(ex - x)} ${r2(ey - y)} `;
  }
  return `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${op}"/>`;
}

const defs = `<defs>
<radialGradient id="dfur" cx=".36" cy=".26" r=".9"><stop offset="0" stop-color="${C.furHi}"/><stop offset=".45" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.furLo}"/></radialGradient>
<radialGradient id="dfurB" cx=".4" cy=".2" r=".95"><stop offset="0" stop-color="${C.fur}"/><stop offset=".7" stop-color="${C.furLo}"/><stop offset="1" stop-color="${C.furDeep}"/></radialGradient>
<radialGradient id="dbelly" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#E4F5FF"/><stop offset=".7" stop-color="${C.belly}"/><stop offset="1" stop-color="${C.bellyLo}"/></radialGradient>
<linearGradient id="dhorn" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${C.hornLo}"/><stop offset=".55" stop-color="${C.horn}"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
<radialGradient id="dwhite" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".8" stop-color="#F6F9FF"/><stop offset="1" stop-color="#DCE6F5"/></radialGradient>
<radialGradient id="diris" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="${C.irisHi}"/><stop offset=".6" stop-color="${C.iris}"/><stop offset="1" stop-color="#121A36"/></radialGradient>
<linearGradient id="dgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="${C.goldLo}"/></linearGradient>
<linearGradient id="dgreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.brandHi}"/><stop offset="1" stop-color="${C.brandLo}"/></linearGradient>
<linearGradient id="dfire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${C.fire1}"/><stop offset=".6" stop-color="${C.fire2}"/><stop offset="1" stop-color="#FFE66B"/></linearGradient>
</defs>`;
export const VB = [-12, -26, 224, 224];
const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.join(" ")}" width="224" height="224">${defs}${inner}</svg>`;
const ow = (w = S) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const o = ow();

// Pivots (canvas units) the app rotates or scales parts around. Keep in sync with lib/ui/widgets/mascot.dart.
export const PIV = {
  armL: [62, 122], armR: [138, 122], hornL: [60, 50], hornR: [140, 50], tuft: [100, 36],
  footL: [80, 174], footR: [120, 174], head: [100, 128], eyes: [100, 86], body: [100, 186],
};

// ---------------------------------------------------------------- parts
const P = {};
P.shadow = `<ellipse cx="100" cy="193" rx="48" ry="6.5" fill="#0E1A3A" opacity=".14"/>`;

// Feet: two round paws with a pale sole and three toe pads, each its own part so they can kick.
const foot = (x, flip) => `<g>
<path d="${fluff(x, 181, 18, 11, { n: 12, amp: 0.07, lean: 0.2 * flip, seed: 7 + flip })}" fill="url(#dfurB)" ${o}/>
<ellipse cx="${x + 2 * flip}" cy="186" rx="11" ry="4.6" fill="${C.pad}" opacity=".9"/>
<circle cx="${x - 7}" cy="181.5" r="2.4" fill="${C.pad}"/><circle cx="${x}" cy="180" r="2.4" fill="${C.pad}"/><circle cx="${x + 7}" cy="181.5" r="2.4" fill="${C.pad}"/>
</g>`;
P.footL = foot(80, 1);
P.footR = foot(120, -1);

// Body: one fluffy egg with a soft belly patch. The head sits over its top.
P.body = `<g>
<path d="${fluff(100, 136, 46, 44, { n: 26, amp: 0.075, lean: 0.35, seed: 11 })}" fill="url(#dfurB)" ${o}/>
<path d="${fluff(100, 146, 27, 27, { n: 18, amp: 0.06, lean: -0.3, seed: 12 })}" fill="url(#dbelly)"/>
${flicks(100, 148, 22, 20, 9, 13, C.bellyLo, 0.8, 1.6, 6)}
${flicks(100, 136, 44, 40, 18, 14, C.furDeep, 0.35, 1.8, 7)}
</g>`;

// Arms hang outward; the app rotates them about PIV. A paw with three pale toe pads at the end.
const arm = (x, y, ang) => `<g transform="rotate(${ang} ${x} ${y})">
<path d="M${x - 10} ${y - 4} L${x - 11} ${y + 32} Q${x - 12} ${y + 44} ${x} ${y + 45} Q${x + 12} ${y + 44} ${x + 11} ${y + 32} L${x + 10} ${y - 4} Q${x} ${y - 10} ${x - 10} ${y - 4} Z" fill="url(#dfur)" ${o}/>
<path d="M${x - 11} ${y + 14} q-3 2 -1 5 M${x + 11} ${y + 10} q3 2 1 5" stroke="${C.ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
<ellipse cx="${x}" cy="${y + 37}" rx="6" ry="4.6" fill="${C.pad}"/>
<circle cx="${x - 5.5}" cy="${y + 30.5}" r="2" fill="${C.pad}"/><circle cx="${x}" cy="${y + 29}" r="2" fill="${C.pad}"/><circle cx="${x + 5.5}" cy="${y + 30.5}" r="2" fill="${C.pad}"/>
</g>`;
P.armL = arm(...PIV.armL, 34);
P.armR = arm(...PIV.armR, -34);

// Horns: short cream cones that curl outward, with growth rings.
const horn = (x, y, flip, id) => {
  // Stubby and wide: a 36-unit base that curls outward to a rounded tip ~30 units up.
  const f = -flip; // outward direction (-1 = left for the left horn)
  const X = (u) => r2(x + u * f);
  const d = `M${X(-17)} ${y + 6} C${X(-15)} ${y - 8} ${X(-2)} ${y - 20} ${X(10)} ${y - 27} C${X(17)} ${y - 31} ${X(26)} ${y - 33} ${X(27)} ${y - 28} C${X(26)} ${y - 18} ${X(21)} ${y - 10} ${X(19)} ${y - 2} L${X(18)} ${y + 6} Z`;
  return `<g><defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>
<path d="${d}" fill="url(#dhorn)"/>
<g clip-path="url(#${id})">
<path d="M${X(-18)} ${y - 4} Q${X(2)} ${y - 9} ${X(22)} ${y - 6} M${X(-8)} ${y - 15} Q${X(6)} ${y - 19} ${X(22)} ${y - 16} M${X(4)} ${y - 24} Q${X(12)} ${y - 27} ${X(24)} ${y - 24}" stroke="${C.hornDeep}" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M${X(-8)} ${y + 2} Q${X(-4)} ${y - 12} ${X(10)} ${y - 22}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
</g>
<path d="${d}" fill="none" ${o}/></g>`;
};
P.hornL = horn(...PIV.hornL, 1, "dhornL");
P.hornR = horn(...PIV.hornR, -1, "dhornR");

// Tuft: a fur flick crowned by a green leaf sprout, Dasu's signature (ties to the brand green).
// It lags behind every move (follow-through).
P.tuft = `<g>
<path d="M100 36 C99 26 100 18 102 10" stroke="${C.brandLo}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
<path d="M101 16 C92 4 78 4 72 10 C80 20 92 22 101 16 Z" fill="url(#dgreen)" ${ow(2.6)}/>
<path d="M102 12 C110 -2 126 -4 132 2 C126 14 112 18 102 12 Z" fill="url(#dgreen)" ${ow(2.6)}/>
<path d="M98 15 C90 10 83 10 78 11 M105 11 C112 4 120 2 126 3" stroke="${C.brandHi}" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".9"/>
<path d="M88 42 C86 32 92 26 100 22 C98 28 100 32 103 36 C106 28 114 24 120 26 C114 30 112 37 112 44 Z" fill="url(#dfur)" ${o}/>
<path d="M95 40 C94 33 96 29 99 26" stroke="${C.furHi}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
</g>`;

// Head: a wide fluffy dome. Fringe of fur at the chin hides the join with the body.
P.head = `<g>
<path d="${fluff(100, 84, 66, 50, { n: 30, amp: 0.08, lean: 0.38, seed: 21 })}" fill="url(#dfur)" ${o}/>
${flicks(100, 74, 56, 34, 22, 22, C.furLo, 0.4, 1.8, 7)}
<path d="M60 52 Q74 42 92 40" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".42"/>
<path d="M70 46 Q76 43 82 42" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>
</g>`;

P.cheeks = `<g><ellipse cx="56" cy="104" rx="10" ry="6" fill="${C.blush}" opacity=".7"/><ellipse cx="144" cy="104" rx="10" ry="6" fill="${C.blush}" opacity=".7"/>
<path d="M51 102 l3 -2 M57 102 l3 -2 M139 102 l3 -2 M145 102 l3 -2" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></g>`;

// Eyes: whites and pupils are separate parts so pupils look around inside the whites.
const EYE = { l: 77, r: 123, y: 84, rx: 15, ry: 16.5 };
P.eyeWhites = `<g><ellipse cx="${EYE.l}" cy="${EYE.y}" rx="${EYE.rx}" ry="${EYE.ry}" fill="url(#dwhite)" ${ow(2.8)}/><ellipse cx="${EYE.r}" cy="${EYE.y}" rx="${EYE.rx}" ry="${EYE.ry}" fill="url(#dwhite)" ${ow(2.8)}/></g>`;
const pupil = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#diris)"/><circle cx="${x}" cy="${y + 1}" r="${r * 0.48}" fill="#0B1028"/><circle cx="${x - r * 0.38}" cy="${y - r * 0.4}" r="${r * 0.34}" fill="#fff"/><circle cx="${x + r * 0.42}" cy="${y + r * 0.42}" r="${r * 0.15}" fill="#fff" opacity=".9"/>`;
P.pupils = `<g>${pupil(EYE.l + 1, EYE.y + 2, 9.6)}${pupil(EYE.r - 1, EYE.y + 2, 9.6)}</g>`;
P.pupilsSmall = `<g>${pupil(EYE.l, EYE.y, 6.4)}${pupil(EYE.r, EYE.y, 6.4)}</g>`;
P.lids = `<g><path d="M${EYE.l - 15} ${EYE.y} Q${EYE.l} ${EYE.y - 20} ${EYE.l + 15} ${EYE.y} Q${EYE.l} ${EYE.y + 7} ${EYE.l - 15} ${EYE.y} Z" fill="url(#dfur)" ${ow(2.8)}/>
<path d="M${EYE.r - 15} ${EYE.y} Q${EYE.r} ${EYE.y - 20} ${EYE.r + 15} ${EYE.y} Q${EYE.r} ${EYE.y + 7} ${EYE.r - 15} ${EYE.y} Z" fill="url(#dfur)" ${ow(2.8)}/>
<path d="M${EYE.l - 11} ${EYE.y + 2} Q${EYE.l} ${EYE.y + 8} ${EYE.l + 11} ${EYE.y + 2} M${EYE.r - 11} ${EYE.y + 2} Q${EYE.r} ${EYE.y + 8} ${EYE.r + 11} ${EYE.y + 2}" stroke="${C.ink}" stroke-width="3.2" fill="none" stroke-linecap="round"/></g>`;
P.eyesClosed = `<path d="M${EYE.l - 11} ${EYE.y + 1} Q${EYE.l} ${EYE.y + 8} ${EYE.l + 11} ${EYE.y + 1} M${EYE.r - 11} ${EYE.y + 1} Q${EYE.r} ${EYE.y + 8} ${EYE.r + 11} ${EYE.y + 1}" stroke="${C.ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
P.eyesHappy = `<path d="M${EYE.l - 11} ${EYE.y + 4} Q${EYE.l} ${EYE.y - 10} ${EYE.l + 11} ${EYE.y + 4} M${EYE.r - 11} ${EYE.y + 4} Q${EYE.r} ${EYE.y - 10} ${EYE.r + 11} ${EYE.y + 4}" stroke="${C.ink}" stroke-width="3.8" fill="none" stroke-linecap="round"/>`;

P.browsDetermined = `<path d="M62 64 L88 71 M138 64 L112 71" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
P.browsSad = `<path d="M63 70 L87 63 M137 70 L113 63" stroke="${C.ink}" stroke-width="3.6" stroke-linecap="round"/>`;
P.browsThink = `<path d="M63 67 Q75 61 87 66 M113 63 Q125 59 137 63" stroke="${C.ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;

// Mouths. The wide open grin with two small fangs is Dasu's signature.
const fangs = (y) => `<path d="M86 ${y} l3 6.5 l3 -6.2 Z M108 ${y} l3 6.2 l3 -6.5 Z" fill="#fff" stroke="${C.ink}" stroke-width="1.6" stroke-linejoin="round"/>`;
P.mouthSmile = `<g><path d="M74 103 Q100 122 126 103" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>
<path d="M87 110.2 l2.8 5.6 l3 -4.4 Z M107.2 111.4 l3 4.4 l2.8 -5.6 Z" fill="#fff" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
P.mouthOpen = `<g><path d="M78 102 Q100 106 122 102 Q120 126 100 126 Q80 126 78 102 Z" fill="${C.mouth}" ${ow(2.8)}/>
<path d="M86 119 Q100 110 114 119 Q109 126 100 126 Q91 126 86 119 Z" fill="${C.tongue}"/><path d="M100 115 L100 122" stroke="${C.tongueLo}" stroke-width="1.6" stroke-linecap="round"/>
${fangs(103.4)}</g>`;
P.mouthWow = `<g><ellipse cx="100" cy="112" rx="8" ry="10" fill="${C.mouth}" ${ow(2.8)}/><ellipse cx="100" cy="117" rx="5" ry="3.6" fill="${C.tongue}"/></g>`;
P.mouthFlat = `<g><path d="M86 108 Q100 104 114 108" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M89.6 106.2 l2.4 5 l2.4 -5 Z M105.6 106.2 l2.4 5 l2.4 -5 Z" fill="#fff" stroke="${C.ink}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
P.mouthSad = `<path d="M86 113 Q100 103 114 113" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
P.mouthSleep = `<ellipse cx="100" cy="110" rx="4.5" ry="3.6" fill="${C.mouth}" ${ow(2)}/>`;
P.mouthHmm = `<path d="M90 110 Q98 106 110 110" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;

// Props
P.book = `<g><path d="M66 134 Q83 127 100 136 Q117 127 134 134 L134 164 Q117 157 100 166 Q83 157 66 164 Z" fill="url(#dgreen)" ${o}/>
<path d="M70 136 Q84 131 98 138 L98 160 Q84 154 70 159 Z M130 136 Q116 131 102 138 L102 160 Q116 154 130 159 Z" fill="#fff"/>
<path d="M75 142 L93 145 M75 147 L93 150 M75 152 L88 154 M107 145 L125 142 M107 150 L125 147" stroke="#C9D6E8" stroke-width="1.8" stroke-linecap="round"/></g>`;
P.trophy = `<g><path d="M80 128 L120 128 L117 150 Q100 162 83 150 Z" fill="url(#dgold)" ${o}/>
<path d="M80 132 Q68 132 70 142 Q72 150 84 150 M120 132 Q132 132 130 142 Q128 150 116 150" stroke="${C.ink}" stroke-width="${S}" fill="none"/>
<rect x="94" y="156" width="12" height="10" fill="url(#dgold)" ${o}/><rect x="86" y="164" width="28" height="8" rx="3" fill="url(#dgreen)" ${o}/>
<path d="M100 134 l2.4 5 5.4 .8 -3.9 3.8 .9 5.4 -4.8 -2.6 -4.8 2.6 .9 -5.4 -3.9 -3.8 5.4 -.8 z" fill="#fff"/></g>`;
// Streak flame: an aura that burns behind Dasu's back, rising past the shoulders.
P.flame = `<g transform="translate(100 196) scale(1.2) translate(-100 -196)"><path d="M100 196 C60 196 34 176 34 146 C34 122 46 108 52 90 C58 104 62 110 68 114 C66 92 74 70 92 52 C92 70 98 80 106 86 C110 70 120 58 134 50 C130 70 138 86 148 96 C154 88 156 80 156 72 C166 92 168 112 166 132 C166 170 140 196 100 196 Z" fill="url(#dfire)" ${ow(2.8)}/>
<path d="M100 190 C76 190 58 176 58 156 C58 140 66 130 72 120 C76 130 80 134 86 136 C86 122 94 108 104 100 C104 114 110 122 118 126 C122 118 126 112 132 108 C138 122 142 138 140 152 C140 176 124 190 100 190 Z" fill="#FFD966"/></g>`;
P.thought = `<g><circle cx="148" cy="40" r="4" fill="#fff" ${ow(2)}/><circle cx="158" cy="28" r="6" fill="#fff" ${ow(2)}/>
<ellipse cx="174" cy="12" rx="14" ry="10" fill="#fff" ${ow(2)}/><path d="M170 8 q4 -5 8 0 q0 4 -4 5 l0 3" stroke="${C.brandLo}" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="174" cy="19.5" r="1.6" fill="${C.brandLo}"/></g>`;
P.zzz = `<g fill="none" stroke="${C.furDeep}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M150 40 h9 l-9 10 h9"/><path d="M162 24 h12 l-12 13 h12"/><path d="M174 4 h15 l-15 16 h15"/></g>`;
P.tear = `<path d="M140 92 Q135 101 138 105 Q142 108 145 104 Q147 99 140 92 Z" fill="${C.tear}" stroke="${C.ink}" stroke-width="1.6"/>`;
const star = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 C1.6 -3 3 -1.6 10 0 C3 1.6 1.6 3 0 10 C-1.6 3 -3 1.6 -10 0 C-3 -1.6 -1.6 -3 0 -10 Z" fill="${c}"/>`;
P.sparkles = `<g>${star(22, 36, 1.1, C.gold)}${star(180, 52, 0.9, C.brand)}${star(14, 132, 0.7, C.furHi)}${star(186, 130, 0.8, C.gold)}</g>`;

// ---------------------------------------------------------------- poses
export const POSES = {
  idle: { eyes: "open", mouth: "mouthSmile", arms: [0, 0] },
  blink: { eyes: "eyesClosed", mouth: "mouthSmile", arms: [0, 0] },
  happy: { eyes: "eyesHappy", mouth: "mouthOpen", arms: [34, -34], tilt: -4, extra: ["sparkles"] },
  cheer: { eyes: "eyesHappy", mouth: "mouthOpen", arms: [40, -122], tilt: 8, extra: ["sparkles"] },
  wave: { eyes: "open", mouth: "mouthOpen", arms: [0, -124], tilt: -3 },
  wow: { eyes: "wow", mouth: "mouthWow", arms: [92, -92], extra: ["sparkles"] },
  think: { eyes: "open", mouth: "mouthHmm", brows: "browsThink", arms: [0, -108], tilt: 5, extra: ["thought"] },
  read: { eyes: "open", mouth: "mouthSmile", arms: [-44, 44], front: "book" },
  determined: { eyes: "open", mouth: "mouthFlat", brows: "browsDetermined", arms: [56, -56] },
  sad: { eyes: "open", mouth: "mouthSad", brows: "browsSad", arms: [-10, 10], tilt: -5, extra: ["tear"] },
  sleep: { eyes: "eyesClosed", mouth: "mouthSleep", arms: [-6, 6], tilt: 7, extra: ["zzz"] },
  fire: { eyes: "eyesHappy", mouth: "mouthOpen", brows: "browsDetermined", arms: [96, -40], back: "flame" },
  trophy: { eyes: "eyesHappy", mouth: "mouthOpen", arms: [-48, 48], front: "trophy", extra: ["sparkles"] },
};
const rot = (part, d, piv) => (d ? `<g transform="rotate(${d} ${piv[0]} ${piv[1]})">${P[part]}</g>` : P[part]);
const eyesOf = (e) => (e === "open" ? `${P.eyeWhites}${P.pupils}` : e === "wow" ? `${P.eyeWhites}${P.pupilsSmall}` : P[e]);
export function composePose(k) {
  const p = POSES[k];
  const face = `${P.cheeks}${eyesOf(p.eyes)}${p.brows ? P[p.brows] : ""}${P[p.mouth]}`;
  const up = (d) => Math.abs(d) > 60 || !!p.front;
  const aL = rot("armL", p.arms[0], PIV.armL), aR = rot("armR", p.arms[1], PIV.armR);
  const back = p.back ? P[p.back] : "";
  const tilt = p.tilt ? `transform="rotate(${p.tilt} ${PIV.body[0]} ${PIV.body[1]})"` : "";
  return `${P.shadow}${back}<g ${tilt}>${P.footL}${P.footR}${up(p.arms[0]) ? "" : aL}${up(p.arms[1]) ? "" : aR}${P.body}${P.hornL}${P.hornR}${P.tuft}${P.head}${face}${p.front ? P[p.front] : ""}${up(p.arms[0]) ? aL : ""}${up(p.arms[1]) ? aR : ""}</g>${(p.extra || []).map((e) => P[e]).join("")}`;
}
export const poses = Object.fromEntries(Object.keys(POSES).map((k) => [k, wrap(composePose(k))]));

// Head only, for avatars and small badges.
const headInner = `${P.hornL}${P.hornR}${P.tuft}${P.head}${P.cheeks}${P.eyeWhites}${P.pupils}${P.mouthOpen}`;
export const headOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="18 -10 164 156" width="164" height="156">${defs}${headInner}</svg>`;

// ---------------------------------------------------------------- app icon
const spark = (x, y, s, c = "#FFE27A") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 C3 -6 6 -3 20 0 C6 3 3 6 0 20 C-3 6 -6 3 -20 0 C-6 -3 -3 -6 0 -20 Z" fill="${c}"/>`;
export function appIcon({ bg = true, round = false } = {}) {
  const t = bg ? "translate(512 560) scale(4.9)" : "translate(512 540) scale(3.0)";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${defs}
<defs><linearGradient id="bgI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7EE02A"/><stop offset="1" stop-color="#3E9A00"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${bg ? `<rect width="1024" height="1024"${round ? ' rx="230"' : ""} fill="url(#bgI)"/><rect width="1024" height="1024"${round ? ' rx="230"' : ""} fill="url(#glow)"/>` : ""}
<g transform="${t} translate(-100 -76)">${headInner}</g></svg>`;
}

// ---------------------------------------------------------------- wordmark
// Hand-built lowercase "dasu": round strokes, each letter its own path. The "s" is a
// geometric S with a diagonal spine so its counters stay open at heavy weight.
// Dasu peeks over the "a" from behind the word, paws gripping the top of the letters.
const L = { w: 30 }; // stroke weight of the letters
const ring = (cx, cy, r) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
const letters = {
  d: `${ring(80, 150, 33)} M113 60 L113 183`,
  a: `${ring(194, 150, 33)} M227 118 L227 183`,
  s: `M330 128 C322 114 300 110 288 115 C272 121 272 139 290 145 L308 151 C328 158 330 176 314 183 C298 190 274 186 264 172`,
  u: `M372 116 L372 154 Q372 184 400 184 Q428 184 428 154 M428 116 L428 183`,
};
export function wordmark({ ink = C.ink, mascot = true, accent = C.brand, dark = false, highlight = true } = {}) {
  // The "s" is drawn ~15% lighter so its counters stay open, as heavy typefaces do.
  const word = [letters.d, letters.a, letters.u].join(" ");
  const sw = L.w - 5;
  const face = `${P.hornL}${P.hornR}${P.tuft}${P.head}${P.cheeks}${P.eyeWhites}${P.pupils}${P.mouthSmile}`;
  const rim = dark ? `<filter id="drim" x="-20%" y="-20%" width="140%" height="140%"><feMorphology in="SourceAlpha" operator="dilate" radius="3"/><feComponentTransfer><feFuncA type="linear" slope=".25"/></feComponentTransfer><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>` : "";
  const peek = mascot ? `<g transform="translate(142 32) scale(.74)"${dark ? ' filter="url(#drim)"' : ""}>${face}</g>` : "";
  // Paws gripping the top of the "a" bowl and its stem.
  const paw = (x, y) => `<g${dark ? ' filter="url(#drim)"' : ""}><path d="M${x - 13} ${y + 5} Q${x - 14} ${y - 12} ${x} ${y - 13} Q${x + 14} ${y - 12} ${x + 13} ${y + 5} Z" fill="url(#dfur)" ${ow(3)}/><circle cx="${x - 6}" cy="${y - 4}" r="2.2" fill="${C.pad}"/><circle cx="${x}" cy="${y - 6}" r="2.2" fill="${C.pad}"/><circle cx="${x + 6}" cy="${y - 4}" r="2.2" fill="${C.pad}"/></g>`;
  const vb = mascot ? "20 -16 450 226" : "20 40 450 170";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${mascot ? 888 : 888}" height="${mascot ? 452 : 340}">${defs}<defs>${rim}</defs>
${peek}
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="${word}" stroke="${ink}" stroke-width="${L.w + 10}"/><path d="${letters.s}" stroke="${ink}" stroke-width="${sw + 10}"/>
<path d="${word}" stroke="${accent}" stroke-width="${L.w}"/><path d="${letters.s}" stroke="${accent}" stroke-width="${sw}"/>
${highlight ? `<g stroke="#fff" stroke-width="5" opacity=".35" transform="translate(-3 -5)"><path d="${word}"/><path d="${letters.s}"/></g>` : ""}
</g>
${mascot ? `${paw(178, 117)}${paw(226, 114)}` : ""}
</svg>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync("dasu/assets/mascot/parts", { recursive: true });
  for (const [k, v] of Object.entries(P)) writeFileSync(`dasu/assets/mascot/parts/${k}.svg`, wrap(v));
  for (const dir of ["dasu/assets/mascot", "public/mascot"]) {
    mkdirSync(dir, { recursive: true });
    for (const [k, v] of Object.entries(poses)) writeFileSync(`${dir}/${k}.svg`, v);
    writeFileSync(`${dir}/head.svg`, headOnly);
  }
  mkdirSync("dasu/assets/brand", { recursive: true });
  writeFileSync("dasu/assets/brand/icon.svg", appIcon());
  writeFileSync("dasu/assets/brand/icon-fg.svg", appIcon({ bg: false }));
  writeFileSync("dasu/assets/brand/wordmark.svg", wordmark());
  writeFileSync("dasu/assets/brand/wordmark-dark.svg", wordmark({ ink: "#0B1424", dark: true }));
  // Compact lockup for anything under 64px tall: letters only, no inner highlight.
  writeFileSync("dasu/assets/brand/wordmark-compact.svg", wordmark({ mascot: false, highlight: false }));
  writeFileSync("public/wordmark-compact.svg", wordmark({ mascot: false, highlight: false }));
  // macOS, Windows and the web do not mask icons, so they get the rounded square.
  writeFileSync("dasu/assets/brand/icon-rounded.svg", appIcon({ round: true }));
  writeFileSync("public/icon.svg", appIcon({ round: true }));
  writeFileSync("public/wordmark.svg", wordmark());
  console.log("mascot:", Object.keys(poses).length, "poses,", Object.keys(P).length, "parts");
}
