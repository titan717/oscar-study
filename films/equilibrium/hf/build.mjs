// Handcrafted composition builder for "Equilibrium and the principle of moments".
// Film 3 of the Force chapter. Inks: forest (structure), rose (forces), marigold (highlights).
// Every scene is hand-drawn SVG; beats sit on the narration's own pauses.
import { writeFileSync } from 'node:fs';
import { clock, kit, page, endCard } from '../../tools/kit.mjs';

const order = ['r01', 'r02', 'r03', 'r04', 'r05', 'r06', 'r07', 'r08', 'r09', 'r10', 'r11'];
const { T, S, sceneDefs, TOTAL, END_CARD } = clock({
  order,
  gapAfter: { r01: 0.5, r02: 1.0, r03: 0.8, r04: 0.7, r06: 0.9, r07: 0.6, r08: 0.9, r09: 0.8, r10: 0.8 },
  scenes: [['rope', 'r01'], ['title', 'r03'], ['kinds', 'r04'], ['cond1', 'r05'], ['cond2', 'r06'],
    ['rule', 'r07'], ['lab', 'r09'], ['units', 'r10'], ['close', 'r11']],
});

const C = { paper: '#F1EBDD', paper2: '#E5DCC8', cream: '#FBF7EE', ink: '#1E2A26',
  a: '#2F5D50', a2: '#3F7A69', b: '#D1495B', b2: '#E06D7C', c: '#EDAE49', c2: '#F4C878', cDeep: '#A8701A', skin: '#F2C9A0', sky: '#CFE0DC' };
const { arrow, shadow, label, serif, turnArc, fulcrum, kid, stamp, chip, svg } = kit(C);

// ---- parts -------------------------------------------------------------------
const dim = (x0, x1, y, txt, color = C.a, size = 46) => `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${color}" stroke-width="6" marker-start="url(#hd)" marker-end="url(#hd)"/>
  <line x1="${x0}" y1="${y - 24}" x2="${x0}" y2="${y + 24}" stroke="${color}" stroke-width="5"/><line x1="${x1}" y1="${y - 24}" x2="${x1}" y2="${y + 24}" stroke="${color}" stroke-width="5"/>
  ${txt ? `<rect x="${(x0 + x1) / 2 - 85}" y="${y - 38}" width="170" height="70" rx="14" fill="${C.paper}"/>${label((x0 + x1) / 2, y + 16, txt, '', size, color)}` : ''}`;
// tightrope walker standing on a rope at (x, y); the balance pole is a separate group
const walker = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-14 -70 L-26 0 M14 -70 L22 0" stroke="${C.ink}" stroke-width="16" stroke-linecap="round"/>
  <g transform="translate(0 -60)">${kid(0, 0, 1, 'url(#gB)')}</g></g>`;
const pole = (cx, cy, half) => `<line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="url(#gWood)" stroke-width="14" stroke-linecap="round"/>
  <line x1="${cx - half}" y1="${cy}" x2="${cx + half}" y2="${cy}" stroke="${C.cDeep}" stroke-width="14" stroke-linecap="round" stroke-opacity=".35"/>
  <circle cx="${cx - half}" cy="${cy}" r="18" fill="url(#gA)"/><circle cx="${cx + half}" cy="${cy}" r="18" fill="url(#gA)"/>
  <circle cx="${cx - 40}" cy="${cy}" r="16" fill="${C.skin}"/><circle cx="${cx + 40}" cy="${cy}" r="16" fill="${C.skin}"/>`;
// a hanging slotted weight: string from (x, y0) down to a block labelled txt
const hanger = (x, y0, len, txt, fill = 'url(#gA)') => `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y0 + len}" stroke="${C.ink}" stroke-width="4"/>
  <g transform="translate(${x} ${y0 + len})"><rect x="-62" y="0" width="124" height="96" rx="14" fill="${fill}"/><rect x="-52" y="10" width="104" height="10" rx="5" fill="#fff" opacity=".25"/>
  ${label(0, 64, txt, '', 34, '#fff')}</g>`;
// spring balance hanging from (x, y) with its hook at y + 330
const balance = (x, y, name) => `<g>
  <line x1="${x}" y1="${y}" x2="${x}" y2="${y + 40}" stroke="${C.ink}" stroke-width="6"/>
  <rect x="${x - 48}" y="${y + 40}" width="96" height="250" rx="20" fill="url(#gSteel)" stroke="${C.ink}" stroke-width="5"/>
  <rect x="${x - 24}" y="${y + 64}" width="48" height="200" rx="10" fill="${C.cream}"/>
  <path d="M${x} ${y + 70} ${Array.from({ length: 9 }, (_, i) => `L${x + (i % 2 ? -14 : 14)} ${y + 82 + i * 16}`).join(' ')} L${x} ${y + 228}" fill="none" stroke="${C.a}" stroke-width="4"/>
  <rect x="${x - 22}" y="${y + 226}" width="44" height="8" fill="${C.b}"/>
  <line x1="${x}" y1="${y + 290}" x2="${x}" y2="${y + 330}" stroke="${C.ink}" stroke-width="6"/>
  ${label(x + 90, y + 170, name, '', 46, C.a, 'start')}</g>`;

// metre rule, 0 cm at x=260, 100 cm at x=1660, top edge at RY - 20
const RX0 = 260, RX1 = 1660, cm = (v) => RX0 + (RX1 - RX0) * v / 100;
const rule = (RY, idTicks = '') => {
  const ticks = Array.from({ length: 101 }, (_, i) => { const x = cm(i), h = i % 10 === 0 ? 24 : i % 5 === 0 ? 16 : 9;
    return `<line x1="${x}" y1="${RY - 20}" x2="${x}" y2="${RY - 20 + h}" stroke="${C.ink}" stroke-opacity=".75" stroke-width="${i % 10 === 0 ? 3 : 2}"/>${i % 10 === 0 ? `<text class="lbl" x="${x}" y="${RY + 15}" font-size="15" fill="${C.ink}" text-anchor="middle">${i}</text>` : ''}`; }).join('');
  return `<rect x="${RX0 - 8}" y="${RY - 20}" width="${RX1 - RX0 + 16}" height="40" rx="6" fill="url(#gWood)"/>
  <rect x="${RX0}" y="${RY - 15}" width="${RX1 - RX0}" height="6" rx="3" fill="#fff" opacity=".3"/><g ${idTicks}>${ticks}</g>`;
};

// ---- scenes --------------------------------------------------------------------
const RopeY = 640;
const scenes = {
  rope: svg(`
    <rect width="1920" height="1080" fill="${C.sky}"/>
    <circle cx="1560" cy="250" r="120" fill="${C.c2}" opacity=".9"/>
    <path d="M0 860 Q300 800 640 850 T1300 840 T1920 830 L1920 1080 L0 1080Z" fill="${C.a2}" opacity=".35"/>
    <path d="M0 920 Q480 880 960 920 T1920 910 L1920 1080 L0 1080Z" fill="${C.paper2}"/>
    <rect x="60" y="420" width="34" height="520" rx="8" fill="url(#gA)"/><rect x="1826" y="420" width="34" height="520" rx="8" fill="url(#gA)"/>
    <path d="M77 430 Q960 ${2 * RopeY - 430} 1843 430" fill="none" stroke="${C.ink}" stroke-width="7"/>
    <g id="walk">${walker(960, RopeY, 1.15)}
      <g id="pole">${pole(960, RopeY - 175, 430)}</g></g>
    <g id="fW" opacity="0"><g transform="translate(900 ${RopeY + 40}) rotate(90)">${arrow(200, 'url(#gB)', 40)}</g>${serif(830, RopeY + 220, 'W', '', 76, C.b)}</g>
    <g id="fR" opacity="0"><g transform="translate(1030 ${RopeY + 250}) rotate(-90)">${arrow(200, 'url(#gA)', 40)}</g>${serif(1100, RopeY + 220, 'R', '', 76, C.a, 'start')}</g>
    <g id="tipL" opacity="0">${turnArc(960, RopeY - 175, 520, 196, 168, C.cDeep, 14)}</g>
    <g id="tipR" opacity="0">${turnArc(960, RopeY - 175, 520, -16, 12, C.cDeep, 14)}</g>
    <g id="cancelChip" opacity="0" transform="translate(960 1000)">${chip('every force cancels', 460, 'url(#gA)')}</g>
    <g id="eqWord" opacity="0">${serif(960, 210, 'Equilibrium.', '', 150, C.a)}</g>`, C.sky),

  title: svg(`
    <g id="tScale">${fulcrum(1480, 560, 170)}
      <g id="tBeam"><rect x="1180" y="540" width="600" height="28" rx="14" fill="url(#gWood)"/>
        <path d="M1220 554 L1220 640 M1740 554 L1740 640" stroke="${C.ink}" stroke-width="4"/>
        <path d="M1160 640 Q1220 690 1280 640Z" fill="url(#gB)"/><path d="M1680 640 Q1740 690 1800 640Z" fill="url(#gB)"/></g></g>
    ${serif(170, 470, 'Equilibrium', 't1', 150, C.a, 'start')}
    ${serif(170, 610, 'and the principle of moments', 't2', 82, C.ink, 'start')}
    ${label(176, 720, 'PHYSICS · FORCE · LESSON 3', 't3', 34, C.a, 'start')}`),

  kinds: svg(`
    ${serif(960, 170, 'Two kinds of equilibrium', 'kTop', 80, C.ink)}
    <g id="kStatic" opacity="0"><rect x="160" y="250" width="740" height="620" rx="34" fill="${C.cream}"/>
      <rect x="250" y="640" width="560" height="30" rx="10" fill="url(#gWood)"/><rect x="290" y="670" width="26" height="150" fill="${C.cDeep}"/><rect x="744" y="670" width="26" height="150" fill="${C.cDeep}"/>
      <g transform="translate(530 640)"><rect x="-120" y="-90" width="240" height="90" rx="10" fill="url(#gA)"/><rect x="-108" y="-78" width="216" height="14" rx="7" fill="#fff" opacity=".25"/></g>
      ${label(530, 440, 'v = 0', '', 56, C.a)}
      <g class="kL" opacity="0">${label(530, 940, 'static equilibrium', '', 50, C.a)}</g></g>
    <g id="kDyn" opacity="0"><rect x="1020" y="250" width="740" height="620" rx="34" fill="${C.cream}"/>
      <g id="fan"><circle cx="1390" cy="440" r="18" fill="${C.ink}"/>${[0, 120, 240].map(a => `<ellipse cx="1390" cy="360" rx="34" ry="80" fill="url(#gB)" transform="rotate(${a} 1390 440)"/>`).join('')}<circle cx="1390" cy="440" r="24" fill="url(#gC)" stroke="${C.ink}" stroke-width="5"/></g>
      <rect x="1060" y="790" width="660" height="12" rx="6" fill="${C.paper2}"/>
      <g id="car"><g transform="translate(1110 790)"><path d="M0 -24 L0 -70 Q8 -96 40 -100 L90 -100 Q120 -98 136 -70 L170 -64 Q190 -60 190 -40 L190 -24Z" fill="url(#gA)"/>
        <circle cx="40" cy="-20" r="20" fill="${C.ink}"/><circle cx="150" cy="-20" r="20" fill="${C.ink}"/><rect x="50" y="-90" width="60" height="26" rx="6" fill="${C.sky}"/>
        <g transform="translate(200 -60)">${arrow(110, 'url(#gB)', 22)}</g></g></g>
      <g class="kR" opacity="0">${label(1390, 940, 'dynamic equilibrium', '', 50, C.b)}</g></g>`),

  cond1: svg(`
    ${serif(960, 170, 'Two conditions', 'c1Top', 84, C.ink)}
    <g id="n1" opacity="0" transform="translate(760 290)">${chip('1  ·  no resultant force', 520, 'url(#gA)')}</g>
    <g id="n2" opacity="0" transform="translate(1240 290)">${chip('2  ·  moments balance', 440, C.paper2, C.a)}</g>
    <g id="blk" opacity="0">${shadow(960, 760, 170, 20)}<rect x="830" y="510" width="260" height="240" rx="22" fill="url(#gC)"/><rect x="850" y="530" width="220" height="16" rx="8" fill="#fff" opacity=".35"/>
      <g transform="translate(600 630)">${arrow(220, 'url(#gB)', 40)}</g><g transform="translate(1320 630) rotate(180)">${arrow(220, 'url(#gB)', 40)}</g>
      <g transform="translate(960 400) rotate(90)">${arrow(105, 'url(#gB)', 40)}</g><g transform="translate(960 870) rotate(-90)">${arrow(115, 'url(#gB)', 40)}</g></g>
    <g id="sumF" opacity="0">${serif(960, 1000, 'resultant force = 0', '', 72, C.a)}</g>
    <g id="noMove" opacity="0" transform="translate(1530 630)">${chip('no movement', 340, 'url(#gA)')}</g>`),

  cond2: svg(`
    <g id="c2tag" transform="translate(960 150)">${chip('2  ·  moments balance', 460, 'url(#gA)')}</g>
    <g id="anyPt" opacity="0">${label(960, 250, 'about any point', '', 44, C.cDeep)}</g>
    <rect y="880" width="1920" height="200" fill="${C.paper2}"/>
    ${fulcrum(960, 690, 190)}
    <g id="c2Plank"><rect x="260" y="650" width="1400" height="40" rx="14" fill="url(#gWood)"/>
      <g transform="translate(540 538)"><rect x="-74" y="0" width="148" height="112" rx="14" fill="url(#gB)"/>${label(0, 70, '2 N', '', 38, '#fff')}</g>
      <g transform="translate(1240 556)"><rect x="-62" y="0" width="124" height="94" rx="14" fill="url(#gB)"/>${label(0, 62, '1 N', '', 34, '#fff')}</g>
      <g transform="translate(1520 556)"><rect x="-62" y="0" width="124" height="94" rx="14" fill="url(#gB)"/>${label(0, 62, '1 N', '', 34, '#fff')}</g></g>
    <g id="acw" opacity="0">${turnArc(960, 690, 760, 196, 168, C.a, 16)}${label(330, 400, 'anticlockwise', '', 46, C.a)}</g>
    <g id="cw" opacity="0">${turnArc(960, 690, 760, -16, 12, C.b, 16)}${label(1590, 400, 'clockwise', '', 46, C.b)}</g>
    <g id="sumM" opacity="0">${serif(960, 1010, 'Σ anticlockwise  =  Σ clockwise', '', 66, C.ink)}</g>
    <g id="noRot" opacity="0" transform="translate(960 460)">${chip('no rotation', 320, 'url(#gA)')}</g>
    <g id="pom" opacity="0" transform="translate(960 330) rotate(-3)">${stamp('PRINCIPLE OF MOMENTS', 900, C.cDeep, 66)}</g>`),

  rule: svg(`
    <g id="bq" opacity="0" transform="translate(960 160) rotate(-3)">${stamp('BOARD QUESTION', 760, C.a, 78)}</g>
    <g id="rig" opacity="0">
      <path d="M960 500 L1010 600 L910 600Z" fill="url(#gA)" stroke="${C.a}" stroke-width="6" stroke-linejoin="round"/>
      <rect x="840" y="600" width="240" height="22" rx="8" fill="url(#gA)"/>
      <g id="mr">${rule(480, 'id="mrTicks"')}
        <g id="w20" opacity="0">${hanger(cm(10), 500, 130, '20 gf', 'url(#gB)')}</g>
        <g id="w40" opacity="0"><g id="w40in">${hanger(cm(70), 500, 130, '40 gf', 'url(#gA)')}<g id="qm">${serif(cm(70), 860, '?', '', 90, C.a)}</g></g></g>
        <g id="d40" opacity="0">${dim(cm(10), cm(50), 400, '40 cm', C.b)}</g>
        <g id="dd" opacity="0">${dim(cm(50), cm(70), 400, 'd', C.a)}</g>
      </g>
      <circle id="pv" cx="960" cy="500" r="12" fill="${C.cream}" stroke="${C.a}" stroke-width="5"/>
      <g id="pvRing" opacity="0"><circle cx="960" cy="500" r="44" fill="none" stroke="${C.cDeep}" stroke-width="7"/></g>
    </g>
    <g id="card" opacity="0" transform="translate(960 0)">
      <g class="ln1" opacity="0">${label(0, 110, 'anticlockwise:  20 × 40 = 800 gf cm', '', 50, C.b)}</g>
      <g class="ln2" opacity="0">${label(0, 190, 'clockwise:  40 × d', '', 50, C.a)}</g>
      <g class="ln3" opacity="0">${label(0, 270, '40 d = 800   →   d = 20 cm', '', 54, C.ink)}</g>
    </g>
    <g id="ans" opacity="0" transform="translate(1520 960)">${chip('hang it at 70 cm', 400, C.cDeep)}</g>`),

  lab: svg(`
    <rect x="200" y="120" width="1520" height="34" rx="10" fill="url(#gA)"/>
    <g id="bals" opacity="0">${balance(500, 154, 'R₁')}${balance(1420, 154, 'R₂')}</g>
    <g id="labRule" opacity="0">${rule(504)}
      <line x1="500" y1="484" x2="500" y2="${154 + 330}" stroke="${C.ink}" stroke-width="5"/><line x1="1420" y1="484" x2="1420" y2="${154 + 330}" stroke="${C.ink}" stroke-width="5"/></g>
    <g id="slots" opacity="0"><line x1="820" y1="524" x2="820" y2="600" stroke="${C.ink}" stroke-width="4"/>
      ${[0, 1, 2].map(i => `<rect x="760" y="${600 + i * 34}" width="120" height="30" rx="8" fill="url(#gB)"/>`).join('')}
      ${label(820, 760, 'slotted weights', '', 36, C.b)}</g>
    <g id="sumR" opacity="0" transform="translate(960 870)">${chip('R₁ + R₂ = total weight', 560, 'url(#gA)')}</g>
    <g id="probe" opacity="0"><circle cx="0" cy="504" r="20" fill="url(#gC)" stroke="${C.ink}" stroke-width="5"/></g>
    <g id="anyMom" opacity="0" transform="translate(960 990)">${chip('moments balance about any point', 680, C.cDeep)}</g>`),

  units: svg(`
    <g id="ex" opacity="0" transform="translate(960 150) rotate(-3)">${stamp('EXAMINERS LIKE THIS', 820, C.b, 66)}</g>
    <g id="si" opacity="0" transform="translate(560 380)"><rect x="-300" y="-90" width="600" height="180" rx="30" fill="${C.cream}"/>${label(0, -24, 'SI unit', '', 38, C.a)}${serif(0, 56, 'newton metre', '', 68, C.a)}</g>
    <g id="cgs" opacity="0" transform="translate(1360 380)"><rect x="-300" y="-90" width="600" height="180" rx="30" fill="${C.cream}"/>${label(0, -24, 'CGS unit', '', 38, C.b)}${serif(0, 56, 'dyne centimetre', '', 68, C.b)}</g>
    <g id="conv" opacity="0"><text class="srf" x="960" y="700" font-size="112" fill="${C.ink}" text-anchor="middle">1 N m = 10<tspan dy="-46" font-size="64">7</tspan><tspan dy="46"> dyne cm</tspan></text></g>
    <g id="why" opacity="0">${label(960, 850, '1 N = 10⁵ dyne   ·   1 m = 10² cm   ·   10⁵ × 10² = 10⁷', '', 42, C.a)}</g>`),

  close: svg(`
    ${serif(960, 180, 'Remember', 'clT', 84, C.ink)}
    ${[['F = 0', 'no resultant force', 'no movement', C.b], ['ACW = CW', 'balanced moments', 'no turning', C.a]].map(([big, s1, s2, col], i) => `
      <g class="rc rc${i}" opacity="0" transform="translate(${240 + i * 500} 300)"><rect width="440" height="520" rx="34" fill="${C.cream}"/><rect width="440" height="18" rx="9" fill="${col}"/>
      ${serif(220, 250, big, '', 84, col)}${label(220, 360, s1, '', 34, C.ink)}${label(220, 410, s2, '', 34, col)}</g>`).join('')}
    <g class="rc rc2" opacity="0" transform="translate(1240 300)"><rect width="440" height="520" rx="34" fill="${C.cream}"/><rect width="440" height="18" rx="9" fill="${C.cDeep}"/>
      <path d="M40 330 Q220 370 400 330" fill="none" stroke="${C.ink}" stroke-width="5"/>${walker(220, 345, 0.62)}${pole(220, 238, 170)}
      ${label(220, 450, 'equilibrium', '', 40, C.cDeep)}</g>`),

  end: endCard('Next: practise the board questions for Force'),
};

// ---- beats ---------------------------------------------------------------------
const L = []; const add = (s) => L.push(s);
const cues = []; const cue = (t, sfx, db = -16) => cues.push({ t: +t.toFixed(2), sfx, db });
const show = (sel, t, d = 0.4) => add(`tl.to('${sel}',{opacity:1,duration:${d}},${t});`);
const hide = (sel, t, d = 0.4) => add(`tl.to('${sel}',{opacity:0,duration:${d}},${t});`);
const slam = (sel, t, ox, oy) => { add(`tl.to('${sel}',{opacity:1,duration:0.2},${t});tl.from('${sel}',{scale:1.6,transformOrigin:'${ox}px ${oy}px',duration:0.3,ease:'power4.in'},${t});`); cue(t + 0.28, 'stamp', -12); };
const rise = (sel, t, dy = 40) => { add(`tl.to('${sel}',{opacity:1,duration:0.4},${t});tl.from('${sel}',{y:${dy},duration:0.7,ease:'back.out(1.6)'},${t});`); cue(t, 'pop', -22); };

// rope: the walker arrives, stops, the pole wobbles, then settles level
add(`tl.from('#walk',{x:-520,duration:2.2,ease:'power2.out'},0.2);`); cue(0.4, 'creak', -24);
add(`tl.fromTo('#pole',{rotation:-5},{rotation:4,duration:1.6,ease:'sine.inOut'},${T('r01', 0.4)});tl.to('#pole',{rotation:-2,duration:1.6,ease:'sine.inOut'},${T('r01', 2.0)});`);
rise('#fW', T('r01', 5.7)); rise('#fR', T('r01', 7.6), -40);
add(`tl.to('#pole',{rotation:-7,duration:0.9,ease:'sine.inOut'},${T('r01', 9.25)});`); show('#tipL', T('r01', 9.3)); cue(T('r01', 9.3), 'creak', -20);
add(`tl.to('#pole',{rotation:7,duration:1.1,ease:'sine.inOut'},${T('r01', 10.85)});`); show('#tipR', T('r01', 10.9)); cue(T('r01', 10.9), 'creak', -20);
add(`tl.to('#pole',{rotation:0,duration:2.0,ease:'elastic.out(1,0.4)'},${T('r01', 13.1)});`); hide('#tipL', T('r01', 13.1)); hide('#tipR', T('r01', 13.1)); cue(T('r01', 13.2), 'settle', -16);
rise('#cancelChip', T('r01', 13.6));
slam('#eqWord', T('r02', 1.95), 960, 170);
// title: the balance settles
add(`tl.fromTo('#tBeam',{rotation:-8},{rotation:0,duration:3.2,ease:'elastic.out(1,0.35)'},${S.title.a + 0.2});`); cue(S.title.a + 0.3, 'settle', -18);
add(`tl.from('#s-title .t1',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 0)});tl.from('#s-title .t2',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 1.7)});tl.from('#s-title .t3',{opacity:0,duration:0.6},${T('r03', 2.4)});`);
cue(T('r03', 0.1), 'chime', -18);
// kinds
add(`tl.from('#s-kinds .kTop',{y:40,opacity:0,duration:0.6},${T('r04', 0.1)});`);
rise('#kStatic', T('r04', 0.3)); show('#s-kinds .kL', T('r04', 1.9), 0.5);
rise('#kDyn', T('r04', 3.55));
add(`tl.fromTo('#car',{x:0},{x:300,duration:${(S.kinds.b - T('r04', 3.8)).toFixed(2)},ease:'none'},${T('r04', 3.8)});`);
add(`tl.fromTo('#fan',{rotation:0},{rotation:${360 * 4},duration:${(S.kinds.b - T('r04', 6.1)).toFixed(2)},ease:'none'},${T('r04', 6.1)});`); cue(T('r04', 6.1), 'whoosh', -24);
show('#s-kinds .kR', T('r04', 11.05), 0.5); cue(T('r04', 11.1), 'tick', -20);
// condition 1
add(`tl.from('#s-cond1 .c1Top',{y:40,opacity:0,duration:0.6},${T('r05', 0.1)});`);
rise('#n1', T('r05', 1.0)); rise('#n2', T('r05', 1.4));
show('#blk', T('r05', 3.3), 0.5); add(`tl.from('#blk',{scale:0.85,transformOrigin:'960px 630px',duration:0.6,ease:'back.out(1.8)'},${T('r05', 3.3)});`); cue(T('r05', 3.4), 'tok', -16);
show('#sumF', T('r05', 4.0), 0.5);
rise('#noMove', T('r05', 6.2));
// condition 2
show('#anyPt', T('r06', 1.3), 0.5);
add(`tl.fromTo('#c2Plank',{rotation:-4},{rotation:0,duration:2.6,ease:'elastic.out(1,0.4)'},${S.cond2.a + 0.2});`);
show('#acw', T('r06', 3.0), 0.5); cue(T('r06', 3.0), 'tick', -20);
show('#cw', T('r06', 5.6), 0.5); cue(T('r06', 5.6), 'tick', -20);
show('#sumM', T('r06', 6.4), 0.5);
rise('#noRot', T('r06', 7.75));
hide('#noRot', T('r06', 9.7), 0.3); hide('#anyPt', T('r06', 9.7), 0.3); slam('#pom', T('r06', 11.0), 960, 330);
// metre-rule board question and its working
slam('#bq', T('r07', 0.1), 960, 160);
hide('#bq', T('r07', 2.0)); show('#rig', T('r07', 2.15), 0.6); add(`tl.from('#rig',{y:40,duration:0.8,ease:'power3.out'},${T('r07', 2.15)});`);
show('#w20', T('r07', 6.6), 0.3); add(`tl.from('#w20',{y:-200,duration:0.6,ease:'bounce.out'},${T('r07', 6.6)});`); cue(T('r07', 7.1), 'tok', -12);
add(`tl.to('#mr',{rotation:-6,duration:1.2,ease:'power2.out'},${T('r07', 7.2)});tl.to('#w20',{rotation:6,duration:1.2,ease:'power2.out'},${T('r07', 7.2)});tl.to('#w40',{rotation:6,duration:0.01},${T('r07', 7.2)});`); cue(T('r07', 7.3), 'groan', -20);
show('#w40', T('r07', 10.45), 0.4); add(`tl.fromTo('#w40in',{x:120},{x:-80,duration:1.6,ease:'sine.inOut',yoyo:true,repeat:1},${T('r07', 10.6)});`);
add(`tl.to('#pvRing',{opacity:1,duration:0.2},${T('r08', 0.3)});tl.fromTo('#pvRing',{scale:0.5},{scale:1.3,opacity:0,duration:1.2,ease:'power2.out'},${T('r08', 0.35)});`); cue(T('r08', 0.35), 'chime', -20);
show('#card', T('r08', 2.3), 0.01);
show('#d40', T('r08', 2.45), 0.5); cue(T('r08', 2.5), 'tick', -20);
show('#card .ln1', T('r08', 5.5), 0.5); add(`tl.from('#card .ln1',{y:20,duration:0.5},${T('r08', 5.5)});`);
show('#dd', T('r08', 11.4), 0.5); show('#card .ln2', T('r08', 11.45), 0.5); add(`tl.from('#card .ln2',{y:20,duration:0.5},${T('r08', 11.45)});`);
show('#card .ln3', T('r08', 14.5), 0.5); add(`tl.from('#card .ln3',{y:20,duration:0.5},${T('r08', 14.5)});`); cue(T('r08', 16.6), 'pop', -18);
hide('#qm', T('r08', 17.9), 0.3);
add(`tl.to('#mr',{rotation:0,duration:2.2,ease:'elastic.out(1,0.4)'},${T('r08', 18.0)});tl.to('#w20',{rotation:0,duration:2.2,ease:'elastic.out(1,0.4)'},${T('r08', 18.0)});tl.to('#w40',{rotation:0,duration:2.2,ease:'elastic.out(1,0.4)'},${T('r08', 18.0)});`); cue(T('r08', 18.0), 'settle', -14);
rise('#ans', T('r08', 18.4));
// lab check
show('#bals', T('r09', 2.3), 0.5); add(`tl.from('#bals',{y:-120,duration:0.8,ease:'power3.out'},${T('r09', 2.3)});`); cue(T('r09', 2.4), 'ratchet', -22);
show('#labRule', T('r09', 3.4), 0.5);
show('#slots', T('r09', 5.2), 0.3); add(`tl.from('#slots',{y:-160,duration:0.6,ease:'bounce.out'},${T('r09', 5.2)});`); cue(T('r09', 5.6), 'tok', -14);
rise('#sumR', T('r09', 6.75));
show('#probe', T('r09', 9.5), 0.3); add(`tl.fromTo('#probe',{x:${cm(15)}},{x:${cm(85)},duration:2.6,ease:'sine.inOut'},${T('r09', 9.5)});`);
rise('#anyMom', T('r09', 9.6));
// units
slam('#ex', T('r10', 0.2), 960, 150);
rise('#si', T('r10', 2.6)); rise('#cgs', T('r10', 5.7));
show('#conv', T('r10', 8.4), 0.5); add(`tl.from('#conv',{y:30,duration:0.6,ease:'power3.out'},${T('r10', 8.4)});`); cue(T('r10', 8.5), 'chime', -18);
show('#why', T('r10', 11.0), 0.6);
// close
add(`tl.from('#s-close .clT',{y:40,opacity:0,duration:0.6},${T('r11', 0.2)});`);
[0.93, 3.7, 6.05].forEach((r, i) => rise(`#s-close .rc${i}`, T('r11', r), 60));
cue(S.end.a + 0.3, 'endbell', -14);

const ORIG = { w20: `${cm(10)} 500`, w40: `${cm(70)} 500`, pole: `960 ${RopeY - 175}`, tBeam: '1480 554', fan: '1390 440', c2Plank: '960 670', mr: '960 500', pvRing: '960 500' };
const n = page({ title: 'Equilibrium and the principle of moments', C, sceneDefs, scenes, lines: L, TOTAL, S, ORIG, camLeft: ['rope', 'rule'] });
writeFileSync('../audio/cues.json', JSON.stringify(cues.sort((p, q) => p.t - q.t)));
console.log('total', TOTAL, 'end card', END_CARD, 'lines', n, 'cues', cues.length);
