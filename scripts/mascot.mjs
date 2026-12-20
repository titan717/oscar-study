// Draws Dasu the fox in every pose as SVG, for the app (dasu/assets/mascot) and the site (public/mascot).
// One parts kit, many poses, so every pose stays on model.
import { mkdirSync, writeFileSync } from "node:fs";

const C = {
  fur: "#FF8A2A", furHi: "#FFB05C", furLo: "#E8601C", furDeep: "#C9471A",
  cream: "#FFF6EA", creamLo: "#F6DFC6", ink: "#2A1A14", inner: "#FFB8A0",
  scarf: "#14B8A6", scarfLo: "#0B8F82", scarfHi: "#5EEAD4", gold: "#FFC800", goldLo: "#E8A200",
  blush: "#FF7A8A", tongue: "#FF6F86", mouth: "#7A2433", tear: "#5CC8FF", spark: "#FFD84D",
};

const defs = `<defs>
<linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.furHi}"/><stop offset=".55" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.furLo}"/></linearGradient>
<linearGradient id="furB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.fur}"/><stop offset="1" stop-color="${C.furDeep}"/></linearGradient>
<radialGradient id="cream" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="${C.cream}"/><stop offset="1" stop-color="${C.creamLo}"/></radialGradient>
<linearGradient id="scarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.scarfHi}"/><stop offset=".35" stop-color="${C.scarf}"/><stop offset="1" stop-color="${C.scarfLo}"/></linearGradient>
<radialGradient id="eye" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#4A2E22"/><stop offset="1" stop-color="${C.ink}"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="${C.goldLo}"/></linearGradient>
<linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF4B1F"/><stop offset=".55" stop-color="#FF9600"/><stop offset="1" stop-color="#FFE14D"/></linearGradient>
<linearGradient id="book" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3B82F6"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient>
</defs>`;

const shadow = `<ellipse cx="100" cy="190" rx="48" ry="7" fill="#000" opacity=".12"/>`;
const tail = `<g>
<path d="M126 170 C160 174 190 152 186 116 C184 98 170 88 158 96 C170 118 160 148 124 152 Z" fill="url(#furB)"/>
<path d="M186 116 C184 98 170 88 158 96 C164 104 169 113 170 124 C177 125 183 122 186 116 Z" fill="url(#cream)"/>
<path d="M140 160 C156 156 168 146 172 132" stroke="${C.furDeep}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".45"/>
</g>`;
const body = `<g>
<ellipse cx="100" cy="153" rx="39" ry="35" fill="url(#fur)"/>
<ellipse cx="100" cy="161" rx="23" ry="21" fill="url(#cream)"/>
<ellipse cx="81" cy="185" rx="15" ry="8" fill="${C.furDeep}"/><ellipse cx="119" cy="185" rx="15" ry="8" fill="${C.furDeep}"/>
<ellipse cx="79" cy="183" rx="8" ry="3.4" fill="${C.furLo}" opacity=".7"/><ellipse cx="117" cy="183" rx="8" ry="3.4" fill="${C.furLo}" opacity=".7"/>
</g>`;
const scarf = `<g>
<path d="M118 136 L136 168 Q131 173 123 171 L109 142 Z" fill="url(#scarf)"/>
<path d="M122 150 L130 165" stroke="${C.scarfHi}" stroke-width="2" stroke-linecap="round" opacity=".7"/>
<path d="M60 124 C78 140 122 140 140 124 L143 136 C122 154 78 154 57 136 Z" fill="url(#scarf)"/>
<path d="M64 130 C82 142 118 142 136 130" stroke="${C.scarfHi}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".75"/>
<path d="M84 136 l3.2 6.6 7.2 1 -5.2 5 1.3 7.2 -6.5 -3.4 -6.5 3.4 1.3 -7.2 -5.2 -5 7.2 -1 z" fill="url(#gold)" stroke="${C.goldLo}" stroke-width="1"/>
</g>`;
const ears = (droop = 0) => `<g>
<g transform="rotate(${-droop} 66 50)"><path d="M48 66 L45 16 Q46 8 54 12 L92 42 Z" fill="url(#fur)"/><path d="M55 58 L53 25 L81 45 Z" fill="${C.inner}"/><path d="M45 16 Q46 8 54 12 L60 17 L47 24 Z" fill="${C.ink}" opacity=".85"/></g>
<g transform="rotate(${droop} 134 50)"><path d="M152 66 L155 16 Q154 8 146 12 L108 42 Z" fill="url(#fur)"/><path d="M145 58 L147 25 L119 45 Z" fill="${C.inner}"/><path d="M155 16 Q154 8 146 12 L140 17 L153 24 Z" fill="${C.ink}" opacity=".85"/></g>
</g>`;
const head = `<g>
<path d="M38 86 C36 54 62 34 100 34 C138 34 164 54 162 86 C162 100 156 110 148 116 L160 122 L138 125 C126 131 113 133 100 133 C87 133 74 131 62 125 L40 122 L52 116 C44 110 38 100 38 86 Z" fill="url(#fur)"/>
<path d="M100 74 C90 74 82 84 72 92 C62 98 52 104 48 113 C62 126 80 132 100 132 C120 132 138 126 152 113 C148 104 138 98 128 92 C118 84 110 74 100 74 Z" fill="url(#cream)"/>
<path d="M70 44 C80 38 92 36 100 36" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/>
</g>`;
const blush = `<ellipse cx="62" cy="104" rx="9" ry="5" fill="${C.blush}" opacity=".35"/><ellipse cx="138" cy="104" rx="9" ry="5" fill="${C.blush}" opacity=".35"/>`;
const nose = `<path d="M91 98 C91 93 109 93 109 98 C109 102 104 106 100 106 C96 106 91 102 91 98 Z" fill="${C.ink}"/><ellipse cx="96" cy="97" rx="3" ry="1.6" fill="#fff" opacity=".55"/>`;

function eyesOpen({ dx = 0, dy = 0, big = 1 } = {}) {
  const e = (cx) => `<ellipse cx="${cx}" cy="82" rx="${13 * big}" ry="${15 * big}" fill="#fff"/>
<ellipse cx="${cx + dx}" cy="${84 + dy}" rx="${8.5 * big}" ry="${10.5 * big}" fill="url(#eye)"/>
<circle cx="${cx + dx - 3}" cy="${80 + dy}" r="${3.6 * big}" fill="#fff"/><circle cx="${cx + dx + 3}" cy="${88 + dy}" r="${1.6 * big}" fill="#fff" opacity=".8"/>`;
  return e(76) + e(124);
}
const eyesClosed = `<path d="M64 84 Q76 92 88 84" stroke="${C.ink}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M112 84 Q124 92 136 84" stroke="${C.ink}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
const eyesHappy = `<path d="M64 88 Q76 72 88 88" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M112 88 Q124 72 136 88" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
const eyesSad = eyesOpen({ dy: 4 }) + `<path d="M62 66 L90 60" stroke="${C.furDeep}" stroke-width="3.5" stroke-linecap="round"/><path d="M138 66 L110 60" stroke="${C.furDeep}" stroke-width="3" stroke-linecap="round"/>
<path d="M66 100 C62 108 64 114 69 114 C74 114 75 108 70 100 Z" fill="${C.tear}" opacity=".9"/>`;
const eyesThink = eyesOpen({ dx: 3, dy: -3 }) + `<path d="M62 64 Q76 58 90 66" stroke="${C.furDeep}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M110 62 Q124 56 138 60" stroke="${C.furDeep}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const eyesDetermined = eyesOpen({ dy: 1 }) + `<path d="M60 66 L90 72" stroke="${C.furDeep}" stroke-width="4" stroke-linecap="round"/><path d="M140 66 L110 72" stroke="${C.furDeep}" stroke-width="4" stroke-linecap="round"/>`;

const mouthSmile = `<path d="M100 106 L100 111" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M90 111 Q95 117 100 111 Q105 117 110 111" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const mouthOpen = `<path d="M100 106 L100 110" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M86 110 Q100 132 114 110 Q100 116 86 110 Z" fill="${C.mouth}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/><path d="M93 120 Q100 116 107 120 Q104 126 100 126 Q96 126 93 120 Z" fill="${C.tongue}"/>`;
const mouthSad = `<path d="M100 106 L100 111" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M90 118 Q100 108 110 118" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const mouthO = `<path d="M100 106 L100 110" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><ellipse cx="100" cy="116" rx="5" ry="6" fill="${C.mouth}" stroke="${C.ink}" stroke-width="2.5"/>`;
const mouthHmm = `<path d="M100 106 L100 111" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/><path d="M92 114 Q100 112 109 116" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;

const paw = (d) => `<path d="${d}" fill="url(#furB)"/>`;
const armsDown = paw("M66 140 C54 150 54 166 63 171 C70 174 75 167 73 158 Z") + paw("M134 140 C146 150 146 166 137 171 C130 174 125 167 127 158 Z");
const armLUp = paw("M74 142 C56 132 34 116 26 98 C22 89 32 84 37 91 C46 106 62 120 82 128 Z");
const armRUp = paw("M126 142 C144 132 166 116 174 98 C178 89 168 84 163 91 C154 106 138 120 118 128 Z");
const armRWave = paw("M126 142 C148 130 170 110 178 86 C181 76 171 72 167 80 C158 102 140 120 118 128 Z") + `<path d="M184 70 q6 4 6 12 M190 62 q7 6 7 16" stroke="${C.furDeep}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`;
const armRChin = paw("M134 142 C132 132 124 124 114 122 C106 121 104 129 110 131 C118 133 124 140 126 148 Z");
const armLDown = paw("M66 140 C54 150 54 166 63 171 C70 174 75 167 73 158 Z");
const armRDown = paw("M134 140 C146 150 146 166 137 171 C130 174 125 167 127 158 Z");
const armsHold = paw("M68 142 C60 150 64 162 76 164 C84 165 88 158 84 152 Z") + paw("M132 142 C140 150 136 162 124 164 C116 165 112 158 116 152 Z");

const sparkle = (x, y, s = 1, c = C.spark) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 C1.5 -2 2 -1.5 10 0 C2 1.5 1.5 2 0 10 C-1.5 2 -2 1.5 -10 0 C-2 -1.5 -1.5 -2 0 -10 Z" fill="${c}"/>`;
const zz = `<path d="M150 40 h14 l-14 14 h14" stroke="#7C8BA1" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M170 18 h10 l-10 10 h10" stroke="#7C8BA1" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>`;
const qmark = `<g transform="translate(160 30)"><circle r="16" fill="#fff" stroke="#E5E7EB" stroke-width="3"/><path d="M-5 -4 C-5 -11 5 -11 5 -4 C5 1 0 1 0 6" stroke="#1CB0F6" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="0" cy="11" r="2.4" fill="#1CB0F6"/></g>`;
const flame = `<g transform="translate(100 150)"><path d="M0 -40 C14 -26 26 -14 24 4 C22 20 10 28 0 28 C-12 28 -24 20 -24 4 C-24 -8 -16 -14 -10 -22 C-8 -12 -4 -8 2 -8 C4 -20 0 -30 0 -40 Z" fill="url(#flame)"/><path d="M0 -6 C8 2 12 8 10 16 C8 22 4 24 0 24 C-6 24 -10 20 -10 14 C-10 6 -4 2 0 -6 Z" fill="#FFF3B0"/></g>`;
const book = `<g transform="translate(100 156)"><path d="M-34 -16 L0 -10 L34 -16 L34 14 L0 20 L-34 14 Z" fill="url(#book)"/><path d="M-30 -14 L-2 -9 L-2 16 L-30 11 Z" fill="#fff"/><path d="M30 -14 L2 -9 L2 16 L30 11 Z" fill="#F1F5F9"/><path d="M-25 -6 L-8 -3 M-25 0 L-8 3 M-25 6 L-12 8 M8 -3 L25 -6 M8 3 L25 0 M8 8 L21 6" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/></g>`;
const trophy = `<g transform="translate(100 158)"><path d="M-18 -28 H18 V-10 C18 2 10 10 0 10 C-10 10 -18 2 -18 -10 Z" fill="url(#gold)" stroke="${C.goldLo}" stroke-width="2"/><path d="M-18 -22 C-30 -22 -30 -6 -16 -4 M18 -22 C30 -22 30 -6 16 -4" stroke="${C.goldLo}" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="-5" y="10" width="10" height="10" fill="${C.goldLo}"/><rect x="-14" y="20" width="28" height="7" rx="2" fill="#8B5A2B"/><path d="M-8 -22 v12" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></g>`;

function fox({ eyes, mouth, arms = armsDown, back = "", front = "", extra = "", droop = 0, lift = 0, blushOn = true }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">${defs}${shadow}<g transform="translate(0 ${-lift})">${tail}${body}${back}${scarf}${ears(droop)}${head}${blushOn ? blush : ""}${eyes}${nose}${mouth}${arms}${front}</g>${extra}</svg>`;
}

export const poses = {
  idle: fox({ eyes: eyesOpen(), mouth: mouthSmile }),
  blink: fox({ eyes: eyesClosed, mouth: mouthSmile }),
  happy: fox({ eyes: eyesHappy, mouth: mouthOpen, arms: "", back: armLUp + armRUp, extra: sparkle(30, 40, 0.9) + sparkle(172, 64, 0.7) }),
  cheer: fox({ eyes: eyesHappy, mouth: mouthOpen, arms: "", back: armLUp + armRUp, lift: 8, extra: sparkle(24, 52, 1.1) + sparkle(176, 40, 0.9) + sparkle(160, 150, 0.6, "#5EEAD4") + sparkle(36, 140, 0.6, "#FF7A8A") }),
  wave: fox({ eyes: eyesOpen({ dx: 1 }), mouth: mouthOpen, arms: armLDown, back: armRWave }),
  sad: fox({ eyes: eyesSad, mouth: mouthSad, droop: 14 }),
  think: fox({ eyes: eyesThink, mouth: mouthHmm, arms: armLDown + armRChin, extra: qmark }),
  wow: fox({ eyes: eyesOpen({ big: 1.12 }), mouth: mouthO, arms: armLUp + armRUp }),
  sleep: fox({ eyes: eyesClosed, mouth: mouthHmm, droop: 8, extra: zz }),
  fire: fox({ eyes: eyesDetermined, mouth: mouthSmile, arms: armsHold, front: flame }),
  read: fox({ eyes: eyesOpen({ dy: 4 }), mouth: mouthSmile, arms: armsHold, front: book }),
  trophy: fox({ eyes: eyesHappy, mouth: mouthOpen, arms: armsHold, front: trophy, extra: sparkle(30, 46) + sparkle(170, 50, 0.8) }),
  determined: fox({ eyes: eyesDetermined, mouth: mouthSmile }),
};

// Head only, for the app icon, avatars and small badges.
export const headOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 4 140 134" width="140" height="134">${defs}${ears(0)}${head}${blush}${eyesOpen()}${nose}${mouthSmile}</svg>`;

// Graduation cap with a gold tassel: Dasu is a study fox.
const gradCap = `<g transform="rotate(-8 100 30)">
<path d="M70 34 L130 34 L127 50 Q100 58 73 50 Z" fill="#1E293B"/>
<path d="M73 47 Q100 55 127 47" stroke="#334155" stroke-width="2" fill="none"/>
<path d="M100 10 L152 28 L100 46 L48 28 Z" fill="#273449" stroke="#0F172A" stroke-width="2" stroke-linejoin="round"/>
<path d="M100 13 L146 28 L100 31 L54 28 Z" fill="#3B4A63" opacity=".55"/>
<circle cx="100" cy="28" r="3.6" fill="url(#gold)"/>
<path d="M100 28 Q128 30 140 36 L141 58" stroke="url(#gold)" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M136 56 L146 56 L148 72 Q141 76 134 72 Z" fill="url(#gold)"/>
<path d="M138 60 L139 72 M142 60 L142 73 M145 60 L145 72" stroke="#C98A00" stroke-width="1.2"/>
</g>`;
const spark = (x, y, s, c = "#FFE27A") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 C3 -6 6 -3 20 0 C6 3 3 6 0 20 C-3 6 -6 3 -20 0 C-6 -3 -3 -6 0 -20 Z" fill="${c}"/>`;

export function appIcon({ bg = true } = {}) {
  const inner = `${ears(0)}${head}${blush}${eyesOpen()}${nose}${mouthSmile}${gradCap}`;
  // Foreground for adaptive icons must sit inside the central 66% safe zone.
  const t = bg ? "translate(512 600) scale(4.75)" : "translate(512 560) scale(3.3)";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${defs}
<defs><linearGradient id="bgI" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C5CFF"/><stop offset="1" stop-color="#3B2DB8"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${bg ? `<rect width="1024" height="1024" rx="230" fill="url(#bgI)"/><rect width="1024" height="1024" rx="230" fill="url(#glow)"/><circle cx="512" cy="580" r="340" fill="#fff" opacity=".10"/>${spark(210, 230, 2.2)}${spark(830, 300, 1.4, "#fff")}${spark(800, 820, 1.1)}` : ""}
<g transform="${t} translate(-100 -84)">${inner}</g></svg>`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const dir of ["dasu/assets/mascot", "public/mascot"]) {
    mkdirSync(dir, { recursive: true });
    for (const [k, v] of Object.entries(poses)) writeFileSync(`${dir}/${k}.svg`, v);
    writeFileSync(`${dir}/head.svg`, headOnly);
  }
  mkdirSync("dasu/assets/brand", { recursive: true });
  writeFileSync("dasu/assets/brand/icon.svg", appIcon());
  writeFileSync("dasu/assets/brand/icon-fg.svg", appIcon({ bg: false }));
  writeFileSync("public/icon.svg", appIcon());
  console.log("mascot:", Object.keys(poses).length, "poses");
}
