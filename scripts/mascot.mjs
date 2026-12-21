// Dasu, a soft white plush study buddy with a green sprout hood.
// One parts kit drives everything: the layered parts the app animates
// (dasu/assets/mascot/parts), the flat poses (dasu/assets/mascot, public/mascot)
// and the app icon. All parts share one 200 × 200 canvas, so they stack exactly.
import { mkdirSync, writeFileSync } from "node:fs";

export const C = {
  ink: "#33294D", white: "#FFFFFF", shade: "#ECE8F6", shadeLo: "#DCD6EE",
  leaf: "#5CC46C", leafHi: "#93E29C", leafLo: "#3B9B4E", leafDeep: "#2E7D3E",
  pink: "#FFB3C4", blush: "#FF9DB4", mouth: "#7A2E4A", tongue: "#FF7E9A",
  brand: "#6C4DF5", gold: "#FFC93C", goldLo: "#E89F00", tear: "#6CC8FF", fire1: "#FF5A2B", fire2: "#FFB020",
};
const S = 3.2; // outline width

const defs = `<defs>
<radialGradient id="dw" cx=".42" cy=".32" r=".78"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".72" stop-color="#FBFAFF"/><stop offset="1" stop-color="${C.shade}"/></radialGradient>
<linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.leafHi}"/><stop offset=".45" stop-color="${C.leaf}"/><stop offset="1" stop-color="${C.leafLo}"/></linearGradient>
<linearGradient id="dgs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.leafLo}"/><stop offset=".5" stop-color="${C.leaf}"/><stop offset="1" stop-color="${C.leafHi}"/></linearGradient>
<linearGradient id="dgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="${C.goldLo}"/></linearGradient>
<linearGradient id="dfire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${C.fire1}"/><stop offset=".6" stop-color="${C.fire2}"/><stop offset="1" stop-color="#FFE66B"/></linearGradient>
<radialGradient id="deye" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#4B3E6B"/><stop offset="1" stop-color="${C.ink}"/></radialGradient>
</defs>`;
export const VB = [-12, -26, 224, 224];
const wrap = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB.join(" ")}" width="224" height="224">${defs}${inner}</svg>`;
const ow = (w = S) => `stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const o = ow();

// Pivots (canvas units) the app rotates parts around. Keep in sync with lib/ui/widgets/mascot.dart.
export const PIV = { armL: [64, 126], armR: [136, 126], sproutL: [76, 40], sproutR: [124, 40], head: [100, 132], eyes: [100, 92], body: [100, 186] };

// ---------------------------------------------------------------- parts
const P = {};
P.shadow = `<ellipse cx="100" cy="193" rx="46" ry="6" fill="#1B1236" opacity=".13"/>`;
P.feet = `<g><ellipse cx="80" cy="183" rx="17" ry="10" fill="url(#dw)" ${o}/><ellipse cx="120" cy="183" rx="17" ry="10" fill="url(#dw)" ${o}/>
<path d="M72 185 Q80 189 88 185 M112 185 Q120 189 128 185" stroke="${C.shadeLo}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
P.body = `<g>
<path d="M66 116 Q58 150 66 177 Q100 188 134 177 Q142 150 134 116 Z" fill="url(#dg)" ${o}/>
<path d="M80 128 Q100 124 120 128 L118 158 Q100 163 82 158 Z" fill="${C.leafHi}" opacity=".55"/>
<path d="M88 136 Q100 132 112 136 L112 150 Q100 146 88 150 Z" fill="#fff" ${ow(2.2)}/>
<path d="M100 134 L100 148" stroke="${C.ink}" stroke-width="1.8"/>
<path d="M91 139 L97 138 M91 143 L97 142 M103 138 L109 139 M103 142 L109 143" stroke="${C.brand}" stroke-width="1.5" stroke-linecap="round"/>
<circle cx="82" cy="124" r="3.6" fill="url(#dgold)" stroke="${C.ink}" stroke-width="1.6"/><circle cx="118" cy="124" r="3.6" fill="url(#dgold)" stroke="${C.ink}" stroke-width="1.6"/>
<path d="M72 170 Q100 178 128 170" stroke="${C.leafDeep}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".5"/>
</g>`;
// Arms are drawn hanging; the app rotates them about PIV.
const arm = (x, y, ang) => `<g transform="rotate(${ang} ${x} ${y})"><rect x="${x - 9}" y="${y - 6}" width="18" height="36" rx="9" fill="url(#dw)" ${o}/><path d="M${x - 4} ${y + 25} Q${x} ${y + 28} ${x + 4} ${y + 25}" stroke="${C.shadeLo}" stroke-width="2" fill="none" stroke-linecap="round"/></g>`;
P.armL = arm(...PIV.armL, 38);
P.armR = arm(...PIV.armR, -38);
// Sprout horns: white root, green shoot, two leaves at the tip, like a spring onion that grew a book leaf.
const sprout = (x, y, ang, flip) => `<g transform="rotate(${ang} ${x} ${y})">
<path d="M${x - 7} ${y + 4} L${x - 7} ${y - 26} Q${x} ${y - 32} ${x + 7} ${y - 26} L${x + 7} ${y + 4} Z" fill="url(#dgs)" ${o}/>
<path d="M${x - 7} ${y + 4} L${x - 7} ${y - 8} Q${x} ${y - 11} ${x + 7} ${y - 8} L${x + 7} ${y + 4} Z" fill="#fff" ${o}/>
<path d="M${x} ${y - 28} C${x - 18 * flip} ${y - 34} ${x - 24 * flip} ${y - 48} ${x - 14 * flip} ${y - 54} C${x - 6 * flip} ${y - 46} ${x - 2 * flip} ${y - 38} ${x} ${y - 28} Z" fill="url(#dg)" ${o}/>
<path d="M${x} ${y - 28} C${x + 10 * flip} ${y - 38} ${x + 22 * flip} ${y - 40} ${x + 26 * flip} ${y - 50} C${x + 14 * flip} ${y - 52} ${x + 4 * flip} ${y - 42} ${x} ${y - 28} Z" fill="url(#dg)" ${o}/>
<path d="M${x - 3} ${y - 22} L${x - 3} ${y - 12}" stroke="${C.leafHi}" stroke-width="2.4" stroke-linecap="round"/>
</g>`;
P.sproutL = sprout(...PIV.sproutL, -22, 1);
P.sproutR = sprout(...PIV.sproutR, 22, -1);
P.head = `<g>
<path d="M28 94 C28 54 58 36 100 36 C142 36 172 54 172 94 C172 124 142 136 100 136 C58 136 28 124 28 94 Z" fill="url(#dw)" ${o}/>
<ellipse cx="33" cy="84" rx="8" ry="11" fill="${C.pink}" ${ow(2.6)}/><ellipse cx="167" cy="84" rx="8" ry="11" fill="${C.pink}" ${ow(2.6)}/>
<path d="M31 88 C31 50 62 30 100 30 C138 30 169 50 169 88 C152 76 128 70 100 70 C72 70 48 76 31 88 Z" fill="url(#dg)" ${o}/>
<path d="M44 76 C56 70 76 66 100 66 C124 66 144 70 156 76" stroke="${C.leafDeep}" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>
<path d="M56 44 C68 37 84 34 96 34" stroke="#fff" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>
<circle cx="100" cy="50" r="13" fill="#fff" ${ow(2.6)}/>
<path d="M95 42.5 L95 57.5 L99.5 57.5 Q107 57.5 107 50 Q107 42.5 99.5 42.5 Z" fill="none" stroke="${C.brand}" stroke-width="3.2" stroke-linejoin="round"/>
<path d="M52 128 Q100 142 148 128" stroke="${C.shadeLo}" stroke-width="2.5" fill="none" opacity=".7" stroke-linecap="round"/>
</g>`;
P.cheeks = `<g><ellipse cx="58" cy="108" rx="10" ry="6" fill="${C.blush}" opacity=".75"/><ellipse cx="142" cy="108" rx="10" ry="6" fill="${C.blush}" opacity=".75"/>
<path d="M53 106 l3 -2 M59 106 l3 -2 M137 106 l3 -2 M143 106 l3 -2" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></g>`;
// Eyes: pupils are a separate part so they can look around.
P.eyes = `<g><ellipse cx="78" cy="93" rx="9.5" ry="12" fill="url(#deye)"/><ellipse cx="122" cy="93" rx="9.5" ry="12" fill="url(#deye)"/>
<circle cx="74.5" cy="88" r="3.6" fill="#fff"/><circle cx="118.5" cy="88" r="3.6" fill="#fff"/><circle cx="81" cy="98" r="1.7" fill="#fff" opacity=".9"/><circle cx="125" cy="98" r="1.7" fill="#fff" opacity=".9"/></g>`;
P.eyesClosed = `<path d="M69 94 Q78 100 87 94 M113 94 Q122 100 131 94" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
P.eyesHappy = `<path d="M69 96 Q78 84 87 96 M113 96 Q122 84 131 96" stroke="${C.ink}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
P.eyesWow = `<g><ellipse cx="78" cy="92" rx="11" ry="13.5" fill="url(#deye)"/><ellipse cx="122" cy="92" rx="11" ry="13.5" fill="url(#deye)"/>
<circle cx="74" cy="86" r="4.4" fill="#fff"/><circle cx="118" cy="86" r="4.4" fill="#fff"/><circle cx="82" cy="98" r="2.2" fill="#fff"/><circle cx="126" cy="98" r="2.2" fill="#fff"/></g>`;
P.browsDetermined = `<path d="M67 76 L87 81 M133 76 L113 81" stroke="${C.ink}" stroke-width="3.4" stroke-linecap="round"/>`;
P.browsSad = `<path d="M68 80 L86 76 M132 80 L114 76" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>`;
P.browsThink = `<path d="M68 79 Q77 74 86 78 M114 76 Q123 73 132 76" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
P.mouthSmile = `<path d="M91 108 Q95.5 113 100 108 Q104.5 113 109 108" stroke="${C.ink}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
P.mouthOpen = `<g><path d="M89 107 Q100 108 111 107 Q109 121 100 121 Q91 121 89 107 Z" fill="${C.mouth}" ${ow(2.4)}/><path d="M93 116 Q100 112 107 116 Q104 121 100 121 Q96 121 93 116 Z" fill="${C.tongue}"/></g>`;
P.mouthWow = `<ellipse cx="100" cy="113" rx="5.5" ry="7" fill="${C.mouth}" ${ow(2.4)}/>`;
P.mouthFlat = `<path d="M92 110 Q100 107 108 110" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
P.mouthSad = `<path d="M92 113 Q100 106 108 113" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
P.mouthSleep = `<ellipse cx="100" cy="112" rx="3.5" ry="3" fill="${C.mouth}"/>`;
P.mouthHmm = `<path d="M94 111 Q99 108 107 112" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
// Props
P.book = `<g><path d="M70 136 Q85 130 100 138 Q115 130 130 136 L130 164 Q115 158 100 166 Q85 158 70 164 Z" fill="${C.brand}" ${o}/>
<path d="M74 138 Q86 133 98 140 L98 161 Q86 155 74 160 Z M126 138 Q114 133 102 140 L102 161 Q114 155 126 160 Z" fill="#fff"/>
<path d="M78 143 L94 146 M78 148 L94 151 M106 146 L122 143 M106 151 L122 148" stroke="${C.shadeLo}" stroke-width="1.8" stroke-linecap="round"/></g>`;
P.trophy = `<g><path d="M80 128 L120 128 L117 150 Q100 162 83 150 Z" fill="url(#dgold)" ${o}/>
<path d="M80 132 Q68 132 70 142 Q72 150 84 150 M120 132 Q132 132 130 142 Q128 150 116 150" stroke="${C.ink}" stroke-width="${S}" fill="none"/>
<rect x="94" y="156" width="12" height="10" fill="url(#dgold)" ${o}/><rect x="86" y="164" width="28" height="8" rx="3" fill="${C.brand}" ${o}/>
<path d="M100 134 l2.4 5 5.4 .8 -3.9 3.8 .9 5.4 -4.8 -2.6 -4.8 2.6 .9 -5.4 -3.9 -3.8 5.4 -.8 z" fill="#fff"/></g>`;
P.flame = `<g><path d="M100 2 C114 16 122 26 116 40 C112 48 104 50 100 50 C92 50 84 44 84 34 C84 26 90 22 92 14 C96 22 98 24 100 26 C102 18 102 10 100 2 Z" fill="url(#dfire)" ${ow(2.6)}/>
<path d="M100 26 C106 32 108 38 104 44 C100 47 95 45 94 40 C93 35 98 32 100 26 Z" fill="#FFF1A8"/></g>`;
P.thought = `<g><circle cx="150" cy="40" r="4" fill="#fff" ${ow(2)}/><circle cx="162" cy="27" r="6" fill="#fff" ${ow(2)}/>
<ellipse cx="180" cy="12" rx="14" ry="10" fill="#fff" ${ow(2)}/><text x="180" y="17" font-size="14" font-weight="900" text-anchor="middle" fill="${C.brand}" font-family="sans-serif">?</text></g>`;
P.zzz = `<g fill="${C.brand}" font-family="sans-serif" font-weight="900"><text x="146" y="44" font-size="16">z</text><text x="160" y="30" font-size="20">z</text><text x="176" y="14" font-size="24">Z</text></g>`;
P.tear = `<path d="M136 100 Q131 109 134 113 Q138 116 141 112 Q143 107 136 100 Z" fill="${C.tear}" stroke="${C.ink}" stroke-width="1.6"/>`;
const star = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10 C1.6 -3 3 -1.6 10 0 C3 1.6 1.6 3 0 10 C-1.6 3 -3 1.6 -10 0 C-3 -1.6 -1.6 -3 0 -10 Z" fill="${c}"/>`;
P.sparkles = `<g>${star(26, 40, 1.1, C.gold)}${star(176, 58, .9, C.brand)}${star(18, 132, .7, C.leaf)}${star(184, 132, .8, C.gold)}</g>`;

// ---------------------------------------------------------------- poses
// Each pose: which face parts, arm angles (delta from hanging), prop, extras.
export const POSES = {
  idle: { eyes: "eyes", mouth: "mouthSmile", arms: [0, 0] },
  blink: { eyes: "eyesClosed", mouth: "mouthSmile", arms: [0, 0] },
  happy: { eyes: "eyesHappy", mouth: "mouthOpen", arms: [70, -70], extra: ["sparkles"] },
  cheer: { eyes: "eyesHappy", mouth: "mouthOpen", arms: [112, -112], extra: ["sparkles"] },
  wave: { eyes: "eyes", mouth: "mouthOpen", arms: [0, -122] },
  wow: { eyes: "eyesWow", mouth: "mouthWow", arms: [96, -96], extra: ["sparkles"] },
  think: { eyes: "eyes", mouth: "mouthHmm", brows: "browsThink", arms: [0, -104], extra: ["thought"] },
  read: { eyes: "eyes", mouth: "mouthSmile", arms: [-46, 46], front: "book" },
  determined: { eyes: "eyes", mouth: "mouthFlat", brows: "browsDetermined", arms: [56, -56] },
  sad: { eyes: "eyes", mouth: "mouthSad", brows: "browsSad", arms: [-12, 12], extra: ["tear"] },
  sleep: { eyes: "eyesClosed", mouth: "mouthSleep", arms: [-6, 6], extra: ["zzz"] },
  fire: { eyes: "eyesHappy", mouth: "mouthOpen", brows: "browsDetermined", arms: [104, -104], top: "flame" },
  trophy: { eyes: "eyesHappy", mouth: "mouthOpen", arms: [-50, 50], front: "trophy", extra: ["sparkles"] },
};
const rot = (part, d, piv) => (d ? `<g transform="rotate(${d} ${piv[0]} ${piv[1]})">${P[part]}</g>` : P[part]);
export function composePose(k) {
  const p = POSES[k];
  const face = `${P.cheeks}${P[p.eyes]}${p.brows ? P[p.brows] : ""}${P[p.mouth]}`;
  const top = p.top ? `<g transform="translate(100 -2) scale(.8) translate(-100 -26)">${P[p.top]}</g>` : "";
  // Hanging arms sit behind the head; raised arms and arms holding a prop come to the front.
  const up = (d) => Math.abs(d) > 60 || !!p.front;
  const aL = rot("armL", p.arms[0], PIV.armL), aR = rot("armR", p.arms[1], PIV.armR);
  return `${P.shadow}${P.sproutL}${P.sproutR}${P.feet}${P.body}${up(p.arms[0]) ? "" : aL}${up(p.arms[1]) ? "" : aR}${P.head}${top}${face}${p.front ? P[p.front] : ""}${up(p.arms[0]) ? aL : ""}${up(p.arms[1]) ? aR : ""}${(p.extra || []).map((e) => P[e]).join("")}`;
}
export const poses = Object.fromEntries(Object.keys(POSES).map((k) => [k, wrap(composePose(k))]));

// Head only, for avatars and small badges.
const headInner = `${P.sproutL}${P.sproutR}${P.head}${P.cheeks}${P.eyes}${P.mouthSmile}`;
export const headOnly = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="14 -16 172 156" width="172" height="156">${defs}${headInner}</svg>`;

const spark = (x, y, s, c = "#FFE27A") => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 C3 -6 6 -3 20 0 C6 3 3 6 0 20 C-3 6 -6 3 -20 0 C-6 -3 -3 -6 0 -20 Z" fill="${c}"/>`;
export function appIcon({ bg = true } = {}) {
  const t = bg ? "translate(512 560) scale(4.3)" : "translate(512 540) scale(3.0)";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${defs}
<defs><linearGradient id="bgI" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C5CFF"/><stop offset="1" stop-color="#3B2DB8"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${bg ? `<rect width="1024" height="1024" rx="230" fill="url(#bgI)"/><rect width="1024" height="1024" rx="230" fill="url(#glow)"/><circle cx="512" cy="600" r="330" fill="#fff" opacity=".10"/>${spark(200, 220, 2.0)}${spark(840, 250, 1.3, "#fff")}${spark(820, 840, 1.0)}` : ""}
<g transform="${t} translate(-100 -76)">${headInner}</g></svg>`;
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
  writeFileSync("public/icon.svg", appIcon());
  console.log("mascot:", Object.keys(poses).length, "poses,", Object.keys(P).length, "parts");
}
