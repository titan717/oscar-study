// Handcrafted composition builder for "The Turning Effect of a Force".
// Every scene is hand-drawn SVG; this script only lays the scenes on the
// narration clock so the picture stays locked to the voice.
import { execSync } from 'node:child_process';
import { writeFileSync, existsSync } from 'node:fs';

const TAKES = '../audio/takes';
const take = (id) => existsSync(`${TAKES}/${id}.wav`) ? `${TAKES}/${id}.wav` : `${TAKES}/${id}.flac`;
const dur = (id) => +execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 ${take(id)}`).toString();

// ---- narration clock ------------------------------------------------------
const order = ['r01','r02','r03','r04','r05','r06','r07','r08','r09','r10','r11','r12'];
const gapAfter = { r02: 1.0, r03: 0.8, r06: 0.7, r07: 0.8, r08: 0.6, r10: 0.7, r11: 0.6 };
const LEAD = 1.4, TAIL = 4.6;
const at = {}; let t = LEAD;
for (const id of order) { at[id] = +t.toFixed(3); t += dur(id) + (gapAfter[id] ?? 0.45); }
const END_CARD = +(at.r12 + dur('r12') + 0.5).toFixed(3);
const TOTAL = +(at.r12 + dur('r12') + TAIL).toFixed(2);
const T = (id, rel = 0) => +(at[id] + rel).toFixed(3);

// scene windows: [id, start, end]
const sceneDefs = [
  ['door',   0,              T('r03') - 0.25],
  ['title',  T('r03') - 0.25, T('r04') - 0.2],
  ['pivot',  T('r04') - 0.2, T('r05') - 0.2],
  ['define', T('r05') - 0.2, T('r06') - 0.2],
  ['formula',T('r06') - 0.2, T('r07') - 0.3],
  ['arch',   T('r07') - 0.3, T('r08') - 0.3],
  ['angle',  T('r08') - 0.3, T('r09') - 0.2],
  ['dir',    T('r09') - 0.2, T('r10') - 0.2],
  ['spanner',T('r10') - 0.2, T('r11') - 0.3],
  ['seesaw', T('r11') - 0.3, T('r12') - 0.2],
  ['close',  T('r12') - 0.2, END_CARD],
  ['end',    END_CARD,       TOTAL],
];
const S = Object.fromEntries(sceneDefs.map(([id, a, b]) => [id, { a: +a.toFixed(3), b: +b.toFixed(3) }]));
writeFileSync('../audio/timeline.json', JSON.stringify({ at, durations: Object.fromEntries(order.map(i => [i, dur(i)])), END_CARD, TOTAL, S }, null, 1));


// ---- palette (one film, one print: three inks on warm paper) ---------------
const C = { paper: '#EFE6D6', paper2: '#E6DAC4', navy: '#22385C', navy2: '#2F4C78', coral: '#E4572E', coral2: '#F07A52',
  ochre: '#F0A933', ochre2: '#F6C66A', sage: '#8FB3A3', sage2: '#B5CFC2', cream: '#FBF6EC', ink: '#1B2A44' };

// ---- reusable hand-drawn parts --------------------------------------------
const defs = `
<defs>
  <linearGradient id="gNavy" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="${C.navy2}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient>
  <linearGradient id="gCoral" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="${C.coral2}"/><stop offset="1" stop-color="${C.coral}"/></linearGradient>
  <linearGradient id="gOchre" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="${C.ochre2}"/><stop offset="1" stop-color="${C.ochre}"/></linearGradient>
  <linearGradient id="gSage" x1="0" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="${C.sage2}"/><stop offset="1" stop-color="${C.sage}"/></linearGradient>
  <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9B866"/><stop offset=".55" stop-color="#D89A45"/><stop offset="1" stop-color="#B97A33"/></linearGradient>
  <linearGradient id="gSteel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D6DA"/><stop offset=".5" stop-color="#9DB0B7"/><stop offset="1" stop-color="#71878F"/></linearGradient>
  <radialGradient id="gEarth" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#9CC9D9"/><stop offset=".7" stop-color="#4F8FB0"/><stop offset="1" stop-color="#2D5E80"/></radialGradient>
  <radialGradient id="gSoft" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <marker id="hd" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${C.navy}"/></marker>
</defs>`;
// chunky clay arrow pointing right, length L, centred on its tail at 0,0
const arrow = (L, fill = 'url(#gCoral)', w = 44) => {
  const h = w * 1.9, s = L - h * 0.9;
  return `<g class="clay"><path d="M0 ${-w/2} L${s} ${-w/2} L${s} ${-h/2} L${L} 0 L${s} ${h/2} L${s} ${w/2} L0 ${w/2} Q-8 0 0 ${-w/2}Z" fill="${fill}"/>
  <path d="M6 ${-w/2+6} L${s} ${-w/2+6}" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/></g>`;
};
const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#gSoft)"/>`;
const label = (x, y, txt, cls = '', size = 40, color = C.ink, anchor = 'middle') =>
  `<text class="lbl ${cls}" x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${txt}</text>`;
const serif = (x, y, txt, cls = '', size = 96, color = C.ink, anchor = 'middle', extra = '') =>
  `<text class="srf ${cls}" x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${extra}>${txt}</text>`;
// circular turning arrow (arc from a0 to a1 degrees, radius r)
const turnArc = (cx, cy, r, a0, a1, color, w = 18, cls = '') => {
  const p = (a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 > a0 ? 1 : 0;
  // arrowhead at end, tangent direction
  const dir = sweep ? 1 : -1, ta = (a1 + dir * 90) * Math.PI / 180, na = a1 * Math.PI / 180;
  const hx = x1 + Math.cos(ta) * 34, hy = y1 + Math.sin(ta) * 34;
  const bx1 = x1 + Math.cos(na) * 26, by1 = y1 + Math.sin(na) * 26, bx2 = x1 - Math.cos(na) * 26, by2 = y1 - Math.sin(na) * 26;
  return `<g class="${cls}"><path class="draw" d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} ${sweep} ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>
  <path class="head" d="M${bx1.toFixed(1)} ${by1.toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)} L${bx2.toFixed(1)} ${by2.toFixed(1)}Z" fill="${color}" stroke="${color}" stroke-width="6" stroke-linejoin="round"/></g>`;
};
// plan-view room with a door hinged at (hx,hy), length len, pointing right at angle 0
const planDoor = (id, hx, hy, len) => `
  <g>
    <rect x="0" y="0" width="1920" height="1080" fill="${C.paper}"/>
    <g opacity=".55">${Array.from({ length: 13 }, (_, i) => `<line x1="${i * 160}" y1="0" x2="${i * 160 - 300}" y2="1080" stroke="${C.paper2}" stroke-width="3"/>`).join('')}</g>
    <rect x="0" y="${hy - 46}" width="${hx - 18}" height="70" rx="10" fill="url(#gNavy)"/>
    <rect x="${hx + len + 18}" y="${hy - 46}" width="${1920 - hx - len}" height="70" rx="10" fill="url(#gNavy)"/>
    <path d="M${hx} ${hy} m ${len} 0 A ${len} ${len} 0 0 0 ${hx + len * Math.cos(-1.3)} ${hy + len * Math.sin(-1.3)}" fill="none" stroke="${C.navy}" stroke-opacity=".22" stroke-width="4" stroke-dasharray="4 16" stroke-linecap="round" transform="translate(${-len} 0)"/>
    <g id="${id}" style="transform-origin:${hx}px ${hy}px">
      ${shadow(hx + len / 2, hy + 30, len / 2 + 20, 26)}
      <rect x="${hx}" y="${hy - 22}" width="${len}" height="44" rx="12" fill="url(#gWood)"/>
      <rect x="${hx + 14}" y="${hy - 14}" width="${len - 28}" height="8" rx="4" fill="#fff" opacity=".28"/>
      <rect x="${hx + len - 70}" y="${hy - 40}" width="22" height="80" rx="11" fill="url(#gOchre)" stroke="${C.navy}" stroke-width="5"/>
    </g>
    <circle cx="${hx}" cy="${hy}" r="26" fill="${C.cream}" stroke="${C.navy}" stroke-width="9"/>
    <circle cx="${hx}" cy="${hy}" r="7" fill="${C.navy}"/>
  </g>`;

// lever on a fulcrum: plank centred at (cx,cy), rotates about its centre
const plank = (id, cx, cy, w, extra = '') => `
  <g id="${id}" style="transform-origin:${cx}px ${cy}px">
    <rect x="${cx - w / 2}" y="${cy - 22}" width="${w}" height="40" rx="14" fill="url(#gWood)"/>
    <rect x="${cx - w / 2 + 18}" y="${cy - 14}" width="${w - 36}" height="8" rx="4" fill="#fff" opacity=".3"/>
    ${extra}
  </g>`;
const fulcrum = (cx, cy, h = 150) => `${shadow(cx, cy + h + 14, 150, 22)}
  <path d="M${cx} ${cy} L${cx + 92} ${cy + h} Q${cx} ${cy + h + 18} ${cx - 92} ${cy + h} Z" fill="url(#gNavy)" stroke="${C.navy}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M${cx - 18} ${cy + 44} L${cx - 56} ${cy + h - 16}" stroke="#fff" stroke-opacity=".22" stroke-width="10" stroke-linecap="round"/>`;
const kid = (x, y, s, body, cls = '') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s})">
  <path d="M-46 0 Q-50 -110 0 -116 Q50 -110 46 0 Z" fill="${body}"/>
  <circle cx="0" cy="-160" r="50" fill="#F2C9A0"/>
  <path d="M-52 -168 Q-40 -222 6 -214 Q52 -206 50 -160 Q30 -190 -6 -186 Q-36 -184 -52 -168Z" fill="${C.ink}"/>
  <circle cx="-16" cy="-156" r="6" fill="${C.ink}"/><circle cx="18" cy="-156" r="6" fill="${C.ink}"/>
  <path d="M-12 -136 Q2 -126 16 -136" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;

// ---- scenes ---------------------------------------------------------------
const svg = (inner, bg = C.paper) => `<svg viewBox="0 0 1920 1080" width="1920" height="1080">${defs}<rect width="1920" height="1080" fill="${bg}"/>${inner}</svg>`;

const scenes = {
  door: svg(`
    <g id="doorWide">
      <rect width="1920" height="1080" fill="${C.sage2}"/>
      <rect y="820" width="1920" height="260" fill="${C.paper2}"/>
      <rect y="806" width="1920" height="24" fill="${C.sage}"/>
      <g transform="translate(700 0)">
        <rect x="-30" y="150" width="580" height="680" rx="8" fill="${C.navy}"/>
        <g id="doorLeaf" style="transform-origin:0px 500px">
          <rect x="0" y="176" width="520" height="650" rx="10" fill="url(#gCoral)"/>
          <rect x="52" y="230" width="416" height="230" rx="14" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="10"/>
          <rect x="52" y="510" width="416" height="250" rx="14" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="10"/>
          <circle cx="455" cy="500" r="24" fill="url(#gOchre)" stroke="${C.ink}" stroke-width="6"/>
        </g>
        <rect x="-8" y="250" width="18" height="70" rx="6" fill="${C.ochre}"/><rect x="-8" y="690" width="18" height="70" rx="6" fill="${C.ochre}"/>
      </g>
      ${shadow(960, 840, 360, 22)}
      <g transform="translate(1440 300)"><rect x="-120" y="-90" width="240" height="180" rx="10" fill="${C.cream}" stroke="${C.navy}" stroke-width="10"/><circle cx="40" cy="-20" r="34" fill="${C.ochre}"/><path d="M-100 70 L-30 -10 L20 40 L60 10 L100 70Z" fill="${C.sage}"/></g>
      <g transform="translate(420 820)">${shadow(0, 6, 90, 14)}<path d="M-60 0 L-46 -110 L46 -110 L60 0Z" fill="url(#gOchre)"/><path d="M0 -110 Q-90 -220 -40 -330 Q10 -230 0 -110 Q40 -260 110 -300 Q80 -190 0 -110 Q-20 -200 -120 -240" fill="none" stroke="#4F7F6C" stroke-width="22" stroke-linecap="round"/></g>
    </g>
    <g id="doorPlan" opacity="0">${planDoor('leafA', 560, 620, 760)}
      <g id="pushA" transform="translate(640 300) rotate(90)">${arrow(250)}</g>
      <g id="pushB" opacity="0" transform="translate(1240 300) rotate(90)">${arrow(250)}</g>
      <g id="swing" opacity="0">${turnArc(560, 620, 860, -4, -60, C.coral, 14)}</g>
    </g>
    <g id="sameForce" opacity="0">
      <rect width="1920" height="1080" fill="${C.paper}"/>
      <g transform="translate(420 300) rotate(90)">${arrow(200)}</g>
      <g transform="translate(1500 300) rotate(90)">${arrow(200)}</g>
      ${serif(960, 430, '=', 'eqSign', 160, C.navy)}
      <g id="arcSmall">${turnArc(420, 760, 140, -20, -2, C.navy, 16)}</g>
      <g id="arcBig">${turnArc(1500, 760, 140, -170, -10, C.navy, 16)}</g>
      ${label(420, 980, 'barely turns', 'cap1', 44, C.navy)}${label(1500, 980, 'swings open', 'cap2', 44, C.navy)}
    </g>
    <g id="papers" opacity="0">
      <rect width="1920" height="1080" fill="${C.sage2}"/>
      ${[0, 1, 2, 3].map(i => `<g class="sheet" transform="translate(${560 + i * 70} ${170 + i * 26}) rotate(${-8 + i * 5})"><rect width="620" height="780" rx="8" fill="${C.cream}"/>${Array.from({ length: 9 }, (_, k) => `<rect x="60" y="${120 + k * 64}" width="${360 + ((k * 73 + i * 41) % 160)}" height="16" rx="8" fill="${C.paper2}"/>`).join('')}<rect x="60" y="50" width="200" height="34" rx="8" fill="${C.navy}" opacity=".85"/></g>`).join('')}
      <g id="stamp" transform="translate(1020 600) rotate(-9)"><rect x="-330" y="-90" width="660" height="180" rx="22" fill="none" stroke="${C.coral}" stroke-width="16"/>${serif(0, 44, 'MOMENT', '', 128, C.coral, 'middle', 'letter-spacing="10"')}</g>
    </g>`),

  title: svg(`
    <circle id="tSun" cx="1460" cy="330" r="190" fill="url(#gOchre)"/>
    <g id="tLever">${fulcrum(1460, 690, 120)}${plank('tPlank', 1460, 668, 640)}</g>
    <g id="tText">${serif(170, 470, 'The turning', 't1', 150, C.ink, 'start')}${serif(170, 640, 'effect of a force', 't2', 150, C.coral, 'start')}
    ${label(176, 760, 'PHYSICS · FORCE · LESSON 1', 't3', 34, C.navy, 'start')}</g>`),

  pivot: svg(`
    <rect y="860" width="1920" height="220" fill="${C.paper2}"/>
    ${fulcrum(960, 640, 210)}
    ${plank('pvPlank', 960, 620, 1240, `<g id="pvPush" opacity="0" transform="translate(1440 330) rotate(90)">${arrow(220)}</g>`)}
    <circle cx="960" cy="620" r="20" fill="${C.cream}" stroke="${C.navy}" stroke-width="8"/>
    <g id="pvLabel" opacity="0"><path d="M960 600 Q900 380 760 330" fill="none" stroke="${C.navy}" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/>${label(690, 300, 'pivot', '', 64, C.navy)}${label(690, 350, '(fulcrum)', '', 40, C.navy)}</g>
    <g id="pvTurn" opacity="0">${turnArc(960, 620, 420, -40, 30, C.coral, 16)}</g>
    <g id="pvWord" opacity="0">${serif(1460, 210, 'It turns.', '', 110, C.coral)}</g>`),

  define: svg(`
    ${plank('dfPlank', 960, 640, 1300)}
    <circle cx="340" cy="640" r="34" fill="${C.cream}" stroke="${C.navy}" stroke-width="10"/><circle cx="340" cy="640" r="9" fill="${C.navy}"/>
    ${label(340, 740, 'pivot', '', 44, C.navy)}
    <g id="dfForce" opacity="0" transform="translate(1500 640) rotate(-118)">${arrow(300)}</g>
    <path id="dfLine" d="M${1500 + Math.cos(-118 * Math.PI / 180) * -820} ${640 + Math.sin(-118 * Math.PI / 180) * -820} L${1500 + Math.cos(-118 * Math.PI / 180) * 520} ${640 + Math.sin(-118 * Math.PI / 180) * 520}" stroke="${C.coral}" stroke-width="6" stroke-dasharray="18 16" opacity="0"/>
    ${(() => { // foot of perpendicular from pivot to the line of action
      const a = -118 * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), px = 340 - 1500, py = 640 - 640;
      const k = px * ux + py * uy, fx = 1500 + ux * k, fy = 640 + uy * k;
      const nx = (fx - 340), ny = (fy - 640), nl = Math.hypot(nx, ny);
      const ox = -nx / nl * 46, oy = -ny / nl * 46, sx = ux * 46, sy = uy * 46;
      return `<g id="dfPerp" opacity="0"><line x1="340" y1="640" x2="${fx}" y2="${fy}" stroke="${C.navy}" stroke-width="10" stroke-linecap="round"/>
        <path d="M${fx + ox} ${fy + oy} L${fx + ox + sx} ${fy + oy + sy} L${fx + sx} ${fy + sy}" fill="none" stroke="${C.navy}" stroke-width="6"/>
        ${label((340 + fx) / 2 - 40, (640 + fy) / 2 - 24, 'd', '', 72, C.navy)}</g>`; })()}
    <g id="dfCap" opacity="0">${label(960, 900, 'perpendicular distance from the pivot', '', 52, C.navy)}${label(960, 964, 'to the line of action of the force', '', 52, C.coral)}</g>`),

  formula: svg(`
    <g id="fmMain">${serif(960, 480, 'Moment', 'fmA', 150, C.ink, 'end', 'dx="-60"')}${serif(960, 480, '=', 'fmEq', 150, C.navy)}
      ${serif(1040, 480, 'F', 'fmF', 150, C.coral, 'start')}${serif(1190, 480, '×', 'fmX', 150, C.navy, 'start')}${serif(1320, 480, 'd', 'fmD', 150, C.navy, 'start')}</g>
    <g id="chipF" opacity="0" transform="translate(1080 600)"><rect x="-150" y="0" width="300" height="96" rx="48" fill="url(#gCoral)"/>${label(0, 64, 'newtons (N)', '', 40, '#fff')}</g>
    <g id="chipD" opacity="0" transform="translate(1360 600)"><rect x="-150" y="0" width="300" height="96" rx="48" fill="url(#gNavy)"/>${label(0, 64, 'metres (m)', '', 40, '#fff')}</g>
    <g id="unitStamp" opacity="0" transform="translate(960 870) rotate(-4)"><rect x="-300" y="-80" width="600" height="150" rx="24" fill="${C.ochre}"/>${serif(0, 30, 'newton metre · N m', '', 66, C.ink)}</g>`),

  arch: svg(`
    <g id="stars">${Array.from({ length: 70 }, (_, i) => { const x = (i * 263) % 1920, y = (i * 137) % 640; return `<circle cx="${x}" cy="${y}" r="${1.5 + (i % 3)}" fill="${C.cream}" opacity="${0.3 + (i % 4) * 0.15}"/>`; }).join('')}</g>
    <path d="M0 900 L1920 900 L1920 1080 L0 1080Z" fill="#16253F"/>
    <path d="M0 905 Q300 860 640 905 L1920 905 L1920 1080 L0 1080Z" fill="#1A2C4A"/>
    <path d="M440 905 L520 770 L600 905 Z" fill="url(#gOchre)"/>
    <g id="archLever">
      <rect x="180" y="758" width="1560" height="22" rx="11" fill="${C.ochre2}"/>
      <g id="earthG"><circle cx="330" cy="608" r="150" fill="url(#gEarth)"/>
        <path d="M250 548 q36 -54 90 -18 q26 26 -10 62 q-36 18 -44 62 q-46 -28 -36 -106z M380 640 q46 -18 72 26 q-10 54 -54 72 q-36 -36 -18 -98z" fill="${C.sage}"/></g>
      <g id="sage" transform="translate(1660 758)">
        <path d="M-58 0 Q-66 -150 -6 -168 Q40 -176 58 -120 L70 0Z" fill="${C.cream}"/>
        <path d="M-6 -168 Q-30 -150 -40 -110 L22 -118 Z" fill="#D9CFBF"/>
        <circle cx="4" cy="-212" r="40" fill="${C.cream}"/>
        <path d="M-30 -200 Q-36 -150 -4 -142 Q24 -150 26 -190 Q0 -176 -30 -200Z" fill="#D9CFBF"/>
        <path d="M-20 -120 Q-70 -80 -76 -6" stroke="${C.cream}" stroke-width="22" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    <g id="quote" opacity="0">${serif(960, 180, '“Give me a place to stand,', '', 76, C.cream, 'middle', 'font-style="italic"')}${serif(960, 270, 'and I will move the Earth.”', '', 76, C.cream, 'middle', 'font-style="italic"')}${label(960, 340, 'attributed to Archimedes, c. 250 BCE', '', 32, C.ochre2)}</g>
    <g id="archCap" opacity="0">${label(960, 1010, 'small force  ·  long distance  ·  big moment', '', 44, C.ochre2)}</g>`, '#22385C'),

  angle: svg(`${planDoor('leafB', 460, 700, 980)}
    <g id="slant" opacity="0" transform="translate(1280 700) rotate(-130)">${arrow(330)}</g>
    <g id="comps" opacity="0">
      <g transform="translate(1280 700) rotate(-90)">${arrow(250, 'url(#gCoral)', 28)}</g>
      <line x1="1280" y1="760" x2="1020" y2="760" stroke="#5E8574" stroke-width="16" stroke-dasharray="6 18" stroke-linecap="round"/><path d="M1000 760 l30 -20 v40z" fill="#5E8574"/>
      ${label(1340, 400, 'turns the door', '', 46, C.coral, 'start')}${label(1150, 840, 'does no turning', '', 46, '#5E8574')}
    </g>
    <g id="straight" opacity="0" transform="translate(1520 700) rotate(180)">${arrow(330, 'url(#gNavy)')}</g>
    <g id="zero" opacity="0" transform="translate(1180 360) rotate(-6)"><rect x="-280" y="-80" width="560" height="150" rx="26" fill="none" stroke="${C.navy}" stroke-width="14"/>${serif(0, 30, 'moment = 0', '', 84, C.navy)}</g>`),

  dir: svg(`
    <g id="cwG" opacity="0"><circle cx="1320" cy="560" r="250" fill="${C.cream}"/>${turnArc(1320, 560, 200, -150, 120, C.coral, 26)}${label(1320, 900, 'clockwise', '', 56, C.coral)}
      <g id="cwSign" opacity="0">${serif(1320, 610, '−', '', 180, C.coral)}</g></g>
    <g id="acwG" opacity="0"><circle cx="600" cy="560" r="250" fill="${C.cream}"/>${turnArc(600, 560, 200, -30, -300, C.navy, 26)}${label(600, 900, 'anticlockwise', '', 56, C.navy)}
      <g id="acwSign" opacity="0">${serif(600, 620, '+', '', 180, C.navy)}</g></g>
    <g id="dirTitle">${serif(960, 190, 'Moments have a direction', '', 84, C.ink)}</g>`),

  spanner: svg(`
    <g id="spRig" transform="translate(0 40)">
      <g id="nut" style="transform-origin:460px 560px"><path d="M460 470 L538 515 L538 605 L460 650 L382 605 L382 515Z" fill="url(#gSteel)" stroke="${C.ink}" stroke-width="6"/><circle cx="460" cy="560" r="34" fill="${C.ink}" opacity=".6"/></g>
      <g id="spanner" style="transform-origin:460px 560px">
        <path d="M460 470 a96 96 0 1 1 -1 0 Z" fill="none"/>
        <path d="M520 520 L1420 520 Q1460 520 1460 560 Q1460 600 1420 600 L520 600 Z" fill="url(#gSteel)" stroke="${C.ink}" stroke-width="6"/>
        <path d="M560 532 L1400 532" stroke="#fff" stroke-opacity=".5" stroke-width="7" stroke-linecap="round"/>
        <path d="M460 440 A120 120 0 1 1 459 440 Z M460 482 L528 521 L528 599 L460 638 L392 599 L392 521Z" fill="url(#gSteel)" fill-rule="evenodd" stroke="${C.ink}" stroke-width="6"/>
        <g id="spForce" opacity="0" transform="translate(1410 230) rotate(90)">${arrow(260)}</g>
        <g id="spF" opacity="0">${label(1540, 380, '50 N', '', 64, C.coral)}</g>
      </g>
      <g id="spRule" opacity="0"><line x1="460" y1="730" x2="1410" y2="730" stroke="${C.navy}" stroke-width="7" marker-start="url(#hd)" marker-end="url(#hd)"/>
        <line x1="460" y1="700" x2="460" y2="760" stroke="${C.navy}" stroke-width="5"/><line x1="1410" y1="700" x2="1410" y2="760" stroke="${C.navy}" stroke-width="5"/>
        <rect x="830" y="690" width="210" height="80" rx="16" fill="${C.paper}"/>${label(935, 750, '20 cm', '', 56, C.navy)}</g>
    </g>
    <g id="spQ" opacity="0">${serif(960, 180, 'Moment = ?', '', 96, C.ink)}</g>
    <g id="card" opacity="0" transform="translate(1050 140)"><rect width="760" height="420" rx="28" fill="${C.cream}"/>
      <rect width="760" height="420" rx="28" fill="none" stroke="${C.paper2}" stroke-width="6"/>
      ${label(50, 100, 'd = 20 cm = 0.2 m', 'w1', 56, C.navy, 'start')}
      ${label(50, 190, 'M = F × d', 'w2', 56, C.ink, 'start')}
      ${label(50, 280, '   = 50 N × 0.2 m', 'w3', 56, C.ink, 'start')}
      <g class="w4">${label(50, 370, '   = 10 N m', '', 64, C.coral, 'start')}</g>
    </g>`),

  seesaw: svg(`
    <rect y="880" width="1920" height="200" fill="${C.sage2}"/>
    ${fulcrum(960, 700, 180)}
    ${plank('ssPlank', 960, 690, 1500, `${kid(580, 670, 1.15, 'url(#gNavy)')}${kid(1520, 670, 0.86, 'url(#gCoral)')}`)}
    <g id="ssL" opacity="0">${turnArc(960, 690, 820, 196, 164, C.navy, 16)}${label(380, 380, 'anticlockwise moment', '', 46, C.navy)}</g>
    <g id="ssR" opacity="0">${turnArc(960, 690, 820, -16, 16, C.coral, 16)}${label(1560, 380, 'clockwise moment', '', 46, C.coral)}</g>
    <g id="ssEq" opacity="0">${serif(960, 410, '=', '', 140, C.ink)}</g>
    <g id="ssName" opacity="0" transform="translate(960 140)"><rect x="-380" y="-70" width="760" height="120" rx="60" fill="${C.ochre}"/>${serif(0, 18, 'Principle of moments', '', 62, C.ink)}</g>`, C.paper),

  close: svg(`
    ${serif(960, 180, 'Remember three things', 'clT', 84, C.ink)}
    ${[['M = F × d', 'force × perpendicular distance', C.coral], ['N m', 'the newton metre', C.navy], ['far = easy', 'distance from the pivot helps', '#4F7F6C']].map(([big, small, col], i) => `
      <g class="rc rc${i}" opacity="0" transform="translate(${240 + i * 500} 300)"><rect width="440" height="520" rx="34" fill="${C.cream}"/><rect width="440" height="18" rx="9" fill="${col}"/>
      ${serif(220, 250, big, '', i === 2 ? 76 : 96, col)}${label(220, 360, small, '', 34, C.ink)}</g>`).join('')}`),

  end: `<div class="endWrap"><img id="endWord" src="wordmark.svg" alt="Dasu"/><div id="endNext">Next: couple, centre of gravity and circular motion</div></div>`,
};

// ---- timeline -------------------------------------------------------------
const L = []; // lines of GSAP code
const add = (s) => L.push(s);
const ease = 'power2.inOut';
// Fern-like slow camera: every scene drifts and pushes in.
for (const [id, a, b] of sceneDefs) {
  const len = +(b - a).toFixed(3), dx = ['door', 'arch', 'seesaw'].includes(id) ? -30 : 18;
  add(`tl.fromTo('#s-${id} .cam',{scale:1.0,x:0},{scale:1.045,x:${dx},duration:${len},ease:'none'},${a});`);
  if (a > 0) add(`tl.fromTo('#s-${id}',{opacity:0},{opacity:1,duration:0.35,ease:'power1.out'},${a});`);
}
// door
add(`tl.to('#doorLeaf',{scaleX:0.97,duration:0.5,yoyo:true,repeat:1,ease:'sine.inOut'},${T('r01', 2.6)});`);
add(`tl.set('#doorWide',{opacity:0},${T('r01', 2.2)});tl.set('#doorPlan',{opacity:1},${T('r01', 2.2)});`);
add(`tl.from('#pushA',{y:-120,opacity:0,duration:0.7,ease:'power3.out'},${T('r01', 2.3)});`);
add(`tl.to('#leafA',{rotation:-3,duration:0.6,ease:'power2.out'},${T('r01', 4.7)});tl.to('#leafA',{rotation:0,duration:0.9,ease:'power2.inOut'},${T('r01', 5.4)});`);
add(`tl.to('#pushA',{opacity:0,duration:0.3},${T('r01', 6.4)});tl.to('#pushB',{opacity:1,duration:0.3},${T('r01', 6.76)});tl.from('#pushB',{y:-120,duration:0.8,ease:'power3.out'},${T('r01', 6.76)});`);
add(`tl.to('#leafA',{rotation:-62,duration:1.4,ease:'power3.out'},${T('r01', 10.4)});tl.to('#pushB',{x:-170,y:-660,opacity:0,duration:1.0,ease:'power2.in'},${T('r01', 10.5)});tl.to('#swing',{opacity:1,duration:0.4},${T('r01', 10.6)});`);
add(`tl.set('#doorPlan',{opacity:0},${T('r02', 0)});tl.set('#sameForce',{opacity:1},${T('r02', 0)});`);
add(`tl.from('#sameForce .eqSign',{scale:0.4,opacity:0,transformOrigin:'960px 380px',duration:0.6,ease:'back.out(2)'},${T('r02', 0.2)});`);
add(`tl.from('#arcSmall .draw, #arcBig .draw',{drawSVG:0,duration:0.01},0);`);
add(`tl.from(['#arcSmall','#sameForce .cap1'],{opacity:0,duration:0.5},${T('r02', 1.4)});tl.from(['#arcBig','#sameForce .cap2'],{opacity:0,duration:0.5},${T('r02', 1.9)});`);
add(`tl.set('#sameForce',{opacity:0},${T('r02', 3.2)});tl.set('#papers',{opacity:1},${T('r02', 3.2)});`);
add(`tl.from('#papers .sheet',{y:80,opacity:0,stagger:0.18,duration:0.6,ease:'power3.out'},${T('r02', 3.2)});`);
add(`tl.from('#stamp',{scale:1.8,opacity:0,transformOrigin:'1020px 600px',duration:0.32,ease:'power4.in'},${T('r02', 5.4)});`);
// title
add(`tl.from('#tSun',{scale:0.2,transformOrigin:'1460px 330px',duration:1.2,ease:'power3.out'},${S.title.a});`);
add(`tl.from('#s-title .t1',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 0)});tl.from('#s-title .t2',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 0.75)});tl.from('#s-title .t3',{opacity:0,duration:0.6},${T('r03', 1.6)});`);
add(`tl.fromTo('#tPlank',{rotation:-9},{rotation:9,duration:${(S.title.b - S.title.a).toFixed(2)},ease:'sine.inOut'},${S.title.a});`);
// pivot
add(`tl.from('#pvPlank',{y:-60,opacity:0,duration:0.7,ease:'power3.out'},${T('r04', 0.2)});`);
add(`tl.to('#pvLabel',{opacity:1,duration:0.5},${T('r04', 3.1)});tl.from('#pvLabel',{x:-30,duration:0.6,ease:'power2.out'},${T('r04', 3.1)});`);
add(`tl.to('#pvPush',{opacity:1,duration:0.3},${T('r04', 5.2)});tl.from('#pvPush',{y:-140,duration:0.8,ease:'power3.out'},${T('r04', 5.2)});`);
add(`tl.to('#pvPlank',{rotation:14,duration:1.3,ease:'power2.inOut'},${T('r04', 6.6)});tl.to('#pvTurn',{opacity:1,duration:0.4},${T('r04', 7.2)});tl.to('#pvWord',{opacity:1,duration:0.4},${T('r04', 7.65)});`);
// define
add(`tl.to('#dfForce',{opacity:1,duration:0.4},${T('r05', 0.8)});tl.from('#dfForce',{x:120,y:200,duration:0.8,ease:'power3.out'},${T('r05', 0.8)});`);
add(`tl.to('#dfPerp',{opacity:1,duration:0.5},${T('r05', 3.7)});tl.to('#dfCap',{opacity:1,duration:0.5},${T('r05', 4.4)});tl.to('#dfLine',{opacity:0.9,duration:0.6},${T('r05', 7.6)});`);
// formula
add(`tl.from('#s-formula .fmA',{y:50,opacity:0,duration:0.5},${T('r06', 0)});tl.from(['#s-formula .fmEq','#s-formula .fmF'],{y:50,opacity:0,duration:0.5,stagger:0.25},${T('r06', 0.9)});tl.from(['#s-formula .fmX','#s-formula .fmD'],{y:50,opacity:0,duration:0.5,stagger:0.25},${T('r06', 2.7)});`);
add(`tl.to('#chipF',{opacity:1,duration:0.4},${T('r06', 5.15)});tl.from('#chipF',{y:30,duration:0.5,ease:'back.out(2)'},${T('r06', 5.15)});tl.to('#chipD',{opacity:1,duration:0.4},${T('r06', 6.9)});tl.from('#chipD',{y:30,duration:0.5,ease:'back.out(2)'},${T('r06', 6.9)});`);
add(`tl.to('#unitStamp',{opacity:1,duration:0.2},${T('r06', 9.4)});tl.from('#unitStamp',{scale:1.6,transformOrigin:'960px 870px',duration:0.3,ease:'power4.in'},${T('r06', 9.4)});`);
// archimedes
add(`tl.fromTo('#stars',{opacity:0.3},{opacity:1,duration:3},${S.arch.a});tl.from('#archLever',{y:40,opacity:0,duration:1.2,ease:'power3.out'},${S.arch.a + 0.2});`);
add(`tl.to('#quote',{opacity:1,duration:0.9},${T('r07', 6.0)});tl.to('#quote',{opacity:0.35,duration:0.8},${T('r07', 10.6)});`);
add(`tl.to('#archLever',{rotation:4,duration:3.2,ease:'power2.inOut'},${T('r07', 11.0)});tl.to('#archCap',{opacity:1,duration:0.6},${T('r07', 11.4)});`);
// angle
add(`tl.to('#slant',{opacity:1,duration:0.3},${T('r08', 3.4)});tl.from('#slant',{x:160,y:-190,duration:0.8,ease:'power3.out'},${T('r08', 3.4)});`);
add(`tl.to('#slant',{opacity:0.25,duration:0.4},${T('r08', 5.3)});tl.to('#comps',{opacity:1,duration:0.6},${T('r08', 5.4)});`);
add(`tl.to(['#comps','#slant'],{opacity:0,duration:0.4},${T('r08', 9.4)});tl.to('#straight',{opacity:1,duration:0.3},${T('r08', 9.8)});tl.from('#straight',{x:200,duration:0.7,ease:'power3.out'},${T('r08', 9.8)});`);
add(`tl.to('#straight',{x:-30,duration:0.18,yoyo:true,repeat:3,ease:'sine.inOut'},${T('r08', 10.8)});tl.to('#zero',{opacity:1,duration:0.2},${T('r08', 11.6)});tl.from('#zero',{scale:1.6,transformOrigin:'1180px 360px',duration:0.3,ease:'power4.in'},${T('r08', 11.6)});`);
// direction
add(`tl.to('#cwG',{opacity:1,duration:0.5},${T('r09', 2.6)});tl.from('#cwG',{rotation:-30,transformOrigin:'1320px 560px',duration:1,ease:'power3.out'},${T('r09', 2.6)});`);
add(`tl.to('#acwG',{opacity:1,duration:0.5},${T('r09', 4.6)});tl.from('#acwG',{rotation:30,transformOrigin:'600px 560px',duration:1,ease:'power3.out'},${T('r09', 4.6)});`);
add(`tl.to('#acwSign',{opacity:1,duration:0.2},${T('r09', 8.6)});tl.from('#acwSign',{scale:2,transformOrigin:'600px 560px',duration:0.3,ease:'power4.in'},${T('r09', 8.6)});`);
add(`tl.to('#cwSign',{opacity:1,duration:0.2},${T('r09', 11.0)});tl.from('#cwSign',{scale:2,transformOrigin:'1320px 560px',duration:0.3,ease:'power4.in'},${T('r09', 11.0)});`);
// spanner
add(`tl.from('#spRig',{x:-200,opacity:0,duration:1,ease:'power3.out'},${S.spanner.a});`);
add(`tl.to('#spRule',{opacity:1,duration:0.5},${T('r10', 3.2)});tl.to(['#spForce','#spF'],{opacity:1,duration:0.4},${T('r10', 5.4)});tl.from('#spForce',{y:-120,duration:0.7,ease:'power3.out'},${T('r10', 5.4)});`);
add(`tl.to('#spQ',{opacity:1,duration:0.5},${T('r10', 8.0)});tl.to('#spQ',{opacity:0,duration:0.4},${T('r10', 10.0)});`);
add(`tl.to('#spRig',{x:-300,scale:0.82,transformOrigin:'0px 560px',duration:1.0,ease:'power2.inOut'},${T('r10', 9.9)});tl.to('#card',{opacity:1,duration:0.5},${T('r10', 10.3)});`);
add(`tl.from('#card .w1',{opacity:0,x:-20,duration:0.5},${T('r10', 11.7)});tl.from('#card .w2',{opacity:0,x:-20,duration:0.5},${T('r10', 16.2)});tl.from('#card .w3',{opacity:0,x:-20,duration:0.5},${T('r10', 17.8)});`);
add(`tl.from('#card .w4',{opacity:0,scale:1.5,transformOrigin:'1250px 490px',duration:0.35,ease:'power4.in'},${T('r10', 19.9)});`);
add(`tl.to('#spRule',{opacity:0,duration:0.4},${T('r10', 19.8)});tl.to(['#spanner','#nut'],{rotation:28,duration:1.6,ease:'power2.inOut'},${T('r10', 20.0)});`);
// seesaw
add(`tl.fromTo('#ssPlank',{rotation:-12},{rotation:-12,duration:0.01},${S.seesaw.a});tl.to('#ssPlank',{rotation:4,duration:1.6,ease:'sine.inOut'},${T('r11', 1.0)});tl.to('#ssPlank',{rotation:0,duration:1.8,ease:'elastic.out(1,0.5)'},${T('r11', 2.8)});`);
add(`tl.to('#ssL',{opacity:1,duration:0.5},${T('r11', 5.4)});tl.to('#ssR',{opacity:1,duration:0.5},${T('r11', 7.3)});tl.to('#ssEq',{opacity:1,duration:0.4},${T('r11', 8.4)});`);
add(`tl.to('#ssName',{opacity:1,duration:0.2},${T('r11', 10.3)});tl.from('#ssName',{scale:1.5,transformOrigin:'960px 140px',duration:0.3,ease:'power4.in'},${T('r11', 10.3)});`);
// close
add(`tl.from('#s-close .clT',{y:40,opacity:0,duration:0.6},${T('r12', 0.0)});`);
[3.2, 6.8, 9.3].forEach((r, i) => add(`tl.to('#s-close .rc${i}',{opacity:1,duration:0.4},${T('r12', r)});tl.from('#s-close .rc${i}',{y:60,duration:0.7,ease:'back.out(1.6)'},${T('r12', r)});`));
// end card
add(`tl.from('#endWord',{y:40,scale:0.92,opacity:0,duration:0.9,ease:'back.out(1.6)'},${S.end.a + 0.3});tl.from('#endNext',{opacity:0,duration:0.6},${S.end.a + 1.0});`);
add(`tl.to('#s-end',{opacity:0,duration:0.8},${(TOTAL - 0.9).toFixed(2)});`);
// hand-printed boil: grain plates swap 8 times a second
for (let k = 0, f = 0; f < TOTAL; k++, f = +(k / 8).toFixed(3)) add(`tl.set('#grain',{attr:{href:'#gr${k % 3}'}},${f});`);

// GSAP reads an SVG transform attribute as absolute x/y, so from({y:60}) on a
// translated group would start at y=60 on screen. Make every from() offset relative.
const relFrom = (src) => src.replace(/tl\.from\(([^{]*)\{([^}]*)\}/g, (m, head, body) =>
  `tl.from(${head}{${body.replace(/\b(x|y):(-?\d+(?:\.\d+)?)/g, (q, k, v) => `${k}:'${+v < 0 ? '-=' : '+='}${Math.abs(+v)}'`)}}`);
// drawSVG isn't in core GSAP; drop that one line.
const ORIG = { archLever: '520 770', leafA: '560 620', leafB: '460 700', tPlank: '1460 668', pvPlank: '960 620', ssPlank: '960 690', doorLeaf: '700 500' };
const timeline = relFrom(L.filter(l => !l.includes('drawSVG')).join('\n'))
  .replace(/transformOrigin:'(-?\d+)px (-?\d+)px'/g, "svgOrigin:'$1 $2'")
  .replace(/tl\.fromTo\('#(\w+)',\{/g, (m, id) => ORIG[id] ? m + `svgOrigin:'${ORIG[id]}',` : m)
  .replace(/tl\.(to|fromTo)\('#(\w+)',(\{[^}]*\},)?\{/g, (m, fn, id) => ORIG[id] ? m + `svgOrigin:'${ORIG[id]}',` : m)
  .replace(/tl\.to\(\['#spanner','#nut'\],\{/, "tl.to(['#spanner','#nut'],{svgOrigin:'460 560',");

const grain = [0, 1, 2].map(k => `<filter id="f${k}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${k * 7 + 3}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .2  0 0 0 0 .15  0 0 0 1.4 -.55"/></filter><rect id="gr${k}" width="1920" height="1080" filter="url(#f${k})"/>`).join('');

const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=1920, height=1080"/>
<title>The turning effect of a force</title>
<script src="vendor/gsap.min.js"></script>
<style>
@font-face{font-family:'Fraunces';src:url('fonts/Fraunces.ttf') format('truetype');font-weight:100 900;font-display:block}
@font-face{font-family:'Nunito';src:url('fonts/Nunito-800.ttf') format('truetype');font-weight:800;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;overflow:hidden;background:${C.paper}}
#root{position:relative;width:1920px;height:1080px;overflow:hidden}
.scene{position:absolute;inset:0;overflow:hidden;opacity:0}
#s-door{opacity:1}
.cam{position:absolute;inset:0;transform-origin:50% 50%}
.cam svg{display:block}
.srf{font-family:'Fraunces';font-weight:620;font-variation-settings:'SOFT' 100,'WONK' 1,'opsz' 144}
.lbl{font-family:'Nunito';font-weight:800}
.clay{filter:drop-shadow(0 10px 10px rgba(27,42,68,.22))}
#s-end{background:${C.paper}}
.endWrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
#endWord{width:620px}
#endNext{font-family:'Nunito';font-weight:800;font-size:38px;color:${C.navy};margin-top:16px}
#paper{position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;opacity:.55}
#vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(40,25,10,.22) 100%)}
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-width="1920" data-height="1080" data-duration="${TOTAL}">
${sceneDefs.map(([id, a, b]) => `<section id="s-${id}" class="scene clip" data-start="${a.toFixed(3)}" data-duration="${(b - a + (id === 'end' ? 0 : 0.4)).toFixed(3)}" data-track-index="${sceneDefs.findIndex(s => s[0] === id) % 2}"><div class="cam">${scenes[id]}</div></section>`).join('\n')}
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
console.log('total', TOTAL, 'end card', END_CARD, 'lines', L.length);
