// Shared "print and clay" kit for Dasu lesson films.
// A film's build.mjs owns its palette, scenes and beats; this module only
// supplies the narration clock, the hand-drawn parts and the page shell.
import { execSync } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';

// ---- narration clock --------------------------------------------------------
// order: take ids; gapAfter: extra air after a take; scenes: [id, firstTake, lead]
export function clock({ order, gapAfter = {}, LEAD = 1.4, TAIL = 4.6, scenes, takes = '../audio/takes' }) {
  const take = (id) => existsSync(`${takes}/${id}.wav`) ? `${takes}/${id}.wav` : `${takes}/${id}.flac`;
  const dur = (id) => +execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${take(id)}`).toString();
  const at = {}; let t = LEAD;
  for (const id of order) { at[id] = +t.toFixed(3); t += dur(id) + (gapAfter[id] ?? 0.45); }
  const last = order[order.length - 1];
  const END_CARD = +(at[last] + dur(last) + 0.5).toFixed(3);
  const TOTAL = +(at[last] + dur(last) + TAIL).toFixed(2);
  const T = (id, rel = 0) => +(at[id] + rel).toFixed(3);
  const sceneDefs = scenes.map(([id, first, lead = 0.25], i) => {
    const a = i === 0 ? 0 : T(first) - lead;
    const nx = scenes[i + 1];
    const b = nx ? T(nx[1]) - (nx[2] ?? 0.25) : END_CARD;
    return [id, +a.toFixed(3), +b.toFixed(3)];
  });
  sceneDefs.push(['end', END_CARD, TOTAL]);
  const S = Object.fromEntries(sceneDefs.map(([id, a, b]) => [id, { a, b }]));
  writeFileSync('../audio/timeline.json', JSON.stringify({ at, durations: Object.fromEntries(order.map(i => [i, dur(i)])), END_CARD, TOTAL, S }, null, 1));
  return { at, T, S, sceneDefs, END_CARD, TOTAL, dur };
}

// ---- hand-drawn parts -------------------------------------------------------
// C needs: paper paper2 cream ink, and three inks a/a2, b/b2, c/c2 (dark, light).
export function kit(C) {
  const grad = (id, top, bot) => `<linearGradient id="${id}" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`;
  const defs = `
<defs>
  ${grad('gA', C.a2, C.a)}${grad('gB', C.b2, C.b)}${grad('gC', C.c2, C.c)}
  <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9B866"/><stop offset=".55" stop-color="#D89A45"/><stop offset="1" stop-color="#B97A33"/></linearGradient>
  <linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D6DA"/><stop offset=".5" stop-color="#9DB0B7"/><stop offset="1" stop-color="#71878F"/></linearGradient>
  <radialGradient id="gStone" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#B9B0A6"/><stop offset=".7" stop-color="#857B72"/><stop offset="1" stop-color="#5E5650"/></radialGradient>
  <radialGradient id="gSoft" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <marker id="hd" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${C.a}"/></marker>
</defs>`;
  // chunky clay arrow pointing right, tail at 0,0
  const arrow = (L, fill = 'url(#gB)', w = 44) => {
    const h = w * 1.9, s = L - h * 0.9;
    return `<g class="clay"><path d="M0 ${-w / 2} L${s} ${-w / 2} L${s} ${-h / 2} L${L} 0 L${s} ${h / 2} L${s} ${w / 2} L0 ${w / 2} Q-8 0 0 ${-w / 2}Z" fill="${fill}"/>
  <path d="M6 ${-w / 2 + 6} L${s} ${-w / 2 + 6}" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/></g>`;
  };
  const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gSoft)"/>`;
  const label = (x, y, txt, cls = '', size = 40, color = C.ink, anchor = 'middle') =>
    `<text class="lbl ${cls}" x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${txt}</text>`;
  const serif = (x, y, txt, cls = '', size = 96, color = C.ink, anchor = 'middle', extra = '') =>
    `<text class="srf ${cls}" x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${extra}>${txt}</text>`;
  // circular turning arrow from a0 to a1 degrees (screen angles, +y down)
  const turnArc = (cx, cy, r, a0, a1, color, w = 18, cls = '') => {
    const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    const large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 > a0 ? 1 : 0;
    const dir = sweep ? 1 : -1, ta = (a1 + dir * 90) * Math.PI / 180, na = a1 * Math.PI / 180;
    const hx = x1 + Math.cos(ta) * 34, hy = y1 + Math.sin(ta) * 34;
    const bx1 = x1 + Math.cos(na) * 26, by1 = y1 + Math.sin(na) * 26, bx2 = x1 - Math.cos(na) * 26, by2 = y1 - Math.sin(na) * 26;
    return `<g class="${cls}"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} ${sweep} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>
  <path d="M${bx1.toFixed(1)} ${by1.toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)} L${bx2.toFixed(1)} ${by2.toFixed(1)}Z" fill="${color}" stroke="${color}" stroke-width="6" stroke-linejoin="round"/></g>`;
  };
  const fulcrum = (cx, cy, h = 150, fill = 'url(#gA)') => `${shadow(cx, cy + h + 14, 150, 22)}
  <path d="M${cx} ${cy} L${cx + 92} ${cy + h} Q${cx} ${cy + h + 18} ${cx - 92} ${cy + h} Z" fill="${fill}" stroke="${C.a}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M${cx - 18} ${cy + 44} L${cx - 56} ${cy + h - 16}" stroke="#fff" stroke-opacity=".22" stroke-width="10" stroke-linecap="round"/>`;
  const kid = (x, y, s, body, cls = '') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})">
  <path d="M-46 0 Q-50 -110 0 -116 Q50 -110 46 0 Z" fill="${body}"/>
  <circle cx="0" cy="-160" r="50" fill="#F2C9A0"/>
  <path d="M-52 -168 Q-40 -222 6 -214 Q52 -206 50 -160 Q30 -190 -6 -186 Q-36 -184 -52 -168Z" fill="${C.ink}"/>
  <circle cx="-16" cy="-156" r="6" fill="${C.ink}"/><circle cx="18" cy="-156" r="6" fill="${C.ink}"/>
  <path d="M-12 -136 Q2 -126 16 -136" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  // a rubber-stamp tag, centred at 0,0
  const stamp = (txt, w, color, size = 84) => `<rect x="${-w / 2}" y="-78" width="${w}" height="150" rx="24" fill="none" stroke="${color}" stroke-width="14"/>${serif(0, 28, txt, '', size, color)}`;
  // a filled pill chip, centred at 0,0
  const chip = (txt, w, fill, color = '#fff', size = 40) => `<rect x="${-w / 2}" y="-48" width="${w}" height="96" rx="48" fill="${fill}"/>${label(0, 14, txt, '', size, color)}`;
  const svg = (inner, bg = C.paper) => `<svg viewBox="0 0 1920 1080" width="1920" height="1080">${defs}<rect width="1920" height="1080" fill="${bg}"/>${inner}</svg>`;
  return { defs, arrow, shadow, label, serif, turnArc, fulcrum, kid, stamp, chip, svg };
}

// GSAP reads an SVG transform attribute as absolute x/y, so from({y:60}) on a
// translated group would start at y=60 on screen. Make every from() offset relative.
const relFrom = (src) => src.replace(/tl\.from\(([^{]*)\{([^}]*)\}/g, (m, head, body) =>
  `tl.from(${head}{${body.replace(/\b(x|y):(-?\d+(?:\.\d+)?)/g, (q, k, v) => `${k}:'${+v < 0 ? '-=' : '+='}${Math.abs(+v)}'`)}}`);

// ---- page shell -------------------------------------------------------------
// ORIG: element id -> 'x y' svg origin, injected into every to/fromTo on that id.
export function page({ title, C, sceneDefs, scenes, lines, TOTAL, S, ORIG = {}, camLeft = [] }) {
  const L = [];
  for (const [id, a, b] of sceneDefs) {
    const len = +(b - a).toFixed(3), dx = camLeft.includes(id) ? -30 : 18;
    L.push(`tl.fromTo('#s-${id} .cam',{scale:1.0,x:0},{scale:1.045,x:${dx},duration:${len},ease:'none'},${a});`);
    if (a > 0) L.push(`tl.fromTo('#s-${id}',{opacity:0},{opacity:1,duration:0.35,ease:'power1.out'},${a});`);
  }
  L.push(...lines);
  L.push(`tl.from('#endWord',{y:40,scale:0.92,opacity:0,duration:0.9,ease:'back.out(1.6)'},${S.end.a + 0.3});tl.from('#endNext',{opacity:0,duration:0.6},${S.end.a + 1.0});`);
  L.push(`tl.to('#s-end',{opacity:0,duration:0.8},${(TOTAL - 0.9).toFixed(2)});`);
  for (let k = 0, f = 0; f < TOTAL; k++, f = +(k / 8).toFixed(3)) L.push(`tl.set('#grain',{attr:{href:'#gr${k % 3}'}},${f});`);
  const timeline = relFrom(L.join('\n'))
    .replace(/transformOrigin:'(-?[\d.]+)px (-?[\d.]+)px'/g, "svgOrigin:'$1 $2'")
    .replace(/tl\.(from|to|fromTo)\('#(\w+)',(\{[^}]*\},)?\{/g, (m, fn, id, first) => {
      if (!ORIG[id]) return m;
      const o = `svgOrigin:'${ORIG[id]}',`;
      // fromTo needs the origin in both objects
      return fn === 'fromTo' && first ? `tl.fromTo('#${id}',{${o}${first.slice(1)}{${o}` : m + o;
    });
  const grain = [0, 1, 2].map(k => `<filter id="f${k}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${k * 7 + 3}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .2  0 0 0 0 .15  0 0 0 1.4 -.55"/></filter><rect id="gr${k}" width="1920" height="1080" filter="url(#f${k})"/>`).join('');
  const first = sceneDefs[0][0];
  const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=1920, height=1080"/>
<title>${title}</title>
<script src="vendor/gsap.min.js"></script>
<style>
@font-face{font-family:'Fraunces';src:url('fonts/Fraunces.ttf') format('truetype');font-weight:100 900;font-display:block}
@font-face{font-family:'Nunito';src:url('fonts/Nunito-800.ttf') format('truetype');font-weight:800;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;overflow:hidden;background:${C.paper}}
#root{position:relative;width:1920px;height:1080px;overflow:hidden}
.scene{position:absolute;inset:0;overflow:hidden;opacity:0}
#s-${first}{opacity:1}
.cam{position:absolute;inset:0;transform-origin:50% 50%}
.cam svg{display:block}
.srf{font-family:'Fraunces';font-weight:620;font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 144}
.lbl{font-family:'Nunito';font-weight:800}
.clay{filter:drop-shadow(0 10px 10px rgba(27,42,68,.22))}
#s-end{background:${C.paper}}
.endWrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
#endWord{width:620px}
#endNext{font-family:'Nunito';font-weight:800;font-size:38px;color:${C.a};margin-top:16px}
#paper{position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;opacity:.55}
#vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(40,25,10,.22) 100%)}
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-width="1920" data-height="1080" data-duration="${TOTAL}">
${sceneDefs.map(([id, a, b], i) => `<section id="s-${id}" class="scene clip" data-start="${a.toFixed(3)}" data-duration="${(b - a + (id === 'end' ? 0 : 0.4)).toFixed(3)}" data-track-index="${i % 2}"><div class="cam">${scenes[id]}</div></section>`).join('\n')}
<svg id="paper" viewBox="0 0 1920 1080" width="1920" height="1080"><defs>${grain}</defs><use id="grain" href="#gr0"/></svg>
<div id="vig"></div>
</div>
<script>
const tl = gsap.timeline({ paused: true });
${timeline}
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
</script>
</body></html>`;
  writeFileSync('index.html', html);
  return L.length;
}

export const endCard = (next) => `<div class="endWrap"><img id="endWord" src="wordmark.svg" alt="Dasu"/><div id="endNext">${next}</div></div>`;
