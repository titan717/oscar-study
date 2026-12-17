// Chalk mascot figure: a chalk-stick character writes the last line of an ICSE answer on an
// easel blackboard while a marks gauge on the desk reads the paper total. Built with the anatomy kit.
import { writeFileSync, mkdirSync } from "node:fs";
import * as k from "/home/user/.perplexity/skills/anatomy/kit/iso-kit.mjs";
import { kitScript } from "/home/user/.perplexity/skills/anatomy/scripts/inline-kit.mjs";

const ROOT = new URL("../../", import.meta.url).pathname;
const WIDTH = 600, HEIGHT = 420;
const PLATE = { x: -122, y: -40, w: 244, d: 116, r: 8 };
const PLATE_H = 10, FOOT_H = 5;
const POST_X = 100, POST_Y = -24, POST_TOP = 162;
const BOARD = { x: -95, y: -24, w: 190, d: 6, r: 1 };
const BOARD_Z = 62, BOARD_TOP = 152;
const FACE_Y = -17; // front of the slate
const TRAY = { x: -95, y: -18, w: 190, d: 13, r: 1 };
const TRAY_Z = 56, TRAY_TOP = 62;
const LIP = { x: -95, y: -6, w: 190, d: 2.4, r: 0.8 };
const BODY_R = 5.6, BODY_H = 32, BODY_Y = -11.5;
const HAND_Z = 80; // writing height
const WALK = [-58, 30]; // character x range on the tray
const TEXT_X = -64; // start of the live line on the slate
const GAUGE = [70, 44], GAUGE_R = 22, GAUGE_Z = 0, GAUGE_H = 9, GAUGE_TOP = GAUGE_Z + GAUGE_H;
const SWEEP = [-Math.PI * 0.75, Math.PI * 1.5]; // 270 degree sweep, 0 to 80 marks
const BASE_MARKS = 74; // marks already won on the paper before Q4's answer line

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [POST_X, POST_Y, POST_TOP], [-POST_X, POST_Y, POST_TOP], [-POST_X - 6, POST_Y + 6, POST_TOP]],
  WIDTH, HEIGHT, { pad: 28, azimuth: 58, elevation: 28 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const faceM = k.sideMatrix([0, FACE_Y], 0, P, "left");

function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 20))) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.6), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // ruler strip along the front edge, ticks hang from its edge
  const strip = { x: -104, y: PLATE.y + PLATE.d - 14, w: 120, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  return out.join("");
}

function post(x) {
  const out = [];
  // foot block with two screws, then the upright and a cap
  const foot = { x: x - 9, y: POST_Y - 10, w: 18, d: 26, r: 2 };
  out.push(S(k.slabOf(foot, 0, 6, P, 4, 0.6), { tone: "mid" }));
  out.push(D([at([x, foot.y + 4, 6]), at([x, foot.y + foot.d - 4, 6])], { size: 0.45 }));
  out.push(S(k.slabOf({ x: x - 3.5, y: POST_Y, w: 7, d: 7, r: 1 }, 6, POST_TOP - 6, P, 3, 0.4), { tone: "mid" }));
  out.push(S(k.slabOf({ x: x - 4.5, y: POST_Y - 1, w: 9, d: 9, r: 1.6 }, POST_TOP, 3, P, 3, 0.4), { tone: "mid" }));
  // board bracket
  out.push(S(k.slabOf({ x: x - 4.5, y: POST_Y - 1, w: 9, d: 9, r: 1 }, BOARD_TOP - 10, 6, P, 3, 0.4), { tone: "mid" }));
  out.push(D([at([x + (x < 0 ? 4.5 : -4.5), POST_Y + 8, BOARD_TOP - 7])], { size: 0.45 }));
  return out.join("");
}

function board() {
  const out = [];
  out.push(S(k.slabOf(BOARD, BOARD_Z, BOARD_TOP - BOARD_Z, P, 3, 0.6), { tone: "mid" }));
  const slate = { x: BOARD.x + 6, y: FACE_Y - 1, w: BOARD.w - 12, d: 1, r: 0.6 };
  out.push(S(k.slabOf(slate, BOARD_Z + 6, BOARD_TOP - BOARD_Z - 12, P, 3), { tone: "lo", crease: "none" }));
  // writing in the plane of the slate: (u, v) = (x, -z)
  const row = (z, text, extra = "") => `<text class="chalk-ink" x="${TEXT_X}" y="${-z}" ${extra}>${text}</text>`;
  out.push(`<g transform="${faceM}">
    <text class="chalk-ink" data-dim="" x="${TEXT_X}" y="${-136}">Q4. Solve x² − 5x + 6 = 0</text>
    ${row(118, "x² − 3x − 2x + 6 = 0", 'data-dim=""')}
    ${row(100, "(x − 2)(x − 3) = 0", 'data-dim=""')}
    <text class="chalk-ink" data-dim="" x="${BOARD.x + BOARD.w - 14}" y="${-136}" text-anchor="end">[4]</text>
    <path class="chalk-tick" d="M ${TEXT_X + 98} ${-121} l 3 3 l 6 -7"/>
    <path class="chalk-tick" d="M ${TEXT_X + 98} ${-103} l 3 3 l 6 -7"/>
    <clipPath id="chalk-reveal"><rect data-part="reveal" x="${TEXT_X - 2}" y="${-HAND_Z - 9}" width="0" height="13"/></clipPath>
    <g clip-path="url(#chalk-reveal)">${row(HAND_Z - 2, "x = 2  or  x = 3", 'data-live=""')}</g>
  </g>`);
  return out.join("");
}

function crossbar() {
  return S(k.slabOf({ x: -POST_X - 4.5, y: POST_Y, w: POST_X * 2 + 9, d: 7, r: 1 }, POST_TOP - 12, 6, P, 3, 0.4), { tone: "mid" });
}

function tray() {
  const out = [];
  out.push(S(k.slabOf(TRAY, TRAY_Z, TRAY_TOP - TRAY_Z, P, 3, 0.5), { tone: "mid" }));
  out.push(L(k.lineOnTop([TRAY.x + 2, TRAY.y + 1.5], [TRAY.x + TRAY.w - 2, TRAY.y + 1.5], TRAY_TOP, P), { tone: "faint" }));
  // spare chalk lying in the tray
  [[-88, -14.5], [-80, -10.5], [-70, -13.5]].forEach(([x, y], i) =>
    out.push(S(k.slabOf({ x, y, w: 10 - i, d: 3.2, r: 1.5 }, TRAY_TOP, 3.2, P, 6), { tone: "hi", crease: "lo" })));
  // duster: wooden back on a felt pad
  const duster = { x: 58, y: -16.5, w: 26, d: 10, r: 2 };
  out.push(S(k.slabOf(duster, TRAY_TOP, 3, P, 4), { tone: "lo" }));
  out.push(S(k.slabOf(k.insetPlan(duster, 1), TRAY_TOP + 3, 5, P, 4, 0.6), { tone: "mid" }));
  out.push(L(k.lineOnTop([duster.x + 4, duster.y + 5], [duster.x + duster.w - 4, duster.y + 5], TRAY_TOP + 8, P), { tone: "faint" }));
  return out.join("");
}
const lip = () => S(k.slabOf(LIP, TRAY_TOP - 2, 4.5, P, 3, 0.4), { tone: "mid" });

// The character, drawn at x = 0 inside a moving group.
function arm() {
  return `<g data-part="arm">${L(k.segment([2.5, BODY_Y - 3, HAND_Z + 4], [6, FACE_Y + 0.2, HAND_Z], P), { tone: "hi", className: "chalk-arm" })}${D([at([6, FACE_Y + 0.2, HAND_Z])], { size: 1.1, tone: "hi" })}</g>`;
}
function character() {
  const out = [];
  const z0 = TRAY_TOP;
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: -BODY_R, y: BODY_Y - BODY_R, w: BODY_R * 2, d: BODY_R * 2, r: BODY_R }, z0, 0.1, P)}" style="filter:blur(2px)"/>`);
  for (const dx of [-2.2, 2.2]) out.push(S(k.cylinder(dx, BODY_Y + 1, 1.6, z0, 2.6, P, 16), { tone: "mid" }));
  out.push(S(k.cylinder(0, BODY_Y, BODY_R, z0 + 2.6, BODY_H, P, 40, 0.6), { tone: "hi", lit: true }));
  out.push(L(k.sideArc(0, BODY_Y, BODY_R, z0 + 12, P, 24), { tone: "faint" }));
  // felt cap
  out.push(S(k.cylinder(0, BODY_Y, BODY_R + 0.5, z0 + 2.6 + BODY_H, 4, P, 40, 0.8), { tone: "mid" }));
  // face on the side toward the viewer
  const [vx, vy] = k.towardViewer(P);
  const face = (side, z) => { const a = Math.atan2(vy, vx) + side; return [Math.cos(a) * BODY_R, BODY_Y + Math.sin(a) * BODY_R, z]; };
  out.push(`<g data-part="eyes">${D([at(face(-0.42, z0 + 24)), at(face(0.42, z0 + 24))], { size: 1.25, tone: "hi" })}</g>`);
  out.push(L(k.pathOf([at(face(-0.3, z0 + 19.5)), at(face(0, z0 + 18.6)), at(face(0.3, z0 + 19.5))]), { tone: "mid" }));
  return out.join("");
}

function paper() {
  const out = [];
  const base = { x: -96, y: 14, w: 50, d: 44, r: 1 };
  for (let i = 0; i < 5; i++) out.push(S(k.slabOf({ ...base, x: base.x + (i % 2) * 1.2, y: base.y - (i % 3) * 0.8 }, i * 1.1, 1.1, P, 2), { tone: i === 4 ? "hi" : "mid", crease: "none" }));
  const top = 5.5;
  for (let r = 0; r < 6; r++) out.push(L(k.lineOnTop([base.x + 7, base.y + 10 + r * 5], [base.x + base.w - (r % 3 === 2 ? 18 : 7), base.y + 10 + r * 5], top, P), { tone: "faint" }));
  out.push(L(k.ring(base.x + base.w - 9, base.y + 7, 3, top, P, 20), { tone: "lo" }));
  // binder clip on the near edge
  out.push(S(k.slabOf({ x: base.x + 18, y: base.y + base.d - 5, w: 14, d: 6, r: 1 }, top, 2.4, P, 3), { tone: "mid" }));
  out.push(L(k.segment([base.x + 20, base.y + base.d - 2, top + 2.4], [base.x + 25, base.y + base.d + 4, top + 5], P) + k.segment([base.x + 30, base.y + base.d - 2, top + 2.4], [base.x + 25, base.y + base.d + 4, top + 5], P), { tone: "mid" }));
  return out.join("");
}

function gauge() {
  const out = [];
  const [x, y] = GAUGE;
  out.push(S(k.cylinder(x, y, GAUGE_R + 3, GAUGE_Z, 3, P, 64, 0.6), { tone: "mid" }));
  out.push(S(k.cylinder(x, y, GAUGE_R, GAUGE_Z + 3, GAUGE_H - 3, P, 64, 0.8), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, GAUGE_R, GAUGE_TOP - 3, GAUGE_TOP, 84, P, 0.3), { tone: "lo" }));
  out.push(L(k.ring(x, y, GAUGE_R - 2.2, GAUGE_TOP, P, 64), { tone: "lo" }));
  const t = k.radialTicks(x, y, GAUGE_R - 3, 16, 4, GAUGE_TOP, [1.3, 2.8], P, SWEEP[0], SWEEP[1]);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.6, GAUGE_TOP, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 10], GAUGE_TOP, P, "x"), "marks", { size: 2.6, tone: "lo", anchor: "middle" }));
  return out.join("");
}
const needleAt = (marks) => {
  const a = SWEEP[0] + (marks / 80) * SWEEP[1];
  const [x, y] = GAUGE;
  return k.lineOnTop([x - Math.sin(a) * 3.4, y + Math.cos(a) * 3.4], [x + Math.sin(a) * (GAUGE_R - 4), y - Math.cos(a) * (GAUGE_R - 4)], GAUGE_TOP + 0.2, P);
};

const start = WALK[0];
const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "Chalk, a chalk-stick character, stands on the tray of an easel blackboard and writes the last line of an ICSE answer, x = 2 or x = 3. A marks gauge on the desk reads the paper total out of 80, and a stack of answer sheets sits beside it.",
  body: [
    plate(), paper(), post(-POST_X), board(), crossbar(), post(POST_X), tray(),
    `<g data-part="chalk" transform="${k.translateAlong(P, [start, 0, 0])}">${arm()}${character()}</g>`,
    lip(), gauge(),
    `<path data-part="needle" class="iso-line" data-tone="lit" d="${needleAt(BASE_MARKS + 2)}" style="stroke-width:1.1"/>`,
  ],
});

const CSS = `.chalk-ink{font:500 8.4px/1 ui-rounded,"SF Pro Rounded",ui-sans-serif,system-ui,sans-serif;fill:var(--anatomy-hi);letter-spacing:.2px}
.chalk-ink[data-dim]{fill:var(--anatomy-mid)}.chalk-ink[data-live]{fill:var(--anatomy-lit)}
.chalk-arm{stroke-width:1.1px}
.iso-plate-corner{text-transform:none!important;letter-spacing:0!important;font-family:inherit!important}
.chalk-tick{fill:none;stroke:var(--anatomy-hi);stroke-width:.9;stroke-linecap:round;stroke-linejoin:round}`;

const live = `
const P = ${JSON.stringify(P)};
const WALK = ${JSON.stringify(WALK)}, TEXT_X = ${TEXT_X}, BASE_MARKS = ${BASE_MARKS}, GAUGE = ${JSON.stringify(GAUGE)}, GAUGE_R = ${GAUGE_R}, GAUGE_TOP = ${GAUGE_TOP}, SWEEP = ${JSON.stringify(SWEEP)};
const ROOT_EL = document.querySelector("[data-chalk-figure]");
if (ROOT_EL && !ROOT_EL.dataset.live) {
ROOT_EL.dataset.live = "1";
const stage = ROOT_EL.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const chalk = svg.querySelector('[data-part="chalk"]');
const reveal = svg.querySelector('[data-part="reveal"]');
const needle = svg.querySelector('[data-part="needle"]');
const readout = ROOT_EL.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// The live line is "x = 2  or  x = 3". Each root is worth 1 mark; the method rows above already earned 2.
const ROOT1 = TEXT_X + 22, ROOT2 = TEXT_X + 68;
const needleAt = ${needleAt.toString().replace("k.lineOnTop", "lineOnTop")};
let x = WALK[0], target = x, marks = BASE_MARKS + 2, shown = marks, bob = 0;
let frame = 0, last = 0, clock = 0, touring = true, visible = false, idle = 0;
const tour = (t) => { const c = t % 9; return c < 6 ? WALK[0] + (c / 6) * (WALK[1] - WALK[0]) : c < 7.5 ? WALK[1] : WALK[1] - ((c - 7.5) / 1.5) * (WALK[1] - WALK[0]); };
function draw(dt) {
  const tip = x + 6;
  const lift = Math.abs(Math.sin(bob)) * 0.8;
  chalk.setAttribute("transform", translateAlong(P, [x, 0, lift]));
  reveal.setAttribute("width", Math.max(0, tip - TEXT_X + 2).toFixed(2));
  const q4 = 2 + (tip >= ROOT1 ? 1 : 0) + (tip >= ROOT2 ? 1 : 0);
  marks = BASE_MARKS + q4;
  shown += (marks - shown) * (still.matches ? 1 : 1 - Math.exp(-dt / 0.25));
  if (Math.abs(marks - shown) < 0.01) shown = marks;
  needle.setAttribute("d", needleAt(shown));
  const text = "Q4 " + q4 + " of 4 · paper " + marks + " of 80";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", String(q4));
  stage.setAttribute("aria-valuetext", text);
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  if (touring) { clock += dt; target = tour(clock); }
  const before = x;
  x = still.matches ? target : x + (target - x) * (1 - Math.exp(-dt / 0.3));
  if (Math.abs(target - x) < 0.01) x = target;
  bob = still.matches ? 0 : bob + Math.abs(x - before) * 0.35;
  draw(dt);
  const settled = !touring && x === target && shown === marks;
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
const steer = (next) => { touring = false; target = clamp(next, WALK[0], WALK[1]); clearTimeout(idle); idle = setTimeout(() => { touring = !still.matches; clock = 0; run(); }, 3600); run(); };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) { touring = false; x = target = WALK[1]; }
stage.addEventListener("pointermove", (ev) => { const b = svg.getBoundingClientRect(); steer(WALK[0] + clamp(((ev.clientX - b.left) / b.width - 0.2) / 0.55, 0, 1) * (WALK[1] - WALK[0])); });
stage.addEventListener("keydown", (ev) => {
  const step = (WALK[1] - WALK[0]) / 6;
  if (ev.key === "ArrowRight" || ev.key === "ArrowUp") steer(target + step); else if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") steer(target - step);
  else if (ev.key === "Home") steer(WALK[0]); else if (ev.key === "End") steer(WALK[1]); else return;
  ev.preventDefault();
});
draw(1);
}
`;

const body = k.plateHtml({
  fig: "Fig 1", title: "Chalk at the board", hint: "Hover to move Chalk along the tray",
  readout: `Q4 2 of 4 · paper ${BASE_MARKS + 2} of 80`,
  keys: [{ mark: "lit", label: "Chalk and the line being written" }, { mark: "raised", label: "Marks gauge, 0 to 80" }],
  caption: "Chalk writes the last line of a four-mark answer. The method rows earned 2 marks; each correct root adds 1, and the gauge on the desk moves with the paper total.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Chalk at the board: arrow keys move Chalk along the tray" aria-valuemin="0" aria-valuemax="4" aria-valuenow="2">${svg}</div>`,
});
const wrapped = `<div data-chalk-figure>${body}</div>`;
mkdirSync(ROOT + "public/figure", { recursive: true });
mkdirSync(ROOT + "src/components/generated", { recursive: true });
writeFileSync(ROOT + "public/figure/chalk-board.js", kitScript() + live);
writeFileSync(ROOT + "src/components/generated/figure.ts", `// Generated by scripts/figure/build.mjs. Do not edit by hand.\nexport const FIGURE_HTML = ${JSON.stringify(wrapped)};\nexport const FIGURE_CSS = ${JSON.stringify(k.ISO_CSS + CSS)};\n`);
for (const theme of ["dark", "light"]) writeFileSync(ROOT + `scripts/figure/chalk-board${theme === "light" ? "-light" : ""}.html`, k.pageHtml({ title: "Chalk at the board", theme, body: wrapped.replace("</div>", `</div><style>${CSS}</style>`), script: kitScript() + live }));
console.log("figure built", svg.length, "bytes,", (svg.match(/iso-solid/g) || []).length, "solids,", (svg.match(/<path/g) || []).length, "paths");
