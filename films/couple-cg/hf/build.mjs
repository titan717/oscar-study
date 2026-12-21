// Handcrafted composition builder for "Couple, centre of gravity and circular motion".
// Film 2 of the Force chapter. Inks: plum (structure), teal (forces), saffron (highlights).
// Every scene is hand-drawn SVG; beats sit on the narration's own pauses.
import { writeFileSync } from 'node:fs';
import { clock, kit, page, endCard } from '../../tools/kit.mjs';

const order = ['r01', 'r02', 'r03', 'r04', 'r05', 'r06', 'r07', 'r08', 'r09', 'r10', 'r11', 'r12', 'r13'];
const { T, S, sceneDefs, TOTAL, END_CARD } = clock({
  order,
  gapAfter: { r02: 1.0, r03: 0.8, r06: 0.9, r08: 0.6, r09: 0.9, r11: 0.6, r12: 0.6 },
  scenes: [['wheel', 'r01'], ['title', 'r03'], ['cancel', 'r04'], ['arm', 'r05'], ['uses', 'r06'], ['cg', 'r07', 0.3],
    ['rod', 'r08'], ['ring', 'r09'], ['circle', 'r10', 0.3], ['string', 'r11'], ['fake', 'r12'], ['close', 'r13']],
});

const C = { paper: '#F4ECE0', paper2: '#EADFCC', cream: '#FCF7EE', ink: '#2A1F33',
  a: '#4B2E55', a2: '#6A4677', b: '#2A7F7A', b2: '#3FA39C', c: '#F2A541', c2: '#F7C377', cDeep: '#B9741A', skin: '#F2C9A0' };
const { arrow, shadow, label, serif, turnArc, kid, stamp, chip, svg } = kit(C);

// ---- parts -------------------------------------------------------------------
const hand = (x, y) => `<g transform="translate(${x} ${y})"><circle r="46" fill="${C.skin}"/><path d="M-30 -18 Q-10 -36 22 -30" stroke="#D9A97E" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-20 22 Q6 34 30 16" stroke="#D9A97E" stroke-width="6" fill="none" stroke-linecap="round"/></g>`;
const dashV = (x, y0, y1, color = C.b, cls = '') => `<line class="${cls}" x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${color}" stroke-width="6" stroke-dasharray="16 14" stroke-linecap="round"/>`;
const stone = (x, y, r = 36) => `<g>${shadow(x + 6, y + 10, r + 6, r * 0.7)}<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gStone)"/><path d="M${x - r * 0.5} ${y - r * 0.35} Q${x - r * 0.1} ${y - r * 0.7} ${x + r * 0.35} ${y - r * 0.45}" stroke="#fff" stroke-opacity=".4" stroke-width="7" fill="none" stroke-linecap="round"/></g>`;
// a phantom (not real) arrow: outline only
const phantom = (L, w = 44) => { const h = w * 1.9, s = L - h * 0.9;
  return `<path d="M0 ${-w / 2} L${s} ${-w / 2} L${s} ${-h / 2} L${L} 0 L${s} ${h / 2} L${s} ${w / 2} L0 ${w / 2}Z" fill="${C.cream}" fill-opacity=".6" stroke="${C.a}" stroke-width="6" stroke-dasharray="14 12" stroke-linejoin="round"/>`; };
const dim = (x0, x1, y, txt, color = C.a, size = 56) => `<line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}" stroke="${color}" stroke-width="7" marker-start="url(#hd)" marker-end="url(#hd)"/>
  <line x1="${x0}" y1="${y - 30}" x2="${x0}" y2="${y + 30}" stroke="${color}" stroke-width="5"/><line x1="${x1}" y1="${y - 30}" x2="${x1}" y2="${y + 30}" stroke="${color}" stroke-width="5"/>
  ${txt ? `<rect x="${(x0 + x1) / 2 - 70}" y="${y - 44}" width="140" height="80" rx="16" fill="${C.paper}"/>${label((x0 + x1) / 2, y + 18, txt, '', size, color)}` : ''}`;

// steering wheel, centred at 960,560
const WX = 960, WY = 560, WR = 300;
const spokes = [90, 210, 330].map(a => { const r = a * Math.PI / 180;
  return `<line x1="${WX}" y1="${WY}" x2="${WX + Math.cos(r) * WR}" y2="${WY + Math.sin(r) * WR}" stroke="url(#gA)" stroke-width="46" stroke-linecap="round"/>`; }).join('');

// geometry shared by the whirling scenes
const OX = 960, OY = 560, OR = 320;
const orbitParts = (id, extra = '') => `
  <circle cx="${OX}" cy="${OY}" r="${OR}" fill="none" stroke="${C.a}" stroke-opacity=".25" stroke-width="5" stroke-dasharray="4 18" stroke-linecap="round"/>
  <g id="${id}">
    <line x1="${OX}" y1="${OY}" x2="${OX}" y2="${OY - OR + 34}" stroke="${C.a}" stroke-width="7" stroke-linecap="round"/>
    ${extra}
    ${stone(OX, OY - OR)}
  </g>
  <circle cx="${OX}" cy="${OY}" r="40" fill="url(#gC)" stroke="${C.a}" stroke-width="8"/>`;

// centre-of-gravity blob: tiny weights on a grid inside it
const blobPts = [];
for (let x = 700; x <= 1260; x += 80) for (let y = 460; y <= 680; y += 66)
  if (((x - 975) / 300) ** 2 + ((y - 565) / 150) ** 2 < 0.92) blobPts.push([x, y]);

// metre rule, 0 cm at x=260, 100 cm at x=1660
const RX0 = 260, RX1 = 1660, RY = 560, cm = (v) => RX0 + (RX1 - RX0) * v / 100;
const ticks = Array.from({ length: 101 }, (_, i) => { const x = cm(i), h = i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 10;
  return `<line x1="${x}" y1="${RY - 20}" x2="${x}" y2="${RY - 20 + h}" stroke="${C.ink}" stroke-opacity=".75" stroke-width="${i % 10 === 0 ? 3 : 2}"/>${i % 10 === 0 && i > 0 && i < 100 ? `<text class="lbl" x="${x}" y="${RY + 16}" font-size="16" fill="${C.ink}" text-anchor="middle">${i}</text>` : ''}`; }).join('');

// everyday couples: icons centred on each card
const tapIcon = (cx, cy) => `<g id="ic0">${[0, 90, 180, 270].map(a => `<ellipse cx="${cx}" cy="${cy - 92}" rx="40" ry="78" fill="url(#gC)" stroke="${C.a}" stroke-width="6" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}
  <circle cx="${cx}" cy="${cy}" r="52" fill="url(#gSteel)" stroke="${C.a}" stroke-width="6"/><circle cx="${cx}" cy="${cy}" r="16" fill="${C.b}"/></g>`;
const keyIcon = (cx, cy) => `<g id="ic1"><path d="M${cx} ${cy} C${cx - 40} ${cy - 160} ${cx - 170} ${cy - 120} ${cx - 150} ${cy - 30} C${cx - 140} ${cy + 20} ${cx - 60} ${cy + 20} ${cx} ${cy}Z" fill="url(#gA)"/>
  <path d="M${cx} ${cy} C${cx + 40} ${cy + 160} ${cx + 170} ${cy + 120} ${cx + 150} ${cy + 30} C${cx + 140} ${cy - 20} ${cx + 60} ${cy - 20} ${cx} ${cy}Z" fill="url(#gA)"/>
  <path d="M${cx - 130} ${cy - 60} Q${cx - 110} ${cy - 100} ${cx - 70} ${cy - 96}" stroke="#fff" stroke-opacity=".3" stroke-width="8" fill="none" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="34" fill="url(#gC)" stroke="${C.a}" stroke-width="6"/></g>`;
const jarIcon = (cx, cy) => `<g id="ic2"><circle cx="${cx}" cy="${cy}" r="140" fill="url(#gB)"/>
  ${Array.from({ length: 36 }, (_, i) => { const a = i * 10 * Math.PI / 180; return `<line x1="${cx + Math.cos(a) * 124}" y1="${cy + Math.sin(a) * 124}" x2="${cx + Math.cos(a) * 140}" y2="${cy + Math.sin(a) * 140}" stroke="${C.a}" stroke-opacity=".5" stroke-width="5"/>`; }).join('')}
  <circle cx="${cx}" cy="${cy}" r="96" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="10"/>
  <path d="M${cx - 60} ${cy - 70} Q${cx - 20} ${cy - 96} ${cx + 30} ${cy - 88}" stroke="#fff" stroke-opacity=".45" stroke-width="10" fill="none" stroke-linecap="round"/></g>`;
// small twin arrows of a couple, either side of a centre
const twin = (cx, cy, off) => `<g transform="translate(${cx - off} ${cy + 70}) rotate(-90)">${arrow(140, 'url(#gB)', 26)}</g><g transform="translate(${cx + off} ${cy - 70}) rotate(90)">${arrow(140, 'url(#gB)', 26)}</g>`;

// ---- scenes --------------------------------------------------------------------
const scenes = {
  wheel: svg(`
    <rect width="1920" height="1080" fill="${C.paper}"/>
    <path d="M0 900 Q960 800 1920 900 L1920 1080 L0 1080Z" fill="${C.paper2}"/>
    ${shadow(WX, WY + 360, 360, 30)}
    <g id="wheelG">
      <circle cx="${WX}" cy="${WY}" r="${WR}" fill="none" stroke="url(#gA)" stroke-width="58"/>
      <path d="M${WX - WR + 10} ${WY - 40} A${WR} ${WR} 0 0 1 ${WX - 60} ${WY - WR + 6}" stroke="#fff" stroke-opacity=".28" stroke-width="10" fill="none" stroke-linecap="round"/>
      ${spokes}
      <circle cx="${WX}" cy="${WY}" r="92" fill="url(#gC)" stroke="${C.a}" stroke-width="9"/>
      <circle cx="${WX}" cy="${WY}" r="30" fill="${C.a}" opacity=".8"/>
      ${hand(WX - WR, WY)}${hand(WX + WR, WY)}
      <g id="wLoaL" opacity="0">${dashV(WX - WR, 160, 960)}</g><g id="wLoaR" opacity="0">${dashV(WX + WR, 160, 960)}</g>
      <g id="wUp" opacity="0"><g transform="translate(${WX - WR} 820) rotate(-90)">${arrow(210)}</g></g>
      <g id="wDn" opacity="0"><g transform="translate(${WX + WR} 300) rotate(90)">${arrow(210)}</g></g>
      <g id="wF1" opacity="0">${serif(WX - WR - 90, 760, 'F', '', 96, C.b)}</g><g id="wF2" opacity="0">${serif(WX + WR + 90, 420, 'F', '', 96, C.b)}</g>
    </g>
    <g id="wStay" opacity="0"><circle cx="${WX}" cy="${WY}" r="130" fill="none" stroke="${C.cDeep}" stroke-width="8" stroke-dasharray="6 14" stroke-linecap="round"/>
      <g transform="translate(1340 170)"><rect x="-230" y="-52" width="460" height="104" rx="52" fill="${C.cream}"/>${label(0, 16, 'centre stays put', '', 44, C.cDeep)}</g>
      <path d="M1180 230 Q1090 320 1050 450" fill="none" stroke="${C.cDeep}" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/></g>
    <g id="wChips">
      <g class="ch0" opacity="0" transform="translate(600 975)">${chip('equal', 220, 'url(#gB)')}</g>
      <g class="ch1" opacity="0" transform="translate(900 975)">${chip('opposite', 280, 'url(#gB)')}</g>
      <g class="ch2" opacity="0" transform="translate(1290 975)">${chip('not along one line', 420, 'url(#gA)')}</g>
    </g>
    <g id="wStamp" opacity="0" transform="translate(960 130) rotate(-4)">${stamp('COUPLE', 520, C.cDeep, 96)}</g>`),

  title: svg(`
    <g id="tOrbit"><circle cx="1520" cy="470" r="190" fill="none" stroke="${C.a}" stroke-opacity=".3" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/>
      <circle cx="1520" cy="470" r="22" fill="url(#gC)" stroke="${C.a}" stroke-width="6"/>
      <g id="tStone"><line x1="1520" y1="470" x2="1520" y2="300" stroke="${C.a}" stroke-width="6" stroke-linecap="round"/>${stone(1520, 280, 30)}</g></g>
    ${serif(170, 380, 'Couple,', 't1', 124, C.a, 'start')}
    ${serif(170, 520, 'centre of gravity', 't2', 124, C.b, 'start')}
    ${serif(170, 660, 'and circular motion', 't3', 124, C.ink, 'start')}
    ${label(176, 780, 'PHYSICS · FORCE · LESSON 2', 't4', 34, C.a, 'start')}`),

  cancel: svg(`
    ${serif(960, 170, 'A couple only rotates', 'cTop', 84, C.ink)}
    ${shadow(966, 760, 220, 26)}<g id="disc"><circle cx="960" cy="520" r="200" fill="url(#gA)"/>
      ${[0, 60, 120].map(a => `<rect x="780" y="508" width="360" height="24" rx="12" fill="#fff" fill-opacity=".12" transform="rotate(${a} 960 520)"/>`).join('')}
      <circle cx="960" cy="520" r="26" fill="${C.cream}"/></g>
    <g id="cUp"><g transform="translate(760 690) rotate(-90)">${arrow(260)}</g></g>
    <g id="cDn"><g transform="translate(1160 350) rotate(90)">${arrow(260)}</g></g>
    <g id="cArcs" opacity="0">${turnArc(960, 520, 300, 160, 205, C.cDeep, 16)}${turnArc(960, 520, 300, -20, 25, C.cDeep, 16)}</g>
    <g id="cNet" opacity="0" transform="translate(960 930)">${chip('net force = 0  ·  no sliding', 620, 'url(#gB)')}</g>
    <g id="cAdd" opacity="0" transform="translate(960 930)">${chip('turning effects add up', 560, C.cDeep)}</g>`),

  arm: svg(`
    ${dashV(700, 200, 640, C.b)}${dashV(1220, 200, 640, C.b)}
    <g id="aUp" opacity="0"><g transform="translate(700 580) rotate(-90)">${arrow(270)}</g></g>
    <g id="aDn" opacity="0"><g transform="translate(1220 310) rotate(90)">${arrow(270)}</g></g>
    <g id="aF" opacity="0">${serif(620, 420, 'F', '', 96, C.b)}${serif(1300, 470, 'F', '', 96, C.b)}</g>
    <g id="aD" opacity="0">${dim(700, 1220, 640, 'd')}</g>
    <g id="aChip" opacity="0" transform="translate(960 740)">${chip('arm of the couple', 420, 'url(#gA)')}</g>
    <g id="aFm">${serif(1090, 920, 'Moment of couple', 'fm0', 92, C.ink, 'end')}${serif(1150, 920, '=', 'fm1', 92, C.a)}
      ${serif(1210, 920, 'F', 'fm2', 92, C.b, 'start')}${serif(1300, 920, '×', 'fm3', 92, C.a, 'start')}${serif(1390, 920, 'd', 'fm4', 92, C.a, 'start')}</g>`),

  uses: svg(`
    ${serif(960, 180, 'You use couples all day', 'uTop', 84, C.ink)}
    ${[['tap', tapIcon], ['clock key', keyIcon], ['jar lid', jarIcon]].map(([name, icon], i) => { const cx = 460 + i * 500, cy = 540;
      return `<g class="uc${i}" opacity="0"><rect x="${cx - 220}" y="290" width="440" height="560" rx="34" fill="${C.cream}"/><rect x="${cx - 220}" y="290" width="440" height="16" rx="8" fill="${[C.c, C.a, C.b][i]}"/>
        ${icon(cx, cy)}<g class="tw${i}" opacity="0">${twin(cx, cy, 175)}</g>${label(cx, 800, name, '', 48, C.a)}</g>`; }).join('')}`),

  cg: svg(`
    <g id="cgQ" opacity="0">${serif(960, 180, 'Where does the weight act?', '', 84, C.ink)}</g>
    ${shadow(975, 770, 330, 28)}
    <path id="blob" d="M640 560 Q620 420 780 400 Q900 380 1010 420 Q1150 380 1260 450 Q1330 520 1290 620 Q1240 720 1080 710 Q960 700 860 730 Q680 740 640 560Z" fill="url(#gB)"/>
    <path d="M700 470 Q760 420 860 420" stroke="#fff" stroke-opacity=".3" stroke-width="12" fill="none" stroke-linecap="round"/>
    <g id="tiny">${blobPts.map(([x, y]) => `<g class="tn" transform="translate(${x} ${y - 22}) rotate(90)">${arrow(48, C.a, 10)}</g>`).join('')}</g>
    <g id="W" opacity="0"><g transform="translate(970 565) rotate(90)">${arrow(300, 'url(#gA)', 46)}</g>${serif(1040, 840, 'W', '', 80, C.a, 'start')}</g>
    <g id="G" opacity="0"><circle cx="970" cy="565" r="26" fill="url(#gC)" stroke="${C.a}" stroke-width="8"/></g>
    <g id="Gring" opacity="0"><circle cx="970" cy="565" r="60" fill="none" stroke="${C.cDeep}" stroke-width="7"/></g>
    <g id="cgName" opacity="0"><path d="M1000 540 Q1200 360 1360 330" fill="none" stroke="${C.cDeep}" stroke-width="6" stroke-dasharray="2 14" stroke-linecap="round"/>
      <g transform="translate(1530 320)">${chip('centre of gravity', 440, C.cDeep)}</g></g>`),

  rod: svg(`
    <rect y="940" width="1920" height="140" fill="${C.paper2}"/>
    <g id="rule">
      ${shadow(960, RY + 56, 720, 16)}
      <rect x="${RX0}" y="${RY - 20}" width="${RX1 - RX0}" height="40" rx="6" fill="url(#gWood)"/>
      <rect x="${RX0 + 10}" y="${RY - 14}" width="${RX1 - RX0 - 20}" height="6" rx="3" fill="#fff" opacity=".3"/>
      <g id="ticks" opacity="0">${ticks}</g>
      <g id="rG" opacity="0"><circle cx="960" cy="${RY}" r="16" fill="url(#gC)" stroke="${C.a}" stroke-width="6"/></g>
    </g>
    <g id="halves" opacity="0">${dim(RX0, 960, 440, 'L/2', C.a, 46)}${dim(960, RX1, 440, 'L/2', C.a, 46)}</g>
    <g id="rodWord" opacity="0">${serif(960, 250, 'Exactly in the middle', '', 80, C.ink)}</g>
    <g id="finger" opacity="0"><path d="M915 1080 L915 640 Q915 ${RY + 22} 960 ${RY + 22} Q1005 ${RY + 22} 1005 640 L1005 1080Z" fill="${C.skin}"/>
      <path d="M932 630 Q960 600 988 630 L988 660 Q960 670 932 660Z" fill="#F8E0CB"/></g>
    <g id="mark50" opacity="0" transform="translate(960 380)">${chip('50 cm mark', 340, 'url(#gA)')}</g>`),

  ring: svg(`
    <g id="board" opacity="0" transform="translate(960 150) rotate(-3)">${stamp('BOARD QUESTION', 760, C.a, 78)}</g>
    ${shadow(960, 860, 260, 26)}
    <g id="ringG" opacity="0"><circle cx="960" cy="580" r="230" fill="none" stroke="url(#gB)" stroke-width="72"/>
      <path d="M760 470 A230 230 0 0 1 900 360" stroke="#fff" stroke-opacity=".3" stroke-width="12" fill="none" stroke-linecap="round"/></g>
    <g id="ringX" opacity="0"><line x1="690" y1="580" x2="1230" y2="580" stroke="${C.a}" stroke-width="5" stroke-dasharray="14 12"/><line x1="960" y1="310" x2="960" y2="850" stroke="${C.a}" stroke-width="5" stroke-dasharray="14 12"/>
      <circle cx="960" cy="580" r="22" fill="url(#gC)" stroke="${C.a}" stroke-width="7"/>${serif(1000, 550, 'G', '', 64, C.a, 'start')}</g>
    <g id="empty" opacity="0"><circle cx="960" cy="580" r="96" fill="none" stroke="${C.cDeep}" stroke-width="7" stroke-dasharray="4 14" stroke-linecap="round"/>
      ${label(960, 960, 'G lies where there is no material at all', '', 48, C.cDeep)}</g>`),

  circle: svg(`
    ${orbitParts('orbA', `<g id="vel" opacity="0" transform="translate(${OX} ${OY - OR})">${arrow(190, 'url(#gB)', 34)}</g>`)}
    <g id="ghosts" opacity="0">${[[OX, OY - OR, 0], [OX + OR, OY, 90], [OX, OY + OR, 180], [OX - OR, OY, -90]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})" opacity=".45">${arrow(150, 'url(#gB)', 26)}</g>`).join('')}</g>
    <g class="k0" opacity="0" transform="translate(320 330)">${chip('speed: constant', 400, 'url(#gA)')}</g>
    <g class="k1" opacity="0" transform="translate(320 450)">${chip('direction: changing', 400, 'url(#gB)')}</g>
    <g class="k2" opacity="0" transform="translate(320 570)">${chip('velocity: changing', 400, C.cDeep)}</g>
    <g id="accel" opacity="0" transform="translate(1610 560) rotate(-6)">${stamp('ACCELERATED', 540, C.a, 72)}</g>`),

  string: svg(`
    <g id="sQ" opacity="0">${serif(960, 120, 'What pulls it off a straight path?', '', 70, C.ink)}</g>
    ${orbitParts('orbB', `<line id="sHi" opacity="0" x1="${OX}" y1="${OY - 44}" x2="${OX}" y2="${OY - OR + 40}" stroke="${C.c}" stroke-width="16" stroke-linecap="round"/>
      <g id="inward" opacity="0" transform="translate(${OX} ${OY - OR + 46}) rotate(90)">${arrow(200, 'url(#gB)', 34)}</g>`)}
    <g id="cp" opacity="0"><g transform="translate(320 520)">${chip('centripetal force', 400, 'url(#gB)')}</g>${label(320, 620, 'towards the centre', '', 40, C.b)}</g>
    <g id="slack" opacity="0"><path d="M${OX} ${OY} Q${OX - 30} ${OY - 140} ${OX + 10} ${OY - OR + 60}" fill="none" stroke="${C.a}" stroke-width="7" stroke-linecap="round"/></g>
    <g id="free" opacity="0">${stone(OX, OY - OR)}</g>
    <g id="tan" opacity="0"><line x1="640" y1="${OY - OR}" x2="1900" y2="${OY - OR}" stroke="${C.cDeep}" stroke-width="6" stroke-dasharray="16 14" stroke-linecap="round"/>
      <path d="M${OX - 26} ${OY - OR} L${OX - 26} ${OY - OR + 26} L${OX} ${OY - OR + 26}" fill="none" stroke="${C.a}" stroke-width="5"/>
      ${label(1560, OY - OR - 40, 'along the tangent', '', 46, C.cDeep)}</g>`),

  fake: svg(`
    ${shadow(760, 900, 300, 30)}
    <g id="mgr"><circle cx="760" cy="600" r="280" fill="url(#gA)"/>
      ${[0, 45, 90, 135].map(a => `<rect x="490" y="592" width="540" height="16" rx="8" fill="#fff" fill-opacity=".14" transform="rotate(${a} 760 600)"/>`).join('')}
      <circle cx="760" cy="600" r="44" fill="url(#gC)" stroke="${C.a}" stroke-width="8"/>
      <circle cx="760" cy="360" r="38" fill="${C.skin}"/><path d="M724 352 Q740 318 772 322 Q796 328 798 356 Q780 340 760 342 Q740 342 724 352Z" fill="${C.ink}"/>
      <g id="cf" opacity="0"><g transform="translate(760 306) rotate(-90)">${phantom(200)}</g></g>
      <g id="cfX" opacity="0"><path d="M700 140 L820 260 M820 140 L700 260" stroke="${C.cDeep}" stroke-width="18" stroke-linecap="round"/></g>
    </g>
    <g id="cfName" opacity="0">${label(1420, 300, 'centrifugal force?', '', 54, C.a)}</g>
    <g id="notReal" opacity="0" transform="translate(1440 480) rotate(-5)">${stamp('NOT A REAL FORCE', 760, C.cDeep, 66)}</g>
    <g id="frame" opacity="0">${label(1440, 680, 'felt only by someone', '', 46, C.a)}${label(1440, 740, 'inside the rotating frame', '', 46, C.a)}</g>`),

  close: svg(`
    ${serif(960, 180, 'Remember three things', 'clT', 84, C.ink)}
    ${[['couple', 'turns a body, never moves it along', C.b, 88], ['G', 'where the whole weight acts', C.a, 120], ['v changes', 'constant speed in a circle', C.cDeep, 80]].map(([big, small, col, size], i) => `
      <g class="rc rc${i}" opacity="0" transform="translate(${240 + i * 500} 300)"><rect width="440" height="520" rx="34" fill="${C.cream}"/><rect width="440" height="18" rx="9" fill="${col}"/>
      ${serif(220, 260, big, '', size, col)}${label(220, 370, small.length > 24 ? small.split(', ')[0] + (small.includes(', ') ? ',' : '') : small, '', 32, C.ink)}${small.includes(', ') ? label(220, 414, small.split(', ')[1], '', 32, C.ink) : ''}</g>`).join('')}`),

  end: endCard('Next: equilibrium and the principle of moments'),
};

// ---- beats ---------------------------------------------------------------------
const L = []; const add = (s) => L.push(s);
const cues = []; const cue = (t, sfx, db = -16, extra = {}) => cues.push({ t: +t.toFixed(2), sfx, db, ...extra });
const show = (sel, t, d = 0.4) => add(`tl.to('${sel}',{opacity:1,duration:${d}},${t});`);
const hide = (sel, t, d = 0.4) => add(`tl.to('${sel}',{opacity:0,duration:${d}},${t});`);
const slam = (sel, t, ox, oy) => { add(`tl.to('${sel}',{opacity:1,duration:0.2},${t});tl.from('${sel}',{scale:1.6,transformOrigin:'${ox}px ${oy}px',duration:0.3,ease:'power4.in'},${t});`); cue(t + 0.28, 'stamp', -12); };
const rise = (sel, t, dy = 60) => { add(`tl.to('${sel}',{opacity:1,duration:0.4},${t});tl.from('${sel}',{y:${dy},duration:0.7,ease:'back.out(1.6)'},${t});`); cue(t, 'pop', -22); };

// wheel
show('#wUp', T('r01', 3.2), 0.3); add(`tl.from('#wUp',{y:120,duration:0.7,ease:'power3.out'},${T('r01', 3.2)});`); cue(T('r01', 3.3), 'whoosh', -22);
show('#wDn', T('r01', 5.05), 0.3); add(`tl.from('#wDn',{y:-120,duration:0.7,ease:'power3.out'},${T('r01', 5.05)});`); cue(T('r01', 5.15), 'whoosh', -22);
add(`tl.to('#wheelG',{rotation:90,duration:1.9,ease:'power2.inOut'},${T('r01', 7.0)});`); cue(T('r01', 7.1), 'ratchet', -18);
show('#wStay', T('r01', 10.3), 0.5); hide('#wStay', T('r01', 12.2), 0.3);
add(`tl.to('#wheelG',{rotation:360,duration:1.4,ease:'power2.inOut'},${T('r01', 12.35)});`); cue(T('r01', 12.4), 'swing', -14);
add(`tl.to(['#wUp','#wDn'],{scale:1.12,duration:0.25,yoyo:true,repeat:1,ease:'sine.inOut'},${T('r02', 0.35)});`);
show('#wF1', T('r02', 1.8)); show('#wF2', T('r02', 1.8)); rise('#wChips .ch0', T('r02', 1.8), 30);
rise('#wChips .ch1', T('r02', 3.45), 30);
show('#wLoaL', T('r02', 5.0), 0.6); show('#wLoaR', T('r02', 5.0), 0.6); rise('#wChips .ch2', T('r02', 5.0), 30);
slam('#wStamp', T('r02', 9.15), 960, 130);
// title
add(`tl.fromTo('#tStone',{rotation:0},{rotation:${360 * 2},duration:${(S.title.b - S.title.a + 0.4).toFixed(2)},ease:'none'},${S.title.a});`);
add(`tl.from('#s-title .t1',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 0.25)});tl.from('#s-title .t2',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 1.4)});tl.from('#s-title .t3',{y:60,opacity:0,duration:0.6,ease:'power3.out'},${T('r03', 3.05)});tl.from('#s-title .t4',{opacity:0,duration:0.6},${T('r03', 3.6)});`);
cue(T('r03', 0.2), 'chime', -18);
// cancel
add(`tl.from('#s-cancel .cTop',{y:40,opacity:0,duration:0.6},${T('r04', 0.1)});tl.to('#disc',{rotation:110,duration:2.8,ease:'power2.inOut'},${T('r04', 0.3)});`); cue(T('r04', 0.4), 'ratchet', -20);
add(`tl.to('#disc',{opacity:0.25,duration:0.5},${T('r04', 3.0)});tl.to('#cUp',{x:200,duration:0.9,ease:'power2.inOut'},${T('r04', 3.05)});tl.to('#cDn',{x:-200,duration:0.9,ease:'power2.inOut'},${T('r04', 3.05)});`); cue(T('r04', 3.1), 'shuffle', -20);
rise('#cNet', T('r04', 4.45), 30);
add(`tl.to(['#cUp','#cDn'],{x:0,duration:0.8,ease:'power2.inOut'},${T('r04', 6.3)});tl.to('#disc',{opacity:1,duration:0.5},${T('r04', 6.3)});`); hide('#cNet', T('r04', 6.3), 0.3);
show('#cArcs', T('r04', 6.55), 0.5); rise('#cAdd', T('r04', 6.6), 30);
add(`tl.to('#disc',{rotation:200,duration:1.6,ease:'power2.inOut'},${T('r04', 7.1)});`);
// arm
add(`tl.from('#s-arm .fm0',{y:40,opacity:0,duration:0.5},${T('r05', 0.1)});`);
show('#aUp', T('r05', 0.3), 0.3); add(`tl.from('#aUp',{y:120,duration:0.7,ease:'power3.out'},${T('r05', 0.3)});`);
show('#aDn', T('r05', 0.7), 0.3); add(`tl.from('#aDn',{y:-120,duration:0.7,ease:'power3.out'},${T('r05', 0.7)});`); cue(T('r05', 0.4), 'whoosh', -22);
add(`tl.from(['#s-arm .fm1','#s-arm .fm2'],{y:40,opacity:0,duration:0.5,stagger:0.2},${T('r05', 1.6)});`); show('#aF', T('r05', 1.6));
add(`tl.from(['#s-arm .fm3','#s-arm .fm4'],{y:40,opacity:0,duration:0.5,stagger:0.2},${T('r05', 2.9)});`); show('#aD', T('r05', 3.4), 0.6); cue(T('r05', 3.4), 'tick', -20);
rise('#aChip', T('r05', 6.55), 30);
// uses
add(`tl.from('#s-uses .uTop',{y:40,opacity:0,duration:0.6},${T('r06', 0.1)});`);
[2.28, 3.78, 5.46].forEach((r, i) => { rise(`#s-uses .uc${i}`, T('r06', r));
  show(`#s-uses .tw${i}`, T('r06', r + 0.35), 0.3);
  add(`tl.to('#ic${i}',{rotation:${i === 2 ? -90 : 90},duration:1.1,ease:'power2.inOut'},${T('r06', r + 0.5)});`); cue(T('r06', r + 0.55), i === 1 ? 'ratchet' : 'creak', -20); });
// centre of gravity
show('#cgQ', T('r07', 2.15), 0.5); add(`tl.from('#cgQ',{y:30,duration:0.6,ease:'power3.out'},${T('r07', 2.15)});`);
add(`tl.from('#tiny .tn',{opacity:0,y:-30,duration:0.35,stagger:0.03,ease:'power2.out'},${T('r07', 5.0)});`); cue(T('r07', 5.0), 'shuffle', -22);
add(`tl.to('#tiny',{opacity:0,scale:0.2,transformOrigin:'970px 565px',duration:0.9,ease:'power2.in'},${T('r07', 8.75)});`);
show('#G', T('r07', 9.4), 0.3); show('#W', T('r07', 9.5), 0.4); add(`tl.from('#W',{y:-60,duration:0.6,ease:'power3.out'},${T('r07', 9.5)});`); cue(T('r07', 9.5), 'tok', -14);
show('#Gring', T('r07', 12.6), 0.2); add(`tl.fromTo('#Gring',{scale:0.4},{scale:1.25,opacity:0,duration:1.2,ease:'power2.out'},${T('r07', 12.65)});`);
show('#cgName', T('r07', 12.65), 0.5); cue(T('r07', 12.7), 'chime', -18);
// rod
show('#rodWord', T('r08', 0.6), 0.5);
show('#halves', T('r08', 1.8), 0.5); show('#rG', T('r08', 2.3), 0.3); cue(T('r08', 2.3), 'tick', -20);
hide('#halves', T('r08', 4.2)); hide('#rodWord', T('r08', 4.2)); show('#ticks', T('r08', 4.3), 0.6);
add(`tl.to('#finger',{opacity:1,duration:0.2},${T('r08', 4.6)});tl.from('#finger',{y:420,duration:0.9,ease:'power3.out'},${T('r08', 4.6)});`);
add(`tl.fromTo('#rule',{rotation:-5},{rotation:0,duration:2.4,ease:'elastic.out(1,0.35)'},${T('r08', 5.5)});`); cue(T('r08', 5.5), 'settle', -16);
rise('#mark50', T('r08', 7.3), 30);
// ring
slam('#board', T('r09', 0.25), 960, 150);
show('#ringG', T('r09', 3.6), 0.5); add(`tl.from('#ringG',{scale:0.6,transformOrigin:'960px 580px',duration:0.8,ease:'back.out(1.6)'},${T('r09', 3.6)});`); cue(T('r09', 3.6), 'pop', -18);
show('#ringX', T('r09', 4.9), 0.5); cue(T('r09', 5.2), 'tick', -20);
show('#empty', T('r09', 8.0), 0.5); add(`tl.from('#empty circle',{scale:0.5,transformOrigin:'960px 580px',duration:0.7,ease:'back.out(2)'},${T('r09', 8.0)});`); cue(T('r09', 8.0), 'chime', -18);
// circle: steady whirl through the scene, one turn every 3 s
{ const a = S.circle.a, len = S.circle.b - a + 0.4, turns = Math.round(len / 3);
  add(`tl.fromTo('#orbA',{rotation:0},{rotation:${360 * turns},duration:${len.toFixed(2)},ease:'none'},${a});`);
  for (let k = 0; k < turns; k += 1) cue(a + k * (len / turns) + 0.6, 'whoosh', -27); }
rise('#s-circle .k0', T('r10', 3.35), 30);
show('#vel', T('r10', 5.1), 0.3); rise('#s-circle .k1', T('r10', 5.15), 30);
show('#ghosts', T('r10', 7.0), 0.6);
rise('#s-circle .k2', T('r10', 10.15), 30);
slam('#accel', T('r10', 14.95), 1610, 560);
// string: whirl, then release at the top so the stone leaves along the tangent
{ const a = S.string.a, R = T('r11', 9.36), turns = Math.max(1, Math.round((R - a) / 4.5));
  add(`tl.fromTo('#orbB',{rotation:0},{rotation:${360 * turns},duration:${(R - a).toFixed(2)},ease:'none'},${a});`);
  for (let k = 0; k < turns; k += 1) cue(a + k * ((R - a) / turns) + 0.6, 'whoosh', -27);
  add(`tl.set('#orbB',{opacity:0},${R});tl.set('#free',{opacity:1},${R});tl.to('#free',{x:860,duration:1.95,ease:'none'},${R});tl.set('#slack',{opacity:1},${R});tl.to('#slack',{opacity:0,duration:1.2},${R + 0.3});`);
  cue(R, 'tok', -14); cue(R + 0.05, 'whoosh', -16); }
show('#sQ', T('r11', 0.4), 0.5);
show('#sHi', T('r11', 3.1), 0.3);
show('#inward', T('r11', 4.05), 0.3); cue(T('r11', 4.1), 'pop', -20);
rise('#cp', T('r11', 6.15), 30);
hide('#sQ', T('r11', 9.0));
show('#tan', T('r11', 13.05), 0.6); cue(T('r11', 13.1), 'tick', -20);
// fake force: the platform keeps turning
add(`tl.fromTo('#mgr',{rotation:-34},{rotation:14,duration:${(S.fake.b - S.fake.a + 0.4).toFixed(2)},ease:'none'},${S.fake.a});`);
show('#cf', T('r12', 0.4), 0.5); show('#cfName', T('r12', 0.5), 0.5); cue(T('r12', 0.5), 'whoosh', -24);
show('#cfX', T('r12', 3.85), 0.15); slam('#notReal', T('r12', 3.9), 1440, 480);
show('#frame', T('r12', 5.55), 0.6);
// close
add(`tl.from('#s-close .clT',{y:40,opacity:0,duration:0.6},${T('r13', 0.35)});`);
[1.5, 5.05, 9.3].forEach((r, i) => rise(`#s-close .rc${i}`, T('r13', r)));
cue(S.end.a + 0.3, 'endbell', -14);

const ORIG = { wheelG: `${WX} ${WY}`, disc: '960 520', ic0: '460 540', ic1: '960 540', ic2: '1460 540', rule: `960 ${RY + 22}`,
  orbA: `${OX} ${OY}`, orbB: `${OX} ${OY}`, tStone: '1520 470', mgr: '760 600', tiny: '970 565', Gring: '970 565' };
const n = page({ title: 'Couple, centre of gravity and circular motion', C, sceneDefs, scenes, lines: L, TOTAL, S, ORIG, camLeft: ['wheel', 'circle', 'fake'] });
writeFileSync('../audio/cues.json', JSON.stringify(cues.sort((p, q) => p.t - q.t)));
console.log('total', TOTAL, 'end card', END_CARD, 'lines', n, 'cues', cues.length);
