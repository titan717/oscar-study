#!/usr/bin/env node
// Dasu lesson diagrams. Every diagram is generated from code so the style stays
// consistent: thick rounded strokes, the Dasu palette, labels in Nunito.
// No <marker> or <filter> elements (flutter_svg ignores them); arrowheads are drawn.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const outDir = path.join(root, 'dasu/assets/diagrams');
fs.mkdirSync(outDir, { recursive: true });

const C = {
  ink: '#3C3C3C', mute: '#AFAFAF', line: '#E5E5E5', sky: '#1CB0F6', skyD: '#1899D6', skyL: '#DDF4FF',
  green: '#58CC02', greenD: '#58A700', greenL: '#D7FFB8', red: '#FF4B4B', redL: '#FFDFE0', gold: '#FFC800', goldL: '#FFF4CC',
  orange: '#FF8A2A', orangeL: '#FFE7D1', purple: '#CE82FF', purpleD: '#A560E8', purpleL: '#F3E5FF', teal: '#14B8A6', tealL: '#CCFBF1',
  brown: '#A86B3C', pink: '#FF86D0', white: '#FFFFFF',
};
const W = 400, H = 240;
const svg = (body, w = W, h = H) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
const r2 = (n) => Math.round(n * 10) / 10;
// Hand-drawn look: shapes are traced as slightly wobbly paths from a seeded random
// generator, so each diagram looks sketched by a teacher but renders identically every build.
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const jig = (a) => (rnd() * 2 - 1) * a;
const dash_ = (dash) => (dash ? ` stroke-dasharray="${dash}"` : '');
// Closed smooth curve through points (Catmull-Rom to cubic Bézier).
function smooth(pts, closed = true) {
  const n = pts.length, P = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += `C${r2(p1[0] + (p2[0] - p0[0]) / 6)} ${r2(p1[1] + (p2[1] - p0[1]) / 6)} ${r2(p2[0] - (p3[0] - p1[0]) / 6)} ${r2(p2[1] - (p3[1] - p1[1]) / 6)} ${r2(p2[0])} ${r2(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const wob = (len) => Math.min(1.8, 0.5 + len / 160);
function ln(x1, y1, x2, y2, c = C.ink, w = 3, dash) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 14) return `<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash_(dash)}/>`;
  const a = wob(len), nx = -(y2 - y1) / len, ny = (x2 - x1) / len, bend = jig(a);
  const mx = (x1 + x2) / 2 + nx * bend, my = (y1 + y2) / 2 + ny * bend;
  return `<path d="M${r2(x1 + jig(0.6))} ${r2(y1 + jig(0.6))}Q${r2(mx)} ${r2(my)} ${r2(x2 + jig(0.6))} ${r2(y2 + jig(0.6))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash_(dash)}/>`;
}
// Straight-edged shapes keep crisp corners: each edge is its own gentle curve.
function edges(pts, closed) {
  let d = `M${r2(pts[0][0])} ${r2(pts[0][1])}`;
  const m = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 14) { d += `L${r2(b[0])} ${r2(b[1])}`; continue; }
    const k = jig(wob(len)), nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    d += `Q${r2((a[0] + b[0]) / 2 + nx * k)} ${r2((a[1] + b[1]) / 2 + ny * k)} ${r2(b[0])} ${r2(b[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const pl = (pts, c = C.ink, w = 3, fill = 'none', dash) => `<path d="${edges(pts, false)}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash_(dash)}/>`;
const pg = (pts, fill, c = 'none', w = 0) => (pts.length <= 3 && w <= 2
  ? `<polygon points="${pts.map((p) => p.map(r2).join(',')).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`
  : `<path d="${edges(pts, true)}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`);
// Low-frequency wobble along an outline: looks hand-drawn, never spiky.
function wobbler(amp) {
  const f1 = 0.02 + rnd() * 0.02, f2 = 0.05 + rnd() * 0.03, p1 = rnd() * 6.28, p2 = rnd() * 6.28;
  return (t) => amp * (0.7 * Math.sin(t * f1 + p1) + 0.3 * Math.sin(t * f2 + p2));
}
function rc(x, y, w, h, fill, rx = 8, c = 'none', sw = 0) {
  // Full-bleed backgrounds and tiny marks stay crisp.
  if (w < 16 || h < 10 || (x <= 0 && w >= W - 1)) return `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${rx}" fill="${fill}" stroke="${c}" stroke-width="${sw}"/>`;
  const r = Math.max(1.5, Math.min(rx, w / 2, h / 2));
  const amp = Math.min(1.3, 0.35 + Math.max(w, h) / 260), wv = wobbler(amp), pts = [];
  let t = 0;
  const push = (px, py, nx, ny) => { const o = wv(t); pts.push([px + nx * o, py + ny * o]); };
  const sideN = (x1, y1, x2, y2, nx, ny) => {
    const len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / 14));
    for (let i = 0; i < n; i++) { const k = i / n; push(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k, nx, ny); t += len / n; }
  };
  const arc = (cx, cy, a0) => {
    const n = Math.max(2, Math.round(r / 3));
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * (Math.PI / 2); push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)); t += (r * Math.PI / 2) / n; }
  };
  sideN(x + r, y, x + w - r, y, 0, -1); arc(x + w - r, y + r, -Math.PI / 2);
  sideN(x + w, y + r, x + w, y + h - r, 1, 0); arc(x + w - r, y + h - r, 0);
  sideN(x + w - r, y + h, x + r, y + h, 0, 1); arc(x + r, y + h - r, Math.PI / 2);
  sideN(x, y + h - r, x, y + r, -1, 0); arc(x + r, y + r, Math.PI);
  return `<path d="${smooth(pts)}" fill="${fill}" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}
function ci(x, y, r, fill, c = 'none', w = 0) {
  if (r < 9) return `<circle cx="${r2(x)}" cy="${r2(y)}" r="${r2(r)}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
  const n = Math.max(12, Math.min(40, Math.round(r / 3))), wv = wobbler(Math.min(1.4, 0.4 + r / 60)), pts = [], L = 2 * Math.PI * r;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r + wv((i / n) * L); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  return `<path d="${smooth(pts)}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
}
const pa = (d, fill = 'none', c = C.ink, w = 3, dash) => `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash_(dash)}/>`;
const tx = (x, y, s, o = {}) => `<text x="${r2(x)}" y="${r2(y)}" font-family="Nunito" font-weight="${o.w || 800}" font-size="${o.size || 15}" fill="${o.c || C.ink}" text-anchor="${o.a || 'middle'}">${String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
function ar(x1, y1, x2, y2, c = C.ink, w = 3, head = 10) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - head * Math.cos(a), by = y2 - head * Math.sin(a);
  const p1 = [bx + head * 0.55 * Math.sin(a), by - head * 0.55 * Math.cos(a)];
  const p2 = [bx - head * 0.55 * Math.sin(a), by + head * 0.55 * Math.cos(a)];
  return ln(x1, y1, bx, by, c, w) + pg([[x2, y2], p1, p2], c, c, 2);
}
const chip = (x, y, s, fill = C.skyL, c = C.skyD, size = 14) => {
  const w = s.length * size * 0.56 + 20;
  return rc(x - w / 2, y - size - 4, w, size + 14, fill, 10) + tx(x, y + 2, s, { c, size });
};
const card = (x, y, w, h, fill = C.white, border = C.line) => rc(x, y + 4, w, h, border, 14) + rc(x, y, w, h, fill, 14, border, 2);

const D = {};

// ---------------- Physics ----------------
D['phy-moment'] = () => {
  const px = 200, py = 150;
  return svg(
    pg([[px, py + 6], [px - 26, py + 56], [px + 26, py + 56]], C.mute) +
    rc(40, py - 8, 320, 14, C.orange, 7) +
    ci(px, py, 7, C.ink) +
    ar(320, 50, 320, py - 12, C.red, 4) + tx(320, 40, 'F') +
    ln(px, py + 30, 320, py + 30, C.sky, 3, '2 7') + ln(px, py + 22, px, py + 38, C.sky) + ln(320, py + 22, 320, py + 38, C.sky) +
    tx(260, py + 50, 'd', { c: C.skyD, size: 16 }) +
    tx(300, py + 72, 'perpendicular distance', { c: C.skyD, size: 13 }) +
    pa('M 150 95 A 60 60 0 0 1 250 95', 'none', C.green, 4) + pg([[250, 95], [238, 84], [254, 82]], C.green) +
    tx(140, py + 50, 'pivot', { c: C.ink, size: 13 })
  );
};
D['phy-induction'] = () => svg(
  [160, 176, 192, 208, 224, 240].map((x) => pa(`M ${x} 68 A 9 24 0 1 1 ${x} 116 A 9 24 0 1 1 ${x} 68`, 'none', C.orange, 4)).join('') +
  rc(30, 76, 50, 28, C.sky, 6) + rc(80, 76, 50, 28, C.red, 6) + tx(55, 95, 'S', { c: '#fff', size: 14 }) + tx(105, 95, 'N', { c: '#fff', size: 14 }) +
  ar(60, 130, 120, 130, C.ink, 3) + tx(90, 150, 'move in', { size: 12, c: C.soft }) +
  ln(240, 116, 280, 116, C.ink, 3) + ln(280, 116, 280, 90, C.ink, 3) + ln(280, 90, 320, 90, C.ink, 3) + ln(160, 116, 150, 116, C.ink, 3) + ln(150, 116, 150, 190, C.ink, 3) + ln(150, 190, 320, 190, C.ink, 3) + ln(320, 90, 320, 150, C.ink, 3) + ln(320, 190, 320, 170, C.ink, 3) +
  ci(320, 160, 22, C.goldL, C.ink, 3) + ln(320, 160, 332, 146, C.red, 3) + tx(352, 166, 'G', { size: 13 }) +
  chip(200, 32, 'Changing flux induces a current', C.purpleL, C.purpleD, 13) +
  tx(200, 230, 'Lenz: the near face becomes N and repels the magnet', { size: 12, c: C.soft })
);
D['geo-drainage'] = () => {
  const b = C.sky;
  const dend = ln(70, 200, 70, 70, b, 4) + ln(70, 150, 40, 110, b, 3) + ln(70, 120, 100, 80, b, 3) + ln(70, 175, 105, 140, b, 3) + ln(40, 110, 30, 80, b, 2) + ln(100, 80, 112, 60, b, 2);
  const rad = ci(200, 130, 16, C.goldL, C.ink, 2) + [0, 60, 120, 180, 240, 300].map((a) => { const r = a * Math.PI / 180; return ar(200 + Math.cos(r) * 20, 130 + Math.sin(r) * 20, 200 + Math.cos(r) * 62, 130 + Math.sin(r) * 62, b, 3, 7); }).join('');
  const trel = ln(330, 200, 330, 60, b, 4) + [80, 110, 140, 170].map((y) => ln(290, y, 330, y, b, 3) + ln(330, y + 12, 370, y + 12, b, 3)).join('');
  return svg(dend + rad + trel +
    tx(70, 226, 'Dendritic', { size: 14 }) + tx(200, 226, 'Radial', { size: 14 }) + tx(330, 226, 'Trellis', { size: 14 }) +
    chip(200, 28, 'Drainage patterns on toposheets', C.skyL, C.skyD, 13));
};
D['bio-brain'] = () => svg(
  pa('M 70 130 Q 60 50 170 40 Q 290 30 320 100 Q 330 140 290 150 L 120 160 Q 75 160 70 130 Z', C.pinkL || '#FFE1F2', C.ink, 3) +
  pa('M 110 80 Q 140 60 170 80 M 190 70 Q 220 55 250 78 M 140 115 Q 180 100 220 118 M 250 110 Q 275 98 295 115', 'none', C.purpleD, 2) +
  pa('M 250 150 Q 300 150 305 175 Q 300 200 265 198 Q 235 196 240 170 Z', C.purpleL, C.ink, 3) +
  rc(205, 150, 26, 70, C.goldL, 10, C.ink, 3) +
  tx(190, 100, 'Cerebrum', { size: 15 }) + tx(190, 120, 'thinking, memory, senses', { size: 11 }) + tx(330, 222, 'Cerebellum: balance', { size: 12, c: C.purpleD }) + ln(290, 196, 310, 208, C.purpleD, 2) +
  tx(104, 214, 'Medulla: breathing, heartbeat', { size: 12, c: '#B8860B' }) + ln(170, 204, 203, 196, '#B8860B', 2) +
  chip(200, 26, 'Parts of the human brain', C.purpleL, C.purpleD, 13)
);
D['bio-reflex'] = () => {
  const box = (x, y, s, f, c) => rc(x, y, 84, 40, f, 10, c, 2) + tx(x + 42, y + 25, s, { size: 12, c });
  return svg(
    box(10, 40, 'Receptor', C.goldL, '#B8860B') + box(158, 40, 'Spinal cord', C.purpleL, C.purpleD) + box(306, 40, 'Effector', C.greenL, C.greenD) +
    ar(94, 60, 156, 60, C.sky, 3) + ar(242, 60, 304, 60, C.red, 3) +
    tx(125, 50, 'sensory', { size: 11, c: C.skyD }) + tx(273, 50, 'motor', { size: 11, c: C.red }) +
    tx(200, 104, 'relay neuron inside the cord joins them', { size: 12 }) +
    rc(30, 130, 340, 62, C.skyL, 14) +
    tx(200, 156, 'Touch a hot plate → hand pulls back', { size: 14, c: C.skyD }) + tx(200, 178, 'before the brain feels the pain', { size: 12, c: C.skyD }) +
    chip(200, 224, 'Reflex arc: quick, automatic, via the spinal cord', C.goldL, '#B8860B', 12)
  );
};
D['bio-waterpath'] = () => {
  const steps = [['Soil water', C.brown], ['Root hair (osmosis)', C.greenD], ['Cortex cells', C.greenD], ['Xylem vessels', C.skyD], ['Leaf mesophyll', C.greenD], ['Stomata → water vapour', C.skyD]];
  return svg(steps.map(([s, c], i) => { const y = 14 + i * 37; return rc(70, y, 210, 28, i % 2 ? C.skyL : C.greenL, 10) + tx(175, y + 19, s, { size: 13, c }) + (i < steps.length - 1 ? ar(175, y + 28, 175, y + 37, C.ink, 2, 6) : ''); }).join('') +
    ar(340, 214, 340, 20, C.sky, 3) + tx(352, 110, 'pulled', { size: 11, a: 'start' }) + tx(352, 124, 'up by', { size: 11, a: 'start' }) + tx(352, 138, 'transpi-', { size: 11, a: 'start' }) + tx(352, 152, 'ration', { size: 11, a: 'start' }));
};
D['chem-precipitates'] = () => {
  const t = [['Fe²⁺', '#7A9A4A', 'dirty, green'], ['Fe³⁺', '#A0522D', 'reddish, brown'], ['Cu²⁺', '#7EC8E3', 'pale, blue'], ['Zn²⁺', '#F2F2F2', 'white, dissolves'], ['Pb²⁺', '#F2F2F2', 'white, dissolves'], ['Ca²⁺', '#F2F2F2', 'white, stays']];
  return svg(t.map(([ion, col, lab], i) => { const x = 22 + i * 63; return rc(x + 8, 50, 34, 110, C.skyL, 16, C.ink, 2) + rc(x + 10, 118, 30, 40, col, 14) + tx(x + 25, 40, ion, { size: 14 }) + tx(x + 25, 182, lab.split(', ')[0], { size: 11 }) + (lab.includes(',') ? tx(x + 25, 196, lab.split(', ')[1], { size: 11, c: lab.includes('dissolves') ? C.greenD : lab.includes('stays') ? C.red : C.ink }) : ''); }).join('') +
    chip(200, 228, 'Add NaOH solution drop by drop, then in excess', C.goldL, '#B8860B', 12));
};
D['chem-fountain'] = () => svg(
  ci(200, 70, 48, C.white, C.ink, 3) + rc(192, 112, 16, 80, C.white, 4, C.ink, 3) +
  rc(110, 172, 180, 40, C.skyL, 10, C.ink, 3) + ln(200, 120, 200, 196, C.sky, 4) +
  pa('M 200 40 Q 185 60 178 80 M 200 40 Q 215 60 222 80 M 200 40 L 200 26', 'none', C.red, 3) +
  tx(256, 54, 'flask of HCl', { size: 12, a: 'start' }) + tx(256, 70, 'or NH₃ gas', { size: 12, a: 'start' }) + tx(300, 160, 'water +', { size: 12, a: 'start', c: C.skyD }) + tx(300, 174, 'indicator', { size: 12, a: 'start', c: C.skyD }) +
  chip(90, 40, 'red fountain', C.redL, C.red, 12) +
  tx(200, 232, 'gas dissolves fast → pressure falls → water rushes up', { size: 11 })
);
D['comp-binary'] = () => {
  const a = [3, 8, 12, 17, 23, 31, 40];
  return svg(a.map((v, i) => { const x = 25 + i * 50; const mid = i === 3; return rc(x, 70, 46, 46, mid ? C.goldL : C.skyL, 10, mid ? '#B8860B' : C.skyD, 2) + tx(x + 23, 99, v, { size: 16 }) + tx(x + 23, 134, i, { size: 11, c: C.mute }); }).join('') +
    tx(48, 160, 'low', { size: 13, c: C.greenD }) + ar(48, 150, 48, 138, C.greenD, 2, 6) +
    tx(198, 160, 'mid = (0 + 6) / 2 = 3', { size: 13, c: '#B8860B' }) +
    tx(348, 160, 'high', { size: 13, c: C.red }) + ar(348, 150, 348, 138, C.red, 2, 6) +
    chip(200, 36, 'Search 31: 17 < 31, so low = mid + 1', C.purpleL, C.purpleD, 13) +
    tx(200, 210, 'Array must be sorted · each step halves the search', { size: 12 }));
};
D['comp-string'] = () => {
  const s = 'COMPUTER';
  return svg(s.split('').map((ch, i) => { const x = 40 + i * 41; return rc(x, 40, 38, 40, C.skyL, 8, C.skyD, 2) + tx(x + 19, 67, ch, { size: 17 }) + tx(x + 19, 98, i, { size: 11, c: C.mute }); }).join('') +
    tx(30, 132, 's.length() → 8', { size: 13, a: 'start' }) + tx(210, 132, 's.charAt(3) → \'P\'', { size: 13, a: 'start' }) +
    tx(30, 160, 's.indexOf(\'U\') → 4', { size: 13, a: 'start' }) + tx(210, 160, 's.substring(3, 6) → "PUT"', { size: 13, a: 'start' }) +
    tx(30, 188, 's.toLowerCase() → "computer"', { size: 12, a: 'start' }) + tx(232, 188, 's.lastIndexOf(\'E\') → 6', { size: 12, a: 'start' }) +
    chip(200, 226, 'Index starts at 0 · substring end is excluded', C.goldL, '#B8860B', 12));
};
D['eco-supply'] = () => svg(
  ln(60, 200, 360, 200, C.ink, 3) + ln(60, 200, 60, 30, C.ink, 3) + tx(210, 228, 'Quantity supplied', { size: 13 }) + tx(36, 115, 'P', { size: 14 }) +
  ln(90, 190, 330, 50, C.green, 4) + tx(338, 48, 'S', { size: 15, c: C.greenD, a: 'start' }) +
  ln(60, 150, 160, 150, C.mute, 2, '5 5') + ln(160, 150, 160, 200, C.mute, 2, '5 5') + ln(60, 90, 262, 90, C.mute, 2, '5 5') + ln(262, 90, 262, 200, C.mute, 2, '5 5') +
  ci(160, 150, 6, C.ink) + ci(262, 90, 6, C.ink) + chip(130, 40, 'Price ↑ → supply ↑', C.greenL, C.greenD, 13)
);
D['eco-inflation'] = () => svg(
  rc(16, 40, 176, 150, C.redL, 14) + rc(208, 40, 176, 150, C.orangeL, 14) +
  tx(104, 66, 'Demand-pull', { size: 15, c: C.red }) + tx(296, 66, 'Cost-push', { size: 15, c: C.orange }) +
  ['more money supply', 'deficit spending', 'black money', 'rising population'].map((s, i) => tx(104, 96 + i * 22, s, { size: 12 })).join('') +
  ['higher wages', 'costly raw materials', 'higher taxes', 'hoarding'].map((s, i) => tx(296, 96 + i * 22, s, { size: 12 })).join('') +
  chip(200, 222, '"Too much money chasing too few goods"', C.goldL, '#B8860B', 12)
);
D['eng-letter'] = () => svg(
  rc(70, 12, 260, 218, C.white, 10, C.ink, 2) +
  [["Sender's address", 24, 'start'], ['Date', 44, 'start'], ['The Principal, School address', 70, 'start'], ['Subject: (one line, underlined)', 96, 'start'], ['Sir / Madam,', 118, 'start'], ['Body: 3 short paragraphs', 142, 'start'], ['Yours faithfully,', 190, 'start'], ['Name', 210, 'start']]
    .map(([s, y]) => rc(84, y, 232, 16, y === 142 ? C.skyL : C.goldL, 5) + tx(92, y + 12, s, { size: 11, a: 'start' })).join('') +
  rc(84, 160, 232, 16, C.skyL, 5) + tx(92, 172, 'purpose · details · request', { size: 11, a: 'start' }) +
  tx(356, 120, 'formal', { size: 13, c: C.purpleD }) + tx(356, 136, 'letter', { size: 13, c: C.purpleD })
);
D['civ-bill'] = () => {
  const st = ['First reading', 'Second reading + committee', 'Third reading: vote', 'Other House: same 3 stages', "President's assent → Act"];
  return svg(st.map((s, i) => { const y = 12 + i * 44; return rc(80, y, 240, 32, i === 4 ? C.greenL : C.purpleL, 10) + tx(200, y + 21, s, { size: 13, c: i === 4 ? C.greenD : C.purpleD }) + (i < 4 ? ar(200, y + 32, 200, y + 44, C.ink, 2, 6) : ''); }).join('') +
    tx(330, 120, 'deadlock →', { size: 11, a: 'start' }) + tx(330, 135, 'joint sitting', { size: 11, a: 'start' }));
};
D['math-trigtable'] = () => {
  const hd = ['', '0°', '30°', '45°', '60°', '90°'], rows = [['sin', '0', '1/2', '1/√2', '√3/2', '1'], ['cos', '1', '√3/2', '1/√2', '1/2', '0'], ['tan', '0', '1/√3', '1', '√3', '—']];
  const cw = 62, x0 = 14;
  return svg(hd.map((h, i) => rc(x0 + i * cw, 20, cw - 4, 34, C.purpleL, 8) + tx(x0 + i * cw + (cw - 4) / 2, 43, h, { size: 14, c: C.purpleD })).join('') +
    rows.map((r, j) => r.map((v, i) => rc(x0 + i * cw, 62 + j * 44, cw - 4, 36, i ? C.skyL : C.goldL, 8) + tx(x0 + i * cw + (cw - 4) / 2, 86 + j * 44, v, { size: 14 })).join('')).join('') +
    tx(200, 222, 'sin rises 0 → 1, cos falls 1 → 0, tan = sin / cos', { size: 12 }));
};
D['phy-transformer'] = () => svg(
  rc(110, 50, 180, 140, 'none', 6, C.mute, 14) +
  [0, 1, 2, 3].map((i) => pa(`M 104 ${80 + i * 22} Q 92 ${91 + i * 22} 104 ${102 + i * 22}`, 'none', C.orange, 4) + pa(`M 104 ${80 + i * 22} L 128 ${80 + i * 22}`, 'none', C.orange, 4)).join('') +
  [0, 1, 2, 3, 4, 5, 6].map((i) => pa(`M 272 ${66 + i * 16} L 296 ${66 + i * 16} Q 308 ${74 + i * 16} 296 ${82 + i * 16}`, 'none', C.sky, 3)).join('') +
  tx(60, 130, 'Np', { size: 15, c: C.orange }) + tx(340, 130, 'Ns', { size: 15, c: C.skyD }) +
  tx(200, 126, 'soft iron core', { size: 12, c: C.ink }) +
  chip(200, 226, 'Vs / Vp = Ns / Np · more secondary turns = step-up', C.goldL, '#B8860B', 12)
);
D['geo-seasons'] = () => {
  const m = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'], cw = 30, x0 = 22;
  const bar = (a, b, y, f, c, s) => rc(x0 + a * cw, y, (b - a) * cw, 30, f, 10) + tx(x0 + ((a + b) / 2) * cw, y + 20, s, { size: 13, c });
  return svg(m.map((x, i) => tx(x0 + i * cw + cw / 2, 30, x, { size: 13, c: C.mute })).join('') +
    bar(5, 10, 46, C.greenL, C.greenD, 'Kharif') + tx(x0 + 7.5 * cw, 92, 'June to Oct: rice, cotton, jute', { size: 11, c: C.greenD }) +
    bar(2, 6, 150, C.goldL, '#B8860B', 'Zaid: melons') +
    rc(x0 + 9.5 * cw, 100, 2.5 * cw, 30, C.skyL, 10) + rc(x0, 100, 3.5 * cw, 30, C.skyL, 10) + tx(x0 + 10.75 * cw, 120, 'Rabi', { size: 13, c: C.skyD }) + tx(x0 + 1.75 * cw, 120, 'Rabi: wheat', { size: 13, c: C.skyD }) +
    tx(200, 210, 'Rabi is sown in winter (Oct to Dec) and harvested in spring', { size: 12 }));
};
D['phy-couple'] = () => svg(
  ci(200, 120, 70, C.skyL, C.sky, 3) + ci(200, 120, 6, C.ink) + ln(130, 120, 270, 120, C.ink, 3, '3 7') +
  ar(270, 120, 270, 40, C.red, 4) + ar(130, 120, 130, 200, C.red, 4) + tx(286, 50, 'F', { a: 'start' }) + tx(112, 200, 'F', { a: 'end' }) +
  tx(200, 140, 'd', { c: C.skyD }) + chip(200, 228, 'Couple: equal, opposite, parallel forces', C.goldL, '#B8860B', 13)
);
D['phy-circular'] = () => svg(
  ci(200, 120, 80, 'none', C.mute, 3) + ci(200, 120, 6, C.ink) + ci(280, 120, 14, C.orange, C.ink, 3) +
  ar(280, 120, 280, 40, C.sky, 4) + tx(296, 60, 'velocity', { a: 'start', c: C.skyD, size: 13 }) +
  ar(266, 120, 214, 120, C.red, 4) + tx(240, 108, 'Fc', { c: C.red, size: 14 }) +
  chip(200, 228, 'Speed constant, direction changes', C.purpleL, C.purpleD, 13)
);
D['phy-work'] = () => svg(
  ln(30, 190, 370, 190, C.mute, 3) + rc(70, 130, 70, 60, C.orange, 10, C.ink, 3) + rc(250, 130, 70, 60, C.orange, 10, C.ink, 3, '4 4') +
  ar(150, 160, 230, 160, C.red, 4) + tx(190, 148, 'F') + ar(105, 212, 285, 212, C.sky, 3) + tx(195, 232, 'displacement s', { c: C.skyD, size: 13 }) +
  chip(200, 50, 'W = F × s × cos θ', C.greenL, C.greenD, 17)
);
D['phy-energy'] = () => {
  const bar = (x, pe, ke, label) => rc(x, 200 - pe, 30, pe, C.sky, 4) + rc(x + 34, 200 - ke, 30, ke, C.orange, 4) + tx(x + 32, 222, label, { size: 13 });
  return svg(
    pa('M 30 30 Q 110 30 150 110', 'none', C.mute, 4) + ci(42, 22, 11, C.green, C.ink, 3) + tx(70, 60, 'falling ball', { size: 12, a: 'start' }) +
    ln(200, 200, 380, 200, C.line, 2) + bar(190, 110, 4, 'top') + bar(290, 4, 110, 'bottom') +
    rc(30, 150, 14, 14, C.sky, 3) + tx(50, 162, 'potential', { a: 'start', size: 13 }) + rc(30, 176, 14, 14, C.orange, 3) + tx(50, 188, 'kinetic', { a: 'start', size: 13 }) +
    chip(300, 40, 'PE + KE = constant', C.goldL, '#B8860B', 14)
  );
};
D['phy-power'] = () => svg(
  card(30, 40, 150, 150) + card(220, 40, 150, 150) +
  tx(105, 80, 'Same work', { size: 14, c: C.mute }) + tx(105, 120, '1000 J', { size: 26 }) + tx(105, 160, 'in 10 s', { c: C.sky }) +
  tx(295, 80, 'Same work', { size: 14, c: C.mute }) + tx(295, 120, '1000 J', { size: 26 }) + tx(295, 160, 'in 5 s', { c: C.red }) +
  tx(105, 220, '100 W', { c: C.skyD, size: 18 }) + tx(295, 220, '200 W', { c: C.red, size: 18 })
);
D['phy-lever'] = () => {
  const row = (y, l, f, e, ld, kind) => {
    const pos = { L: l, F: f, E: e };
    return rc(40, y, 230, 8, C.orange, 4) + pg([[pos.F, y + 8], [pos.F - 10, y + 26], [pos.F + 10, y + 26]], C.ink) +
      rc(pos.L - 12, y - 22, 24, 22, C.sky, 4) + ar(pos.E, y - 36, pos.E, y - 4, C.red, 3, 8) +
      tx(286, y + 6, kind, { a: 'start', size: 15 }) + tx(286, y + 24, ld, { a: 'start', size: 10, c: C.mute, w: 700 });
  };
  return svg(
    row(40, 60, 155, 250, 'fulcrum in middle', 'Class I') + row(115, 155, 50, 250, 'load in middle', 'Class II') + row(190, 250, 50, 155, 'effort in middle', 'Class III') +
    '', 400, 230
  );
};
D['phy-pulley'] = () => svg(
  rc(130, 10, 140, 12, C.mute, 4) + ln(200, 22, 200, 50) + ci(200, 70, 22, C.skyL, C.ink, 3) + ci(200, 70, 4, C.ink) +
  ln(178, 70, 178, 160) + ln(222, 70, 222, 120) + rc(158, 160, 40, 40, C.orange, 6, C.ink, 3) + tx(178, 186, 'L', { c: C.white }) +
  ar(222, 120, 222, 180, C.red, 4) + tx(240, 170, 'E', { a: 'start' }) +
  chip(310, 90, 'MA = 1', C.greenL, C.greenD) + chip(310, 130, 'changes direction', C.skyL, C.skyD, 12)
);
D['phy-refraction'] = () => svg(
  rc(0, 120, 400, 120, C.skyL, 0) + ln(0, 120, 400, 120, C.sky, 3) + ln(200, 20, 200, 220, C.mute, 2, '5 6') +
  ar(110, 30, 200, 120, C.red, 4) + ar(200, 120, 250, 215, C.red, 4) +
  pa('M 200 75 A 45 45 0 0 0 168 88', 'none', C.ink, 2) + tx(178, 70, 'i', { size: 16 }) + pa('M 200 168 A 48 48 0 0 0 222 162', 'none', C.ink, 2) + tx(216, 188, 'r', { size: 16 }) +
  tx(330, 100, 'air (rarer)', { size: 13, c: C.mute }) + tx(330, 150, 'glass (denser)', { size: 13, c: C.skyD }) +
  chip(300, 210, 'μ = sin i / sin r', C.white, C.ink, 14)
);
D['phy-tir'] = () => svg(
  rc(0, 0, 400, 130, C.skyL, 0) + ln(0, 130, 400, 130, C.sky, 3) + ln(200, 30, 200, 230, C.mute, 2, '5 6') +
  ar(80, 40, 200, 130, C.red, 4) + ar(200, 130, 320, 40, C.red, 4) +
  tx(80, 24, 'i > critical angle', { size: 13 }) + tx(330, 160, 'glass → air', { size: 13, c: C.mute }) +
  chip(200, 200, 'Total internal reflection', C.purpleL, C.purpleD, 15)
);
D['phy-convex'] = () => {
  const lens = pa('M 200 40 Q 228 120 200 200 Q 172 120 200 40 Z', C.skyL, C.sky, 3);
  return svg(
    ln(10, 120, 390, 120, C.mute, 2) + lens + ci(120, 120, 4, C.ink) + ci(280, 120, 4, C.ink) + tx(120, 142, 'F', { size: 13 }) + tx(280, 142, 'F', { size: 13 }) +
    ar(60, 120, 60, 70, C.green, 4) + pl([[60, 70], [200, 70], [330, 148]], C.red, 3) + pl([[60, 70], [330, 148]], C.orange, 3) +
    ar(330, 120, 330, 150, C.purpleD, 4) + tx(60, 60, 'object', { size: 12 }) + tx(345, 170, 'real, inverted', { size: 12, c: C.purpleD }) +
    chip(200, 228, 'Convex lens converges light', C.skyL, C.skyD, 13)
  );
};
D['phy-concave'] = () => svg(
  ln(10, 120, 390, 120, C.mute, 2) + pa('M 186 40 L 214 40 Q 196 120 214 200 L 186 200 Q 204 120 186 40 Z', C.skyL, C.sky, 3) +
  ci(150, 120, 4, C.ink) + tx(150, 142, 'F', { size: 13 }) + ar(70, 120, 70, 70, C.green, 4) +
  pl([[70, 70], [200, 70]], C.red, 3) + ar(200, 70, 330, 20, C.red, 3) + ln(200, 70, 150, 120, C.red, 2, '4 5') +
  ar(150, 120, 150, 100, C.purpleD, 3) + tx(70, 60, 'object', { size: 12 }) + tx(118, 92, 'virtual', { size: 12, c: C.purpleD }) +
  chip(200, 228, 'Concave lens: always virtual, erect, smaller', C.skyL, C.skyD, 12)
);
D['phy-spectrum'] = () => {
  const cols = ['#E53935', '#FB8C00', '#FDD835', '#43A047', '#1E88E5', '#3949AB', '#8E24AA'];
  let rays = '';
  cols.forEach((c, i) => { rays += ln(236, 120, 380, 70 + i * 16, c, 5); });
  return svg(
    ln(20, 130, 170, 120, C.ink, 5) + pg([[200, 40], [140, 190], [260, 190]], C.skyL, C.sky, 3) + rays +
    tx(390, 66, 'R', { size: 12, a: 'end' }) + tx(390, 184, 'V', { size: 12, a: 'end' }) + tx(60, 112, 'white light', { size: 13 }) +
    chip(200, 228, 'Violet deviates most, red least', C.purpleL, C.purpleD, 13)
  );
};
D['phy-em-spectrum'] = () => {
  const names = ['γ-rays', 'X-rays', 'UV', 'Visible', 'IR', 'Micro', 'Radio'];
  const cols = [C.purpleD, C.purple, '#7C4DFF', C.green, C.red, C.orange, C.brown];
  let out = '';
  names.forEach((n, i) => { out += rc(14 + i * 54, 80, 50, 60, cols[i], 8) + tx(39 + i * 54, 165, n, { size: 12 }); });
  return svg(out + ar(30, 50, 370, 50, C.ink, 3) + tx(200, 36, 'wavelength increases →', { size: 13 }) + ar(370, 200, 30, 200, C.ink, 3) + tx(200, 226, '← frequency and energy increase', { size: 13 }));
};
D['phy-wave'] = () => {
  let d = 'M 20 120';
  for (let x = 20; x <= 380; x += 4) d += ` L ${x} ${r2(120 - 50 * Math.sin(((x - 20) / 120) * 2 * Math.PI))}`;
  return svg(
    ln(20, 120, 380, 120, C.line, 2) + pa(d, 'none', C.sky, 4) +
    ln(50, 60, 170, 60, C.red, 2, '4 4') + ar(50, 50, 170, 50, C.red, 2, 8) + tx(110, 40, 'λ (wavelength)', { c: C.red, size: 13 }) +
    ar(50, 120, 50, 74, C.green, 3, 8) + tx(60, 100, 'A', { a: 'start', c: C.greenD }) +
    chip(280, 220, 'v = f × λ', C.greenL, C.greenD, 16)
  );
};
D['phy-echo'] = () => svg(
  rc(340, 30, 40, 180, C.mute, 6) + ci(60, 120, 22, C.orange, C.ink, 3) +
  pa('M 90 100 Q 98 120 90 140', 'none', C.sky, 3) + pa('M 104 92 Q 116 120 104 148', 'none', C.sky, 3) +
  ar(130, 105, 330, 105, C.red, 3) + ar(330, 135, 130, 135, C.purpleD, 3) + tx(230, 96, 'sound goes', { size: 13 }) + tx(230, 160, 'echo returns', { size: 13 }) +
  chip(200, 215, 'd = v × t ÷ 2', C.goldL, '#B8860B', 16)
);
D['phy-resonance'] = () => svg(
  ln(40, 30, 360, 30, C.ink, 4) + ln(110, 30, 90, 150) + ci(90, 160, 14, C.orange, C.ink, 3) + ln(200, 30, 200, 150) + ci(200, 160, 14, C.sky, C.ink, 3) + ln(300, 30, 320, 150) + ci(320, 160, 14, C.orange, C.ink, 3) +
  pl([[70, 30], [70, 30]]) + tx(90, 200, 'A (driver)', { size: 13 }) + tx(320, 200, 'C: same length', { size: 13 }) + tx(200, 200, 'B', { size: 13 }) +
  chip(200, 232, 'Same natural frequency → resonance', C.purpleL, C.purpleD, 12)
);
D['phy-series'] = () => {
  const R = (x, y) => rc(x, y - 12, 60, 24, C.goldL, 6, C.ink, 3);
  return svg(
    pl([[40, 60], [40, 180], [360, 180], [360, 60], [300, 60]]) + pl([[240, 60], [190, 60]]) + pl([[130, 60], [40, 60]]) + R(130, 60) + R(240, 60) +
    tx(160, 66, 'R₁', { size: 14 }) + tx(270, 66, 'R₂', { size: 14 }) +
    ln(185, 168, 185, 192, C.ink, 4) + ln(200, 172, 200, 188, C.ink, 7) + tx(192, 214, 'cell', { size: 12, c: C.mute }) +
    chip(200, 130, 'R = R₁ + R₂  (same I)', C.greenL, C.greenD, 15)
  );
};
D['phy-parallel'] = () => {
  const R = (x, y) => rc(x, y - 12, 60, 24, C.goldL, 6, C.ink, 3);
  return svg(
    pl([[40, 40], [40, 200], [360, 200], [360, 40]]) + pl([[40, 40], [100, 40], [100, 60], [170, 60]]) + pl([[100, 40], [100, 20], [170, 20]]) +
    pl([[230, 60], [300, 60], [300, 40], [360, 40]]) + pl([[230, 20], [300, 20], [300, 40]]) + R(170, 60) + R(170, 20) +
    tx(200, 26, 'R₁', { size: 13 }) + tx(200, 66, 'R₂', { size: 13 }) +
    ln(185, 188, 185, 212, C.ink, 4) + ln(200, 192, 200, 208, C.ink, 7) +
    chip(200, 140, '1/R = 1/R₁ + 1/R₂  (same V)', C.skyL, C.skyD, 14)
  );
};
D['phy-ohm'] = () => svg(
  ln(60, 200, 360, 200, C.ink, 3) + ln(60, 200, 60, 30, C.ink, 3) + ln(60, 200, 320, 50, C.sky, 5) +
  tx(210, 228, 'current I', { size: 13 }) + tx(36, 120, 'V', { size: 15 }) + ci(190, 125, 6, C.orange) +
  chip(280, 160, 'V = I R', C.greenL, C.greenD, 18) + tx(130, 80, 'slope = R', { size: 13, c: C.skyD })
);
D['phy-house'] = () => svg(
  rc(20, 40, 80, 160, C.goldL, 10, C.ink, 3) + tx(60, 30, 'mains', { size: 13 }) +
  ln(100, 80, 380, 80, C.red, 4) + ln(100, 130, 380, 130, C.ink, 4) + ln(100, 180, 380, 180, C.green, 4) +
  tx(120, 72, 'Live (brown) 220 V', { a: 'start', size: 13, c: C.red }) + tx(120, 122, 'Neutral (light blue) 0 V', { a: 'start', size: 13 }) + tx(120, 172, 'Earth (green/yellow)', { a: 'start', size: 13, c: C.greenD }) +
  rc(300, 66, 34, 28, C.white, 6, C.ink, 3) + tx(317, 86, 'fuse', { size: 10 }) +
  chip(250, 225, 'Switch and fuse always in the live wire', C.redL, C.red, 12)
);
D['phy-solenoid'] = () => {
  let coils = '';
  for (let i = 0; i < 8; i++) coils += pa(`M ${110 + i * 24} 80 Q ${122 + i * 24} 120 ${110 + i * 24} 160`, 'none', C.orange, 4);
  return svg(
    rc(100, 95, 210, 50, C.mute, 10) + coils + tx(80, 128, 'S', { size: 22, c: C.sky }) + tx(330, 128, 'N', { size: 22, c: C.red }) +
    ar(130, 50, 290, 50, C.purpleD, 3) + tx(210, 40, 'field inside: S → N', { size: 13, c: C.purpleD }) +
    chip(200, 210, 'Clockwise end = South pole', C.skyL, C.skyD, 14)
  );
};
D['phy-motor'] = () => svg(
  rc(30, 50, 60, 140, C.red, 10) + tx(60, 128, 'N', { c: C.white, size: 22 }) + rc(310, 50, 60, 140, C.sky, 10) + tx(340, 128, 'S', { c: C.white, size: 22 }) +
  rc(140, 80, 120, 80, 'none', 6, C.orange, 5) + ar(130, 120, 130, 60, C.green, 3) + ar(270, 120, 270, 180, C.green, 3) +
  rc(170, 188, 60, 22, C.goldL, 6, C.ink, 2) + tx(200, 204, 'split ring', { size: 11 }) +
  chip(200, 30, 'Fleming’s left hand rule', C.greenL, C.greenD, 14)
);
D['phy-calorimetry'] = () => svg(
  card(30, 40, 150, 150) + card(220, 40, 150, 150) +
  tx(105, 80, 'hot body', { c: C.red }) + tx(105, 118, 'loses heat', { size: 14 }) + tx(105, 150, 'm c Δθ', { size: 18 }) +
  tx(295, 80, 'cold body', { c: C.sky }) + tx(295, 118, 'gains heat', { size: 14 }) + tx(295, 150, 'm c Δθ', { size: 18 }) +
  ar(185, 115, 215, 115, C.orange, 4) + chip(200, 225, 'Heat lost = Heat gained', C.goldL, '#B8860B', 15)
);
D['phy-heating'] = () => svg(
  ln(50, 210, 370, 210, C.ink, 3) + ln(50, 210, 50, 30, C.ink, 3) + pl([[50, 190], [120, 140], [190, 140], [260, 70], [350, 70]], C.red, 5) +
  tx(155, 130, 'melting (latent heat)', { size: 12 }) + tx(305, 60, 'boiling', { size: 12 }) + tx(210, 232, 'heat supplied →', { size: 13 }) + tx(30, 120, 'θ', { size: 16 }) +
  chip(130, 60, 'Flat part: temperature constant', C.purpleL, C.purpleD, 12)
);
D['phy-radioactive'] = () => svg(
  ci(70, 120, 34, C.goldL, C.ink, 3) + tx(70, 126, 'nucleus', { size: 12 }) +
  ar(104, 100, 250, 40, C.red, 3) + ar(104, 120, 250, 120, C.sky, 3) + ar(104, 140, 250, 200, C.purpleD, 3) +
  tx(260, 44, 'α  (He nucleus, +2)', { a: 'start', size: 13, c: C.red }) + tx(260, 124, 'β  (electron, −1)', { a: 'start', size: 13, c: C.skyD }) + tx(260, 204, 'γ  (EM wave, 0)', { a: 'start', size: 13, c: C.purpleD }) +
  tx(200, 230, 'penetrating power: γ > β > α', { size: 12 })
);

// ---------------- Mathematics ----------------
D['math-gst'] = () => {
  const box = (x, l, c) => card(x, 70, 96, 70, c) + tx(x + 48, 112, l, { size: 14 });
  return svg(
    box(10, 'Maker', C.orangeL) + box(152, 'Dealer', C.skyL) + box(294, 'Buyer', C.greenL) +
    ar(108, 104, 148, 104, C.ink, 3) + ar(250, 104, 290, 104, C.ink, 3) +
    tx(200, 40, 'GST is charged at every step', { size: 15 }) +
    chip(200, 200, 'Tax paid = Output GST − Input GST', C.goldL, '#B8860B', 14)
  );
};
D['math-rd'] = () => {
  let bars = '';
  for (let i = 0; i < 12; i++) bars += rc(30 + i * 28, 190 - (i + 1) * 12, 20, (i + 1) * 12, i === 11 ? C.green : C.sky, 4);
  return svg(bars + ln(20, 192, 380, 192, C.ink, 3) + tx(200, 222, 'months →', { size: 13 }) + chip(130, 40, 'I = P × n(n+1)/(2×12) × r/100', C.greenL, C.greenD, 13));
};
D['math-shares'] = () => svg(
  card(30, 40, 160, 150, C.goldL) + tx(110, 76, 'Face value', { size: 14, c: C.mute }) + tx(110, 110, '₹100', { size: 26 }) + tx(110, 150, 'dividend on this', { size: 12 }) +
  card(210, 40, 160, 150, C.skyL) + tx(290, 76, 'Market value', { size: 14, c: C.mute }) + tx(290, 110, '₹125', { size: 26 }) + tx(290, 150, 'you pay this', { size: 12 }) +
  chip(200, 226, 'Return % = dividend ÷ MV × 100', C.greenL, C.greenD, 13)
);
D['math-numberline'] = () => {
  let t = ln(20, 120, 380, 120, C.ink, 3);
  for (let i = -4; i <= 4; i++) { const x = 200 + i * 40; t += ln(x, 112, x, 128, C.ink, 3) + tx(x, 150, i, { size: 14 }); }
  t += ci(120, 120, 9, C.white, C.green, 4) + ci(280, 120, 9, C.green, C.green, 4) + ln(129, 120, 280, 120, C.green, 7);
  return svg(t + chip(200, 70, '−2 < x ≤ 2,  x ∈ R', C.greenL, C.greenD, 15) + tx(200, 200, 'open dot: not included, filled dot: included', { size: 12, c: C.mute }));
};
D['math-parabola'] = () => {
  let d = '';
  for (let x = -1.2; x <= 4.2; x += 0.1) { const y = (x - 1) * (x - 3); d += `${d ? 'L' : 'M'} ${r2(120 + x * 50)} ${r2(150 - y * 40)} `; }
  return svg(
    ln(40, 150, 380, 150, C.ink, 2) + ln(120, 20, 120, 230, C.ink, 2) + pa(d, 'none', C.purpleD, 4) +
    ci(170, 150, 7, C.red) + ci(270, 150, 7, C.red) + tx(170, 174, 'x = 1', { size: 13 }) + tx(270, 174, 'x = 3', { size: 13 }) +
    chip(290, 40, 'roots: where y = 0', C.redL, C.red, 13) + tx(220, 220, 'x² − 4x + 3 = 0', { size: 15 })
  );
};
D['math-discriminant'] = () => {
  const mini = (x, k, lab, col) => {
    let d = '';
    for (let t = -1.6; t <= 1.6; t += 0.1) d += `${d ? 'L' : 'M'} ${r2(x + t * 36)} ${r2(130 - (k - t * t) * 30)} `;
    return ln(x - 60, 130, x + 60, 130, C.ink, 2) + pa(d, 'none', col, 4) + tx(x, 190, lab, { size: 13 });
  };
  return svg(mini(70, 1, 'D > 0: two', C.green) + mini(200, 0, 'D = 0: equal', C.gold) + mini(330, -0.8, 'D < 0: none', C.red) + chip(200, 225, 'D = b² − 4ac', C.purpleL, C.purpleD, 16));
};
D['math-ap'] = () => {
  let s = '';
  [3, 7, 11, 15, 19].forEach((v, i) => { s += card(20 + i * 74, 80, 60, 60, C.skyL) + tx(50 + i * 74, 118, v, { size: 22 }); if (i < 4) s += tx(87 + i * 74, 70, '+4', { size: 13, c: C.greenD }); });
  return svg(s + chip(200, 200, 'aₙ = a + (n − 1)d', C.greenL, C.greenD, 16) + tx(200, 40, 'Arithmetic progression: add the same d', { size: 14 }));
};
D['math-gp'] = () => {
  let s = '';
  [2, 6, 18, 54, 162].forEach((v, i) => { s += card(20 + i * 74, 80, 60, 60, C.purpleL) + tx(50 + i * 74, 118, v, { size: 20 }); if (i < 4) s += tx(87 + i * 74, 70, '×3', { size: 13, c: C.purpleD }); });
  return svg(s + chip(200, 200, 'aₙ = a × rⁿ⁻¹', C.purpleL, C.purpleD, 16) + tx(200, 40, 'Geometric progression: multiply by the same r', { size: 14 }));
};
D['math-matrix'] = () => {
  const br = (x, w) => pa(`M ${x + 10} 50 L ${x} 50 L ${x} 150 L ${x + 10} 150`, 'none', C.ink, 3) + pa(`M ${x + w - 10} 50 L ${x + w} 50 L ${x + w} 150 L ${x + w - 10} 150`, 'none', C.ink, 3);
  return svg(
    br(20, 100) + tx(50, 90, '1', { size: 20 }) + tx(90, 90, '2', { size: 20 }) + tx(50, 135, '3', { size: 20 }) + tx(90, 135, '4', { size: 20 }) +
    tx(140, 110, '×', { size: 22 }) + br(160, 60) + tx(190, 90, '5', { size: 20 }) + tx(190, 135, '6', { size: 20 }) + tx(240, 110, '=', { size: 22 }) +
    br(260, 70) + tx(295, 90, '17', { size: 20, c: C.greenD }) + tx(295, 135, '39', { size: 20, c: C.greenD }) +
    rc(36, 70, 72, 28, 'none', 8, C.orange, 3) + tx(200, 200, 'row × column: 1×5 + 2×6 = 17', { size: 14, c: C.orange })
  );
};
D['math-remainder'] = () => svg(
  card(30, 50, 340, 120, C.goldL) + tx(200, 90, 'f(x) ÷ (x − a)', { size: 20 }) + tx(200, 130, 'remainder = f(a)', { size: 20, c: C.greenD }) +
  chip(200, 210, 'f(a) = 0  ⇒  (x − a) is a factor', C.greenL, C.greenD, 14)
);
D['math-reflection'] = () => svg(
  ln(200, 10, 200, 230, C.ink, 2) + ln(20, 120, 380, 120, C.ink, 2) + tx(390, 112, 'x', { a: 'end', size: 14 }) + tx(212, 22, 'y', { a: 'start', size: 14 }) +
  ci(290, 60, 8, C.sky) + tx(300, 50, 'P(3, 2)', { a: 'start', size: 13 }) + ci(290, 180, 8, C.orange) + tx(300, 196, 'in x-axis (3, −2)', { a: 'start', size: 12 }) +
  ci(110, 60, 8, C.green) + tx(100, 50, '(−3, 2) in y-axis', { a: 'end', size: 12 }) + ci(110, 180, 8, C.purpleD) + tx(100, 196, '(−3, −2) in origin', { a: 'end', size: 12 }) +
  ln(290, 68, 290, 172, C.mute, 2, '4 5') + ln(282, 60, 118, 60, C.mute, 2, '4 5')
);
D['math-section'] = () => svg(
  ln(40, 190, 360, 50, C.ink, 3) + ci(40, 190, 8, C.sky) + ci(360, 50, 8, C.sky) + ci(232, 106, 9, C.orange) +
  tx(40, 216, 'A(x₁, y₁)', { size: 13 }) + tx(350, 36, 'B(x₂, y₂)', { size: 13 }) + tx(250, 96, 'P', { size: 16, a: 'start' }) +
  tx(130, 140, 'm', { size: 16, c: C.red }) + tx(300, 70, 'n', { size: 16, c: C.red }) +
  chip(200, 230, 'P = ((mx₂ + nx₁)/(m+n), (my₂ + ny₁)/(m+n))', C.goldL, '#B8860B', 12)
);
D['math-line'] = () => svg(
  ln(40, 200, 380, 200, C.ink, 2) + ln(80, 20, 80, 230, C.ink, 2) + ln(40, 180, 340, 30, C.sky, 5) + ci(80, 160, 7, C.red) +
  tx(92, 170, 'c (y-intercept)', { a: 'start', size: 13, c: C.red }) + pl([[180, 130], [260, 130], [260, 90]], C.green, 3) + tx(222, 148, 'run', { size: 12 }) + tx(286, 114, 'rise', { size: 12 }) +
  chip(280, 210, 'y = mx + c,  m = tan θ', C.greenL, C.greenD, 14)
);
D['math-similar'] = () => svg(
  pg([[40, 190], [150, 190], [60, 90]], C.skyL, C.sky, 3) + pg([[200, 200], [370, 200], [231, 45]], C.orangeL, C.orange, 3) +
  tx(95, 210, '4', { size: 14 }) + tx(285, 222, '6', { size: 14 }) + chip(200, 36, '△ABC ~ △PQR', C.purpleL, C.purpleD, 15) +
  tx(90, 60, 'area ratio = (4/6)²', { size: 13 })
);
D['math-circle'] = () => svg(
  ci(170, 120, 90, 'none', C.ink, 3) + ci(170, 120, 5, C.ink) + pl([[96, 172], [170, 30], [244, 172]], C.sky, 3) + pl([[96, 172], [170, 120], [244, 172]], C.orange, 3) +
  tx(170, 22, 'x', { size: 14, c: C.skyD }) + tx(170, 150, '2x', { size: 14, c: C.orange }) +
  chip(320, 120, 'centre angle', C.orangeL, C.orange, 12) + chip(320, 150, '= 2 × circle angle', C.orangeL, C.orange, 12)
);
D['math-tangent'] = () => svg(
  ci(150, 120, 70, 'none', C.ink, 3) + ci(150, 120, 5, C.ink) + ln(150, 120, 150, 50, C.sky, 3) + ln(40, 50, 330, 50, C.red, 4) +
  rc(150, 50, 14, 14, 'none', 0, C.ink, 2) + tx(330, 40, 'tangent', { size: 13, c: C.red, a: 'end' }) + tx(140, 96, 'r', { size: 14, a: 'end' }) +
  chip(280, 160, 'radius meets tangent at 90°', C.skyL, C.skyD, 14)
);
D['math-cylinder'] = () => svg(
  pa('M 60 60 L 60 180', 'none') + pa('M 160 60 L 160 180', 'none') + `<ellipse cx="110" cy="60" rx="50" ry="16" fill="${C.skyL}" stroke="${C.ink}" stroke-width="3"/>` + pa('M 60 180 A 50 16 0 0 0 160 180', 'none') +
  pa('M 230 180 L 280 50 L 330 180', C.orangeL) + `<ellipse cx="280" cy="180" rx="50" ry="14" fill="${C.orangeL}" stroke="${C.ink}" stroke-width="3"/>` +
  tx(110, 220, 'V = πr²h', { size: 14 }) + tx(280, 220, 'V = ⅓πr²h', { size: 14 }) + tx(110, 30, 'cylinder', { size: 13, c: C.mute }) + tx(280, 30, 'cone', { size: 13, c: C.mute })
);
D['math-sphere'] = () => svg(
  ci(120, 120, 70, C.purpleL, C.ink, 3) + `<ellipse cx="120" cy="120" rx="70" ry="18" fill="none" stroke="${C.ink}" stroke-width="2" stroke-dasharray="5 6"/>` + ln(120, 120, 190, 120, C.red, 3) + tx(155, 112, 'r', { size: 14, c: C.red }) +
  tx(300, 90, 'V = 4/3 πr³', { size: 16 }) + tx(300, 130, 'S = 4πr²', { size: 16 }) + tx(300, 170, 'hemisphere: 3πr²', { size: 13, c: C.mute })
);
D['math-trig'] = () => svg(
  pg([[60, 190], [320, 190], [320, 50]], C.goldL, C.ink, 3) + rc(304, 174, 16, 16, 'none', 0, C.ink, 2) + pa('M 110 190 A 50 50 0 0 0 104 166', 'none', C.ink, 2) + tx(124, 180, 'θ', { size: 16 }) +
  tx(190, 212, 'adjacent', { size: 13 }) + tx(340, 124, 'opposite', { size: 13, a: 'start' }) + tx(170, 108, 'hypotenuse', { size: 13 }) +
  chip(200, 30, 'sin = O/H   cos = A/H   tan = O/A', C.white, C.ink, 13)
);
D['math-heights'] = () => svg(
  ln(20, 200, 380, 200, C.greenD, 4) + rc(300, 60, 40, 140, C.mute, 4) + ci(80, 190, 10, C.orange) + ln(80, 190, 320, 60, C.red, 3, '6 6') +
  pa('M 140 190 A 60 60 0 0 0 132 162', 'none', C.ink, 2) + tx(150, 176, '60°', { size: 13, a: 'start' }) +
  tx(200, 225, 'distance d', { size: 13 }) + tx(352, 130, 'h', { size: 16, a: 'start' }) + chip(150, 50, 'h = d × tan(angle)', C.greenL, C.greenD, 14)
);
D['math-ogive'] = () => {
  const pts = [[60, 200], [110, 190], [160, 160], [210, 110], [260, 70], [310, 50], [360, 44]];
  return svg(
    ln(50, 205, 380, 205, C.ink, 2) + ln(50, 205, 50, 20, C.ink, 2) + pl(pts, C.sky, 4) + pts.map(([x, y]) => ci(x, y, 5, C.skyD)).join('') +
    ln(50, 125, 196, 125, C.red, 2, '5 5') + ln(196, 125, 196, 205, C.red, 2, '5 5') + tx(196, 226, 'median', { size: 13, c: C.red }) + tx(40, 129, 'N/2', { size: 12, a: 'end' }) +
    chip(300, 140, 'ogive: cumulative frequency', C.skyL, C.skyD, 12)
  );
};
D['math-histogram'] = () => {
  const h = [40, 90, 150, 110, 60];
  let s = '';
  h.forEach((v, i) => { s += rc(60 + i * 56, 200 - v, 56, v, i === 2 ? C.orange : C.sky, 0, C.white, 2); });
  return svg(s + ln(50, 200, 370, 200, C.ink, 2) + ln(172, 50, 228, 50, C.ink, 2) + ln(172, 50, 228, 90, C.red, 2) + ln(228, 50, 172, 90, C.red, 2) + ci(200, 70, 5, C.red) + ln(200, 70, 200, 200, C.red, 2, '4 4') + tx(200, 222, 'mode', { size: 13, c: C.red }) + chip(320, 40, 'modal class', C.orangeL, C.orange, 12));
};
D['math-probability'] = () => {
  let s = '';
  for (let i = 0; i < 6; i++) { const x = 40 + i * 56; s += card(x, 70, 44, 44, i % 2 ? C.white : C.greenL) + tx(x + 22, 99, i + 1, { size: 20 }); }
  return svg(s + tx(200, 40, 'Rolling a die: P(even) = 3/6 = 1/2', { size: 15 }) + chip(200, 190, 'P(E) = favourable ÷ total', C.greenL, C.greenD, 15) + tx(200, 228, '0 ≤ P(E) ≤ 1', { size: 13, c: C.mute }));
};
D['math-ratio'] = () => svg(
  card(40, 60, 140, 110, C.skyL) + tx(110, 110, 'a : b', { size: 24 }) + tx(110, 146, '= c : d', { size: 18 }) +
  card(220, 60, 140, 110, C.goldL) + tx(290, 104, 'ad = bc', { size: 22, c: C.greenD }) + tx(290, 140, 'cross multiply', { size: 12 }) +
  chip(200, 215, 'componendo-dividendo: (a+b)/(a−b) = (c+d)/(c−d)', C.purpleL, C.purpleD, 11)
);
D['math-locus'] = () => svg(
  ln(80, 200, 320, 200, C.ink, 3) + ln(80, 200, 200, 40, C.ink, 3) + pa('M 140 200 A 60 60 0 0 0 116 152', 'none', C.ink, 2) + ln(80, 200, 340, 105, C.red, 3, '6 6') +
  tx(330, 96, 'bisector', { size: 13, c: C.red, a: 'end' }) + chip(220, 230, 'Equidistant from two lines → angle bisector', C.redL, C.red, 12)
);
D['math-construct'] = () => svg(
  ci(200, 120, 60, 'none', C.ink, 3) + ci(200, 120, 4, C.ink) + ci(350, 120, 6, C.red) + tx(360, 146, 'P', { size: 14 }) + ln(200, 120, 350, 120, C.mute, 2, '4 5') +
  ln(350, 120, 230, 66, C.sky, 3) + ln(350, 120, 230, 174, C.sky, 3) + ci(275, 120, 4, C.orange) + tx(275, 140, 'mid', { size: 12, c: C.orange }) +
  chip(200, 225, 'Tangents from P: use circle on OP as diameter', C.skyL, C.skyD, 12)
);

// ---------------- Chemistry ----------------
D['chem-periodic'] = () => {
  let s = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) s += rc(40 + c * 40, 50 + r * 34, 34, 28, c < 2 ? C.orangeL : c > 5 ? C.skyL : C.goldL, 5);
  return svg(s + ar(40, 40, 360, 40, C.red, 3) + tx(200, 28, 'across a period: size ↓, IE ↑, EN ↑', { size: 12, c: C.red }) + ar(26, 50, 26, 180, C.purpleD, 3) + tx(200, 214, 'down a group: size ↑, IE ↓, metallic ↑', { size: 12, c: C.purpleD }));
};
D['chem-ionic'] = () => svg(
  ci(100, 110, 44, C.skyL, C.sky, 3) + tx(100, 117, 'Na', { size: 20 }) + ci(290, 110, 56, C.greenL, C.green, 3) + tx(290, 117, 'Cl', { size: 20 }) +
  ci(146, 80, 8, C.gold, C.ink, 2) + pa('M 160 70 Q 200 40 240 70', 'none', C.orange, 3) + pg([[240, 70], [228, 62], [232, 76]], C.orange) +
  tx(200, 38, 'e⁻ transferred', { size: 13, c: C.orange }) + chip(200, 205, 'Na⁺ Cl⁻ : electrovalent bond', C.goldL, '#B8860B', 14)
);
D['chem-covalent'] = () => svg(
  ci(150, 110, 50, C.skyL, C.sky, 3) + ci(250, 110, 50, C.skyL, C.sky, 3) + tx(130, 118, 'H', { size: 20 }) + tx(270, 118, 'H', { size: 20 }) +
  ci(200, 100, 8, C.gold, C.ink, 2) + ci(200, 122, 8, C.orange, C.ink, 2) + chip(200, 205, 'Shared pair: covalent bond (H₂)', C.purpleL, C.purpleD, 14)
);
D['chem-coordinate'] = () => svg(
  ci(150, 110, 52, C.skyL, C.sky, 3) + tx(150, 118, 'NH₃', { size: 18 }) + ci(280, 110, 36, C.orangeL, C.orange, 3) + tx(280, 118, 'H⁺', { size: 18 }) +
  ar(196, 110, 240, 110, C.red, 4) + tx(218, 92, 'lone pair', { size: 12, c: C.red }) + chip(200, 205, 'NH₃ + H⁺ → NH₄⁺  (dative bond)', C.goldL, '#B8860B', 13)
);
D['chem-ph'] = () => {
  const cols = ['#E53935', '#F4511E', '#FB8C00', '#FFB300', '#FDD835', '#C0CA33', '#7CB342', '#43A047', '#00897B', '#039BE5', '#1E88E5', '#3949AB', '#5E35B1', '#7B1FA2', '#6A1B9A'];
  let s = '';
  cols.forEach((c, i) => { s += rc(20 + i * 24, 90, 24, 50, c, 0) + tx(32 + i * 24, 160, i, { size: 11 }); });
  return svg(s + tx(80, 70, 'acid', { size: 15, c: '#E53935' }) + tx(200, 70, 'neutral 7', { size: 15, c: '#43A047' }) + tx(320, 70, 'base', { size: 15, c: '#5E35B1' }) + chip(200, 210, 'pH < 7 acidic, pH > 7 alkaline', C.white, C.ink, 13));
};
D['chem-electrolysis'] = () => svg(
  rc(80, 70, 240, 140, C.skyL, 10, C.ink, 3) + rc(130, 40, 16, 140, C.mute, 4) + rc(254, 40, 16, 140, C.mute, 4) +
  tx(138, 30, '− cathode', { size: 13, c: C.sky }) + tx(262, 30, 'anode +', { size: 13, c: C.red }) +
  ci(190, 140, 11, C.orange) + tx(190, 145, '+', { size: 14, c: C.white }) + ar(178, 140, 152, 140, C.orange, 3, 8) +
  ci(220, 170, 11, C.purpleD) + tx(220, 175, '−', { size: 14, c: C.white }) + ar(232, 170, 250, 170, C.purpleD, 3, 8) +
  chip(200, 232, 'cations to cathode (reduction), anions to anode (oxidation)', C.white, C.ink, 11)
);
D['chem-blast'] = () => svg(
  pg([[150, 20], [250, 20], [300, 200], [100, 200]], C.orangeL, C.ink, 3) + rc(100, 200, 200, 20, C.red, 4) +
  tx(200, 60, 'ore + coke + limestone', { size: 12 }) + tx(200, 120, 'CO reduces Fe₂O₃', { size: 13 }) + tx(200, 214, 'molten iron', { size: 12, c: C.white }) +
  ar(330, 180, 300, 180, C.sky, 3) + tx(340, 184, 'hot air', { a: 'start', size: 12 })
);
D['chem-hall'] = () => svg(
  rc(60, 60, 280, 140, C.mute, 10, C.ink, 3) + rc(76, 76, 248, 108, C.goldL, 6) + rc(160, 30, 20, 100, C.ink, 3) + rc(220, 30, 20, 100, C.ink, 3) +
  tx(200, 160, 'Al₂O₃ in molten cryolite', { size: 13 }) + tx(200, 22, 'graphite anodes (+)', { size: 12 }) + rc(76, 176, 248, 8, C.mute, 2) + tx(200, 222, 'carbon lining: cathode (−), Al collects here', { size: 12 })
);
D['chem-ammonia'] = () => svg(
  card(20, 70, 110, 90, C.skyL) + tx(75, 110, 'N₂ + 3H₂', { size: 16 }) + tx(75, 140, '1 : 3', { size: 12, c: C.mute }) +
  ar(136, 115, 254, 115, C.ink, 4) + tx(195, 96, 'Fe catalyst', { size: 12 }) + tx(195, 140, '450–500 °C, 200 atm', { size: 11 }) +
  card(260, 70, 120, 90, C.greenL) + tx(320, 120, '2NH₃', { size: 20 }) + chip(200, 210, 'Haber process (reversible, exothermic)', C.goldL, '#B8860B', 13)
);
D['chem-contact'] = () => svg(
  tx(70, 80, 'S → SO₂', { size: 14 }) + ar(120, 75, 160, 75) + tx(220, 80, 'SO₂ → SO₃', { size: 14 }) + ar(270, 75, 300, 75) + tx(345, 80, 'H₂S₂O₇', { size: 14 }) +
  tx(220, 104, 'V₂O₅, 450 °C', { size: 11, c: C.orange }) + ar(345, 100, 345, 140) + tx(345, 164, 'H₂SO₄', { size: 16, c: C.greenD }) +
  chip(170, 210, 'Contact process: SO₃ is absorbed in conc. H₂SO₄', C.goldL, '#B8860B', 12)
);
D['chem-organic'] = () => svg(
  tx(100, 60, 'Alkane CₙH₂ₙ₊₂', { size: 14 }) + tx(100, 120, 'Alkene CₙH₂ₙ', { size: 14 }) + tx(100, 180, 'Alkyne CₙH₂ₙ₋₂', { size: 14 }) +
  tx(270, 60, 'C — C  single', { size: 14, c: C.sky }) + tx(270, 120, 'C = C  double', { size: 14, c: C.orange }) + tx(270, 180, 'C ≡ C  triple', { size: 14, c: C.red }) +
  chip(200, 226, 'Homologous series differ by −CH₂−', C.purpleL, C.purpleD, 13)
);
D['chem-mole'] = () => svg(
  card(30, 50, 340, 70, C.goldL) + tx(200, 92, '1 mole = 6.022 × 10²³ particles', { size: 16 }) +
  card(30, 140, 160, 70, C.skyL) + tx(110, 182, 'molar mass (g)', { size: 14 }) + card(210, 140, 160, 70, C.greenL) + tx(290, 175, '22.4 L gas', { size: 15 }) + tx(290, 197, 'at STP', { size: 11 })
);

// ---------------- Biology ----------------
D['bio-mitosis'] = () => {
  const cell = (x, inner, l) => ci(x, 100, 34, C.greenL, C.green, 3) + inner + tx(x, 160, l, { size: 12 });
  return svg(
    cell(50, pl([[38, 90], [62, 110]], C.purpleD, 4) + pl([[40, 112], [60, 88]], C.red, 4), 'prophase') +
    cell(140, ln(140, 72, 140, 128, C.mute, 2, '3 4') + pl([[134, 86], [146, 86]], C.purpleD, 4) + pl([[134, 114], [146, 114]], C.red, 4), 'metaphase') +
    cell(230, pl([[212, 100], [204, 90]], C.purpleD, 4) + pl([[248, 100], [256, 110]], C.red, 4), 'anaphase') +
    ci(310, 100, 22, C.greenL, C.green, 3) + ci(360, 100, 22, C.greenL, C.green, 3) + tx(335, 160, 'telophase', { size: 12 }) +
    chip(200, 210, 'Mitosis: 2 identical daughter cells', C.greenL, C.greenD, 13)
  );
};
D['bio-cross'] = () => {
  const cell = (x, y, s, c) => rc(x, y, 70, 44, c, 6, C.white, 2) + tx(x + 35, y + 29, s, { size: 18 });
  return svg(
    tx(225, 30, 'T', { size: 18 }) + tx(295, 30, 't', { size: 18 }) + tx(170, 77, 'T', { size: 18 }) + tx(170, 121, 't', { size: 18 }) +
    cell(190, 50, 'TT', C.greenL) + cell(260, 50, 'Tt', C.greenL) + cell(190, 96, 'Tt', C.greenL) + cell(260, 96, 'tt', C.goldL) +
    tx(80, 70, 'Tt × Tt', { size: 20 }) + chip(200, 190, 'Phenotype 3 tall : 1 dwarf', C.greenL, C.greenD, 14) + tx(200, 226, 'Genotype 1 TT : 2 Tt : 1 tt', { size: 13 })
  );
};
D['bio-osmosis'] = () => svg(
  rc(40, 60, 320, 140, C.skyL, 10, C.ink, 3) + ln(200, 60, 200, 200, C.purpleD, 4, '8 6') +
  [70, 110, 150].map((x) => ci(x, 100, 6, C.sky)).join('') + [80, 130].map((x) => ci(x, 160, 6, C.sky)).join('') +
  ci(250, 100, 10, C.orange) + ci(310, 150, 10, C.orange) + ci(270, 170, 6, C.sky) + ar(150, 130, 250, 130, C.sky, 3) +
  tx(120, 50, 'dilute', { size: 13 }) + tx(280, 50, 'concentrated', { size: 13 }) + chip(200, 226, 'Water moves across a semi-permeable membrane', C.white, C.ink, 12)
);
D['bio-stomata'] = () => svg(
  pa('M 200 40 Q 120 120 200 200 Q 160 120 200 40 Z', C.green, C.greenD, 3) + pa('M 200 40 Q 280 120 200 200 Q 240 120 200 40 Z', C.green, C.greenD, 3) +
  tx(110, 120, 'guard cell', { size: 13, a: 'end' }) + tx(212, 124, 'pore', { size: 13, a: 'start' }) + chip(200, 226, 'Turgid guard cells → stoma opens', C.greenL, C.greenD, 13)
);
D['bio-photosynthesis'] = () => svg(
  ci(60, 50, 26, C.gold) + ar(90, 66, 160, 100, C.gold, 3) + pa('M 160 150 Q 240 40 340 120 Q 250 200 160 150 Z', C.green, C.greenD, 3) + ln(160, 150, 330, 122, C.greenD, 2) +
  tx(80, 150, 'CO₂ + H₂O', { size: 14 }) + ar(118, 150, 156, 150, C.ink, 3) + tx(330, 190, 'C₆H₁₂O₆ + O₂', { size: 14 }) +
  chip(130, 220, 'needs light + chlorophyll', C.goldL, '#B8860B', 12)
);
D['bio-heart'] = () => svg(
  rc(110, 40, 90, 80, C.skyL, 12, C.ink, 3) + rc(200, 40, 90, 80, C.redL, 12, C.ink, 3) + rc(110, 120, 90, 90, C.sky, 12, C.ink, 3) + rc(200, 120, 90, 90, C.red, 12, C.ink, 3) +
  tx(155, 84, 'RA', { size: 16 }) + tx(245, 84, 'LA', { size: 16 }) + tx(155, 170, 'RV', { size: 16, c: C.white }) + tx(245, 170, 'LV', { size: 16, c: C.white }) +
  tx(60, 100, 'deoxy', { size: 12, c: C.skyD }) + tx(340, 100, 'oxy', { size: 12, c: C.red }) + tx(200, 230, 'left ventricle: thickest wall', { size: 12 })
);
D['bio-nephron'] = () => svg(
  ci(70, 70, 30, C.redL, C.red, 3) + tx(70, 76, 'BC', { size: 12 }) + pa('M 100 70 Q 150 40 160 90 Q 170 140 200 150 L 200 210 L 240 210 L 240 140 Q 260 100 300 110 L 340 110 L 340 220', 'none', C.purpleD, 6) +
  tx(150, 30, 'PCT', { size: 12 }) + tx(220, 230, 'loop of Henle', { size: 12 }) + tx(310, 96, 'DCT', { size: 12 }) + tx(360, 200, 'collecting duct', { size: 11, a: 'end' }) +
  chip(120, 130, 'ultrafiltration', C.redL, C.red, 11)
);
D['bio-neuron'] = () => svg(
  ci(70, 120, 30, C.purpleL, C.purpleD, 3) + ci(70, 120, 10, C.purpleD) + [[40, 90], [36, 140], [70, 84], [96, 92]].map(([x, y]) => ln(70, 120, x - 10, y - 10, C.purpleD, 3)).join('') +
  rc(100, 112, 230, 16, C.goldL, 8, C.ink, 2) + ln(330, 120, 370, 100, C.purpleD, 3) + ln(330, 120, 370, 140, C.purpleD, 3) + ar(120, 160, 320, 160, C.red, 3) +
  tx(70, 180, 'cell body', { size: 12 }) + tx(215, 106, 'axon (myelin)', { size: 12 }) + tx(220, 190, 'impulse direction', { size: 12, c: C.red })
);
D['bio-eye'] = () => svg(
  ci(200, 120, 90, C.white, C.ink, 3) + pa('M 110 120 Q 116 90 130 80', 'none', C.sky, 6) + `<ellipse cx="140" cy="120" rx="14" ry="34" fill="${C.skyL}" stroke="${C.sky}" stroke-width="3"/>` + pa('M 280 60 Q 300 120 280 180', 'none', C.red, 5) + ci(290, 120, 6, C.gold) +
  tx(140, 176, 'lens', { size: 12 }) + tx(330, 70, 'retina', { size: 12 }) + tx(330, 130, 'yellow spot', { size: 11, a: 'start' }) + tx(96, 66, 'cornea', { size: 12 })
);
D['bio-ear'] = () => svg(
  pa('M 40 60 Q 10 120 50 180', 'none', C.orange, 6) + rc(50, 110, 80, 20, C.goldL, 4) + ln(130, 90, 130, 150, C.ink, 4) + ci(150, 120, 6, C.mute) + ci(166, 112, 6, C.mute) + ci(182, 120, 6, C.mute) +
  pa('M 220 120 m -30 0 a 30 30 0 1 0 60 0 a 20 20 0 1 0 -40 0 a 10 10 0 1 0 20 0', 'none', C.purpleD, 4) + pa('M 240 70 a 20 20 0 0 1 40 0', 'none', C.sky, 4) +
  tx(130, 175, 'ear drum', { size: 12 }) + tx(170, 90, 'ossicles', { size: 12 }) + tx(230, 190, 'cochlea: hearing', { size: 12 }) + tx(300, 60, 'canals: balance', { size: 12, a: 'start' })
);
D['bio-endocrine'] = () => svg(
  card(20, 30, 170, 54, C.purpleL) + tx(105, 63, 'Pituitary: GH, TSH', { size: 13 }) + card(210, 30, 170, 54, C.skyL) + tx(295, 63, 'Thyroid: thyroxine', { size: 13 }) +
  card(20, 100, 170, 54, C.orangeL) + tx(105, 133, 'Adrenal: adrenaline', { size: 13 }) + card(210, 100, 170, 54, C.greenL) + tx(295, 133, 'Pancreas: insulin', { size: 13 }) +
  chip(200, 200, 'Ductless glands pour hormones into blood', C.goldL, '#B8860B', 13)
);
D['bio-tropism'] = () => svg(
  ci(330, 50, 24, C.gold) + rc(80, 180, 120, 40, C.brown, 6) + pa('M 140 180 Q 140 120 190 80', 'none', C.green, 6) + pa('M 190 80 q 20 -10 30 0 q -10 14 -30 0', C.green, C.greenD, 2) +
  pa('M 140 220 Q 140 230 130 238', 'none', C.brown, 4) + tx(260, 120, 'shoot bends to light', { size: 13 }) + tx(260, 140, '(+ phototropism)', { size: 12, c: C.greenD })
);
D['bio-reproduction'] = () => svg(
  card(30, 50, 150, 130, C.skyL) + tx(105, 90, 'Testis', { size: 16 }) + tx(105, 120, 'sperm +', { size: 13 }) + tx(105, 140, 'testosterone', { size: 13 }) +
  card(220, 50, 150, 130, C.redL) + tx(295, 90, 'Ovary', { size: 16 }) + tx(295, 120, 'ovum +', { size: 13 }) + tx(295, 140, 'oestrogen', { size: 13 }) +
  chip(200, 220, 'Fertilisation takes place in the oviduct', C.purpleL, C.purpleD, 13)
);
D['bio-population'] = () => svg(
  ln(50, 200, 370, 200, C.ink, 2) + ln(50, 200, 50, 20, C.ink, 2) + pa('M 50 196 C 150 196 180 60 360 40', 'none', C.orange, 5) + tx(210, 226, 'time', { size: 13 }) + tx(36, 110, 'N', { size: 15 }) +
  chip(140, 60, 'birth rate > death rate', C.orangeL, C.orange, 12)
);
D['bio-cellcycle'] = () => svg(
  ci(200, 120, 80, 'none', C.line, 26) + pa('M 200 40 A 80 80 0 1 1 131 160', 'none', C.sky, 26) + pa('M 131 160 A 80 80 0 0 1 200 40', 'none', C.orange, 26) +
  tx(300, 120, 'Interphase', { size: 14, a: 'start', c: C.skyD }) + tx(100, 100, 'M phase', { size: 14, a: 'end', c: C.orange }) + tx(200, 126, 'cell cycle', { size: 13 }) + tx(300, 140, 'G1 → S → G2', { size: 12, a: 'start' })
);

// ---------------- Geography / History / Civics / Economics ----------------
D['geo-contours'] = () => svg(
  [80, 64, 48, 32, 16].map((r, i) => `<ellipse cx="200" cy="120" rx="${r * 2.2}" ry="${r * 1.3}" fill="none" stroke="${C.brown}" stroke-width="2.5"/>` + rc(188, 120 - r * 1.3 - 8, 24, 14, C.white, 4) + tx(200, 120 - r * 1.3 + 4, 100 * (i + 1), { size: 10, c: C.brown })).join('') +
  ci(200, 132, 4, C.ink) + tx(200, 150, '512', { size: 11 }) + chip(200, 225, 'Close contours = steep slope', C.orangeL, C.orange, 13)
);
D['geo-grid'] = () => {
  let s = '';
  for (let i = 0; i <= 4; i++) { s += ln(60 + i * 70, 20, 60 + i * 70, 200, C.sky, 2) + ln(60, 20 + i * 45, 340, 20 + i * 45, C.sky, 2); s += tx(60 + i * 70, 218, 20 + i, { size: 12 }); s += tx(48, 24 + (4 - i) * 45, 60 + i, { size: 12, a: 'end' }); }
  return svg(s + rc(130, 110, 70, 45, C.goldL, 0, C.orange, 3) + tx(165, 138, '2161', { size: 14 }) + tx(230, 236, 'eastings first, then northings', { size: 12 }), 400, 240);
};
D['geo-monsoon'] = () => svg(
  pa('M 150 30 L 230 40 L 260 90 L 240 150 L 200 220 L 170 160 L 140 110 Z', C.greenL, C.greenD, 3) + ar(60, 200, 160, 150, C.sky, 4) + ar(330, 210, 250, 150, C.sky, 4) +
  tx(70, 226, 'Arabian Sea branch', { size: 12 }) + tx(320, 232, 'Bay of Bengal branch', { size: 12 }) + chip(300, 50, 'SW monsoon: June–Sept', C.skyL, C.skyD, 12)
);
D['geo-soil'] = () => svg(
  rc(60, 30, 280, 40, '#8D6E63', 0) + rc(60, 70, 280, 50, '#A1887F', 0) + rc(60, 120, 280, 50, '#BCAAA4', 0) + rc(60, 170, 280, 40, '#D7CCC8', 0) +
  tx(200, 56, 'top soil (humus)', { size: 13, c: C.white }) + tx(200, 100, 'sub soil', { size: 13, c: C.white }) + tx(200, 150, 'weathered rock', { size: 13 }) + tx(200, 196, 'bed rock', { size: 13 })
);
D['geo-rainwater'] = () => svg(
  pg([[80, 90], [180, 30], [280, 90]], C.orange, C.ink, 3) + rc(100, 90, 160, 100, C.goldL, 0, C.ink, 3) + ln(280, 90, 320, 90, C.ink, 4) + ln(320, 90, 320, 150, C.ink, 4) + rc(300, 150, 70, 60, C.skyL, 8, C.sky, 3) +
  [40, 70, 110, 150, 210].map((x) => ln(x, 10, x - 6, 26, C.sky, 3)).join('') + tx(335, 228, 'storage', { size: 12 }) + tx(180, 226, 'rooftop rainwater harvesting', { size: 13 })
);
D['hist-timeline'] = () => {
  const ev = [['1857', 'Revolt'], ['1885', 'INC'], ['1905', 'Bengal split'], ['1920', 'Non-coop'], ['1930', 'Dandi'], ['1942', 'Quit India'], ['1947', 'Freedom']];
  let s = ln(20, 120, 380, 120, C.ink, 4);
  ev.forEach(([y, e], i) => { const x = 36 + i * 54; s += ci(x, 120, 9, i === 6 ? C.green : C.orange, C.white, 3) + tx(x, i % 2 ? 160 : 96, y, { size: 13 }) + tx(x, i % 2 ? 178 : 78, e, { size: 10, c: C.mute }); });
  return svg(s);
};
D['hist-ww'] = () => svg(
  card(20, 40, 170, 150, C.skyL) + tx(105, 74, 'WW I', { size: 20 }) + tx(105, 104, '1914–1918', { size: 14 }) + tx(105, 134, 'Treaty of Versailles', { size: 12 }) + tx(105, 154, 'League of Nations', { size: 12 }) +
  card(210, 40, 170, 150, C.redL) + tx(295, 74, 'WW II', { size: 20 }) + tx(295, 104, '1939–1945', { size: 14 }) + tx(295, 134, 'Hiroshima, Nagasaki', { size: 12 }) + tx(295, 154, 'United Nations 1945', { size: 12 })
);
D['hist-un'] = () => svg(
  ci(200, 60, 36, C.skyL, C.sky, 3) + tx(200, 66, 'UN', { size: 18, c: C.skyD }) +
  ['General Assembly', 'Security Council', 'ICJ', 'Secretariat', 'ECOSOC'].map((n, i) => { const x = 40 + i * 80; return ln(200, 96, x, 150, C.line, 2) + card(x - 38, 150, 76, 50, C.white) + tx(x, 180, n.split(' ')[0], { size: 11 }) + (n.split(' ')[1] ? tx(x, 194, n.split(' ')[1], { size: 10 }) : ''); }).join('')
);
D['civ-parliament'] = () => svg(
  card(20, 40, 170, 140, C.greenL) + tx(105, 76, 'Lok Sabha', { size: 18 }) + tx(105, 106, 'max 552', { size: 14 }) + tx(105, 130, '5-year term', { size: 13 }) + tx(105, 154, 'Speaker presides', { size: 12 }) +
  card(210, 40, 170, 140, C.redL) + tx(295, 76, 'Rajya Sabha', { size: 18 }) + tx(295, 106, 'max 250', { size: 14 }) + tx(295, 130, 'permanent', { size: 13 }) + tx(295, 154, '1/3 retire every 2 yrs', { size: 12 }) +
  chip(200, 220, 'President + LS + RS = Parliament', C.goldL, '#B8860B', 13)
);
D['civ-courts'] = () => svg(
  pg([[200, 20], [300, 80], [100, 80]], C.purple) + tx(200, 66, 'Supreme Court', { size: 13, c: C.white }) +
  rc(80, 96, 240, 46, C.sky, 8) + tx(200, 125, 'High Courts', { size: 14, c: C.white }) + rc(50, 156, 300, 46, C.green, 8) + tx(200, 185, 'Subordinate courts', { size: 14, c: C.white }) +
  tx(200, 228, 'Single integrated judiciary', { size: 12 })
);
D['eco-demand'] = () => svg(
  ln(60, 200, 370, 200, C.ink, 2) + ln(60, 200, 60, 20, C.ink, 2) + ln(80, 40, 340, 190, C.sky, 5) + ln(80, 190, 340, 40, C.orange, 5) + ci(210, 115, 7, C.red) +
  tx(340, 30, 'Supply', { size: 13, c: C.orange }) + tx(340, 214, 'Demand', { size: 13, c: C.skyD }) + tx(36, 110, 'P', { size: 15 }) + tx(220, 232, 'quantity', { size: 13 }) + tx(222, 106, 'equilibrium', { size: 12, a: 'start' })
);
D['eng-voice'] = () => svg(
  card(20, 40, 360, 60, C.skyL) + tx(200, 78, 'Riya wrote a letter.', { size: 18 }) + ar(200, 108, 200, 140, C.ink, 3) + card(20, 146, 360, 60, C.greenL) + tx(200, 184, 'A letter was written by Riya.', { size: 17 }) +
  tx(36, 30, 'active', { size: 12, a: 'start', c: C.skyD }) + tx(36, 228, 'passive', { size: 12, a: 'start', c: C.greenD })
);
D['comp-loop'] = () => svg(
  card(140, 10, 120, 40, C.skyL) + tx(200, 36, 'i = 1', { size: 14 }) + pg([[200, 66], [270, 106], [200, 146], [130, 106]], C.goldL, C.ink, 3) + tx(200, 111, 'i ≤ 5 ?', { size: 14 }) +
  card(140, 170, 120, 40, C.greenL) + tx(200, 196, 'print; i++', { size: 13 }) + ar(200, 50, 200, 64) + ar(200, 146, 200, 168) +
  pl([[140, 190], [60, 190], [60, 106], [128, 106]]) + pg([[130, 106], [120, 100], [120, 112]], C.ink) + ar(270, 106, 360, 106) + tx(320, 96, 'false', { size: 12 }) + tx(212, 160, 'true', { size: 12, a: 'start' })
);
D['comp-class'] = () => svg(
  card(110, 20, 180, 80, C.purpleL) + tx(200, 50, 'class Student', { size: 16 }) + tx(200, 74, 'name, marks, show()', { size: 12 }) +
  ['riya', 'arjun', 'zoya'].map((n, i) => ln(200, 104, 70 + i * 130, 150, C.mute, 2, '4 5') + card(20 + i * 130, 150, 100, 56, C.white) + tx(70 + i * 130, 184, n, { size: 14 })).join('') +
  tx(200, 232, 'objects are instances of a class', { size: 12 })
);
D['comp-array'] = () => {
  let s = '';
  [5, 9, 2, 7, 4, 8].forEach((v, i) => { s += card(30 + i * 58, 80, 50, 50, C.skyL) + tx(55 + i * 58, 112, v, { size: 20 }) + tx(55 + i * 58, 158, i, { size: 12, c: C.mute }); });
  return svg(s + tx(200, 50, 'int[] a = {5, 9, 2, 7, 4, 8};', { size: 14 }) + chip(200, 210, 'index starts at 0, a.length = 6', C.goldL, '#B8860B', 13));
};
D['lit-caesar'] = () => svg(
  card(20, 30, 110, 170, C.purpleL) + tx(75, 70, 'Act III', { size: 16 }) + tx(75, 100, 'assassination', { size: 12 }) + tx(75, 120, 'funeral', { size: 12 }) + tx(75, 140, 'speeches', { size: 12 }) +
  card(145, 30, 110, 170, C.skyL) + tx(200, 70, 'Act IV', { size: 16 }) + tx(200, 100, 'triumvirate', { size: 12 }) + tx(200, 120, 'Brutus vs', { size: 12 }) + tx(200, 140, 'Cassius quarrel', { size: 12 }) +
  card(270, 30, 110, 170, C.redL) + tx(325, 70, 'Act V', { size: 16 }) + tx(325, 100, 'Philippi', { size: 12 }) + tx(325, 120, 'Cassius and', { size: 12 }) + tx(325, 140, 'Brutus die', { size: 12 })
);

// ---- Water resources: irrigation methods
D['geo-wells'] = () => svg(
  rc(0, 70, 400, 170, C.orangeL, 0) + rc(0, 170, 400, 70, C.skyL, 0) + tx(380, 200, 'ground water', { size: 11, a: 'end', c: C.skyD }) + ln(0, 170, 400, 170, C.sky, 2, '6 5') + tx(380, 164, 'water table', { size: 11, a: 'end', c: C.skyD }) +
  ln(0, 70, 400, 70, C.greenD, 4) +
  rc(70, 70, 40, 120, C.white, 4, C.ink, 3) + rc(74, 172, 32, 16, C.sky, 2) + ln(60, 40, 120, 40, C.brown, 4) + ln(65, 40, 65, 70, C.brown, 4) + ln(115, 40, 115, 70, C.brown, 4) + ln(90, 40, 90, 130, C.ink, 2) + rc(82, 130, 16, 14, C.brown, 3) +
  tx(90, 26, 'open well', { size: 14 }) + tx(90, 228, 'shallow, cheap', { size: 11, c: C.mute }) +
  rc(268, 70, 10, 160, C.mute, 3, C.ink, 2) + rc(250, 46, 46, 24, C.red, 6) + tx(273, 63, 'pump', { size: 11, c: C.white }) + ar(296, 58, 350, 58, C.sky, 4) +
  tx(273, 26, 'tube well', { size: 14 }) + tx(300, 228, 'deep, needs power', { size: 11, c: C.mute, a: 'start' })
);
D['geo-tank'] = () => svg(
  pa('M10 120 Q60 60 120 110 L280 110 Q340 60 390 120', C.greenL, C.greenD, 3) +
  pa('M120 110 Q200 190 280 110 Z', C.sky, C.skyD, 3) + tx(200, 140, 'tank', { size: 16, c: C.white }) +
  rc(270, 96, 40, 18, C.brown, 4) + tx(290, 90, 'bund', { size: 12 }) +
  ar(310, 110, 380, 170, C.sky, 4) + rc(330, 172, 60, 36, C.goldL, 6, C.ink, 2) + tx(360, 195, 'fields', { size: 12 }) +
  [60, 110, 160].map((x) => ln(x, 10, x - 6, 30, C.sky, 3)).join('') + tx(110, 50, 'rain fills the hollow', { size: 12 }) +
  tx(200, 226, 'hard rock below: little seeps in', { size: 12, c: C.mute })
);
D['geo-canal'] = () => svg(
  pa('M20 40 Q120 70 200 50 T380 60', 'none', C.sky, 16) + tx(40, 26, 'perennial river', { size: 12, a: 'start', c: C.skyD }) +
  rc(130, 30, 16, 46, C.ink, 3) + tx(96, 96, 'barrage', { size: 12 }) +
  pa('M140 70 Q150 140 200 160 T330 200', 'none', C.skyD, 9) + tx(250, 150, 'main canal', { size: 12, c: C.skyD }) +
  pa('M200 160 L170 220', 'none', C.sky, 5) + pa('M270 186 L290 230', 'none', C.sky, 5) + tx(120, 228, 'distributaries', { size: 11 }) +
  [[40, 140], [300, 110], [340, 160]].map(([x, y]) => rc(x, y, 50, 30, C.goldL, 6, C.ink, 2)).join('') + tx(65, 130, 'fields', { size: 11 })
);
D['geo-drip'] = () => svg(
  rc(0, 170, 400, 70, C.orangeL, 0) + ln(0, 170, 400, 170, C.brown, 3) +
  rc(16, 70, 50, 80, C.skyL, 8, C.sky, 3) + tx(41, 62, 'tank', { size: 12 }) + rc(76, 140, 34, 22, C.mute, 6) + tx(93, 134, 'filter', { size: 11 }) +
  ln(41, 150, 41, 152, C.ink, 5) + pl([[41, 150], [41, 151], [76, 151]], C.ink, 5) + ln(110, 162, 390, 162, C.ink, 5) + tx(120, 154, 'lateral pipe', { size: 11, a: 'start' }) +
  [190, 270, 350].map((x) => ln(x, 170, x, 100, C.greenD, 5) + ci(x, 82, 24, C.green) + ci(x - 14, 162, 5, C.purple) + ci(x - 14, 176, 3, C.sky) +
    pa(`M${x - 34} 172 Q${x - 10} 236 ${x + 14} 172`, C.skyL, C.sky, 2)).join('') +
  tx(200, 30, 'emitters drip water at each plant', { size: 13 }) + tx(270, 230, 'wet root zone only', { size: 11, c: C.skyD })
);
D['geo-sprinkler'] = () => svg(
  rc(0, 190, 400, 50, C.greenL, 0) + ln(0, 190, 400, 190, C.greenD, 3) + ln(20, 200, 380, 200, C.ink, 5) + tx(200, 228, 'pipe carrying water under pressure', { size: 12 }) +
  [110, 290].map((x) => ln(x, 200, x, 110, C.ink, 4) + rc(x - 16, 100, 32, 14, C.red, 5) +
    [-70, -45, -20, 20, 45, 70].map((a) => { const r = Math.PI * (a - 90) / 180; return pa(`M${x} 100 Q${x + Math.cos(r) * 50} ${100 + Math.sin(r) * 50} ${x + Math.cos(r) * 80} ${150}`, 'none', C.sky, 2, '3 6'); }).join('')).join('') +
  [60, 160, 240, 340].map((x) => ln(x, 190, x, 172, C.greenD, 3) + ci(x, 168, 8, C.green)).join('') + tx(200, 30, 'spray falls like rain', { size: 14 })
);

let n = 0;
for (const [id, fn] of Object.entries(D)) { seed = [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 2147483646, 7) + 1; fs.writeFileSync(path.join(outDir, `${id}.svg`), fn()); n++; }
console.log('diagrams:', n);
