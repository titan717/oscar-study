// More ICSE and ISC generators: Geography (local time, map scale, toposheet grids, contours), English Language
// (verb forms in context), Biology (genetic crosses, Hardy-Weinberg), ISC Accounts, Economics and Chemistry.
// Every answer is computed here, so the answer and the working always agree.
const fmt = (x, dp = 2) => String(Math.round(x * 10 ** dp) / 10 ** dp);
const inr = (x) => `₹${Number(fmt(x)).toLocaleString("en-IN")}`;
function mcq(r, answer, wrongs) {
  const a = String(answer);
  const set = [a, ...[...new Set(wrongs.map(String))].filter((x) => x !== a && !/NaN|undefined|Infinity/.test(x))];
  if (set.length < 4) return null;
  return { options: r.shuffle(set.slice(0, 4)), answer: a };
}
const SRC = (subject, topic, cls) => ({ kind: "generated", name: `Chalk practice set, ${topic}`, ref: `CISCE ${cls} syllabus, ${subject}` });
const clock = (mins) => { const m = ((mins % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60; const h12 = h % 12 || 12; return `${h12}:${String(mm).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`; };
const deg = (d) => `${Math.abs(d)}°${d >= 0 ? "E" : "W"}`;

// English: base, third person, past, past participle, -ing, and the rest of the sentence.
const VERBS = [
  ["walk", "walks", "walked", "walked", "walking", "to school"], ["play", "plays", "played", "played", "playing", "cricket in the evening"],
  ["write", "writes", "wrote", "written", "writing", "a letter to the editor"], ["go", "goes", "went", "gone", "going", "to the market"],
  ["eat", "eats", "ate", "eaten", "eating", "breakfast at seven"], ["sing", "sings", "sang", "sung", "singing", "in the school choir"],
  ["drive", "drives", "drove", "driven", "driving", "to Pune"], ["study", "studies", "studied", "studied", "studying", "for the test"],
  ["finish", "finishes", "finished", "finished", "finishing", "the project"], ["take", "takes", "took", "taken", "taking", "the early bus"],
  ["speak", "speaks", "spoke", "spoken", "speaking", "to the principal"], ["draw", "draws", "drew", "drawn", "drawing", "a map of India"],
  ["swim", "swims", "swam", "swum", "swimming", "across the lake"], ["choose", "chooses", "chose", "chosen", "choosing", "a book from the library"],
];
const SING = ["My grandfather", "The teacher", "Riya", "Our neighbour", "Arjun"], PLUR = ["The children", "My parents", "We", "They", "The players"];

export const GEN_ICSE2 = {
  // ---------- Geography ----------
  geo_time: { levels: ["6", "7", "9"], subject: "Geography", topic: "Longitude and time", make(r) {
    const a = r.pick([0, 15, 30, 45, 60, 75, 82.5, 90, 105, 120, 135, -15, -30, -45, -60, -75, -90]);
    let b = r.pick([0, 15, 30, 45, 60, 75, 82.5, 90, 105, 120, 135, 150, -15, -30, -45, -60, -75, -90, -105, -120]); if (b === a) b = a + 15;
    const t = r.int(1, 22) * 60 + r.pick([0, 0, 30]);
    const diff = (b - a) * 4; const ans = clock(t + diff);
    const placeA = a === 82.5 ? "Allahabad (82.5°E, the meridian of Indian Standard Time)" : `a place at ${deg(a)}`;
    return { type: "mcq", difficulty: Math.abs(diff) > 600 ? "hard" : "medium", q: `When it is ${clock(t)} at ${placeA}, what is the local time at a place at ${deg(b)}?`, ...mcq(r, ans, [clock(t - diff), clock(t + diff / 2), clock(t + diff + 60)]), solution: `Difference in longitude = ${Math.abs(b - a)}°. The earth turns 1° in 4 minutes, so the time difference is ${Math.abs(b - a)} × 4 = ${Math.abs(diff)} minutes (${Math.floor(Math.abs(diff) / 60)} h ${Math.abs(diff) % 60} min). The second place is to the ${b > a ? "east, so its time is ahead" : "west, so its time is behind"}: ${clock(t)} ${b > a ? "+" : "−"} ${Math.abs(diff)} min = ${ans}${t + diff < 0 ? " on the previous day" : t + diff >= 1440 ? " on the next day" : ""}`, marks: 2, source: SRC("Geography", "longitude and time", "ICSE Class VI-IX") };
  } },
  geo_scale: { levels: ["8", "9", "10"], subject: "Geography", topic: "Map scale and distance", make(r) {
    const rf = r.pick([25000, 50000, 50000, 100000, 250000, 1000000]); const cm = r.pick([1.5, 2, 2.5, 3, 3.6, 4, 4.5, 5, 6.2, 7, 8]);
    const kmPerCm = rf / 100000; const km = cm * kmPerCm;
    return { type: "mcq", difficulty: "easy", q: `On a map with a representative fraction of 1 : ${rf.toLocaleString("en-IN")}, two villages are ${cm} cm apart. What is the actual distance between them?`, ...mcq(r, `${fmt(km)} km`, [`${fmt(km * 10)} km`, `${fmt(km / 10)} km`, `${fmt(cm * 5)} km`, `${fmt(km * 2)} km`]), solution: `1 : ${rf.toLocaleString("en-IN")} means 1 cm on the map is ${rf.toLocaleString("en-IN")} cm on the ground. 1 km = 1,00,000 cm, so 1 cm represents ${fmt(kmPerCm)} km. Distance = ${cm} × ${fmt(kmPerCm)} = ${fmt(km)} km.`, marks: 2, source: SRC("Geography", "map scale", "ICSE Class VIII-X") };
  } },
  geo_topo: { levels: ["10"], subject: "Geography", topic: "Topographical maps", make(r) {
    const kind = r.pick(["area", "distance", "contour"]);
    if (kind === "area") { const n = r.int(2, 14), half = r.int(0, 6); const a = n + half / 2;
      return { type: "mcq", difficulty: "medium", q: `On a 1 : 50,000 Survey of India toposheet, a reserved forest covers ${n} complete grid squares and ${half} more than half-filled grid squares. Estimate its area.`, ...mcq(r, `${fmt(a)} km²`, [`${n + half} km²`, `${fmt(a * 2)} km²`, `${fmt(a * 4)} km²`, `${n} km²`]), solution: `Grid lines on a 1 : 50,000 toposheet are 2 cm apart, which is 1 km on the ground, so each square is 1 km². Count complete squares as 1 and squares more than half covered as ½: ${n} + ${half} × ½ = ${fmt(a)} km².`, marks: 2, source: SRC("Geography", "toposheets", "ICSE Class X") }; }
    if (kind === "distance") { const cm = r.pick([3, 3.5, 4, 5, 6.5, 7, 8.4, 9, 10.2]); const km = cm / 2;
      return { type: "mcq", difficulty: "easy", q: `On a 1 : 50,000 toposheet, the straight-line distance between two settlements measures ${cm} cm. Find the distance on the ground.`, ...mcq(r, `${fmt(km)} km`, [`${fmt(cm)} km`, `${fmt(cm * 2)} km`, `${fmt(cm * 5)} km`, `${fmt(km / 10)} km`]), solution: `At 1 : 50,000, 2 cm on the map is 1 km, so 1 cm is 0.5 km. ${cm} × 0.5 = ${fmt(km)} km.`, marks: 1, source: SRC("Geography", "toposheets", "ICSE Class X") }; }
    const ci = r.pick([10, 20, 20, 40]); const base = r.int(2, 12) * ci; const labels = [base, base + ci, base + 2 * ci];
    return { type: "mcq", difficulty: "easy", q: `Three neighbouring contours on a toposheet are labelled ${labels.join(" m, ")} m. What is the contour interval?`, ...mcq(r, `${ci} m`, [`${ci * 2} m`, `${ci / 2} m`, `${base} m`, `${ci * 3} m`]), solution: `The contour interval is the difference in height between two neighbouring contours: ${labels[1]} − ${labels[0]} = ${ci} m.`, marks: 1, source: SRC("Geography", "toposheets", "ICSE Class X") };
  } },

  // ---------- English Language: verb forms ----------
  eng_verb: { levels: ["5", "6", "7", "8", "9", "10"], subject: "English", topic: "Grammar: tenses and verb forms", make(r) {
    const [base, s, past, pp, ing, rest] = r.pick(VERBS); const plural = r.next() < 0.45; const subj = r.pick(plural ? PLUR : SING);
    const be = plural ? "are" : "is", have = plural ? "have" : "has";
    const T = [
      ["simple present", `${subj} ____ (${base}) ${rest} every day.`, plural ? base : s, `A habit or routine takes the simple present. The subject "${subj}" is ${plural ? "plural, so the verb takes no -s" : "singular, so the verb takes -s or -es"}.`],
      ["simple past", `${subj} ____ (${base}) ${rest} yesterday.`, past, `"Yesterday" marks a finished time in the past, so the simple past "${past}" is used.`],
      ["present continuous", `Look! ${subj} ____ (${base}) ${rest} right now.`, `${be} ${ing}`, `"Look!" and "right now" show an action in progress: ${be} + -ing form.`],
      ["present perfect", `${subj} ____ (${base}) ${rest} already.`, `${have} ${pp}`, `"Already" with a completed action that matters now takes the present perfect: ${have} + past participle.`],
      ["past perfect", `${subj} ____ (${base}) ${rest} before the bell rang.`, `had ${pp}`, `Of two past actions, the earlier one takes the past perfect: had + past participle.`],
      ["future", `${subj} ____ (${base}) ${rest} tomorrow.`, `will ${base}`, `"Tomorrow" points to the future: will + base form.`],
    ];
    const [tense, q, ans, why] = r.pick(T);
    const forms = [plural ? s : base, past, `${be} ${ing}`, `${have} ${pp}`, `had ${pp}`, `will ${base}`, plural ? base : s, ing, pp];
    return { type: "mcq", difficulty: tense.includes("perfect") ? "medium" : "easy", q: `Fill in the blank with the correct form of the verb in brackets: ${q}`, ...mcq(r, ans, r.shuffle(forms.filter((f) => f !== ans))), solution: `${why} Answer: ${q.replace("____", ans).replace(` (${base})`, "")}`, marks: 1, source: SRC("English Language", `${tense} tense`, "ICSE") };
  } },

  // ---------- Biology ----------
  bio_cross: { levels: ["10"], subject: "Biology", topic: "Genetics", make(r) {
    const [trait, dom, rec, D, d] = r.pick([["height", "tall", "dwarf", "T", "t"], ["seed colour", "yellow", "green", "Y", "y"], ["seed shape", "round", "wrinkled", "R", "r"], ["flower colour", "violet", "white", "V", "v"]]);
    const n = r.int(8, 60) * 4; const cross = r.pick(["Hh × Hh", "Hh × hh"]); const self = cross === "Hh × Hh";
    const p1 = `${D}${d}`, p2 = self ? `${D}${d}` : `${d}${d}`; const recN = self ? n / 4 : n / 2; const ask = r.pick(["rec", "dom"]);
    const ans = ask === "rec" ? recN : n - recN;
    return { type: "mcq", difficulty: "medium", q: `In pea plants ${dom} (${D}) is dominant over ${rec} (${d}) for ${trait}. A cross ${p1} × ${p2} gives ${n} plants. How many are expected to be ${ask === "rec" ? rec : dom}?`, ...mcq(r, ans, [n - ans, n / 4 === ans ? n / 2 : n / 4, (3 * n) / 4 === ans ? n / 2 : (3 * n) / 4, n]), solution: self ? `${p1} × ${p2} gives ${D}${D}, ${D}${d}, ${D}${d} and ${d}${d}: ${dom} : ${rec} = 3 : 1. ${ask === "rec" ? `${rec} = ¼ × ${n}` : `${dom} = ¾ × ${n}`} = ${ans}.` : `${p1} × ${p2} gives ${D}${d} and ${d}${d} in equal numbers: ${dom} : ${rec} = 1 : 1. So ${ans} of the ${n} plants are ${ask === "rec" ? rec : dom}.`, marks: 2, source: SRC("Biology", "Mendel's laws", "ICSE Class X") };
  } },
  bio_hw: { levels: ["12"], subject: "Biology", topic: "Evolution (Hardy-Weinberg principle)", make(r) {
    const [q, oneIn] = r.pick([[0.1, 100], [0.2, 25], [0.05, 400], [0.3, "9 in 100"], [0.4, "16 in 100"], [0.01, 10000]]);
    const p = 1 - q; const carriers = 2 * p * q;
    return { type: "mcq", difficulty: "hard", q: `In a population in Hardy-Weinberg equilibrium, ${typeof oneIn === "number" ? `1 in ${oneIn.toLocaleString("en-IN")}` : oneIn} people show a recessive trait. What percentage are heterozygous carriers?`, ...mcq(r, `${fmt(carriers * 100)}%`, [`${fmt(q * 100)}%`, `${fmt(p * p * 100)}%`, `${fmt(p * q * 100)}%`, `${fmt(q * q * 100)}%`]), solution: `q² = ${fmt(q * q, 4)}, so q = ${q} and p = 1 − q = ${fmt(p)}. Carriers = 2pq = 2 × ${fmt(p)} × ${q} = ${fmt(carriers, 4)}, which is ${fmt(carriers * 100)}%.`, marks: 3, source: SRC("Biology", "Hardy-Weinberg principle", "ISC Class XII") };
  } },

  // ---------- ISC Accounts and Economics ----------
  acc_dep: { levels: ["11"], subject: "Accounts", topic: "Depreciation (straight line method)", make(r) {
    const cost = r.int(4, 40) * 10000, inst = r.int(0, 5) * 2000, scrap = r.int(0, 4) * 4000, life = r.pick([4, 5, 8, 10]);
    const dep = (cost + inst - scrap) / life; if (!Number.isInteger(dep)) return null;
    return { type: "mcq", difficulty: "medium", q: `A machine is bought for ${inr(cost)}${inst ? ` and ${inr(inst)} is spent on installing it` : ""}. Its scrap value after ${life} years is ${inr(scrap)}. Find the annual depreciation by the straight line method.`, ...mcq(r, inr(dep), [inr(cost / life), inr((cost + inst) / life), inr((cost - scrap) / life), inr(dep * 2)]), solution: `Depreciation = (cost + installation − scrap value) ÷ useful life = (${inr(cost)} + ${inr(inst)} − ${inr(scrap)}) ÷ ${life} = ${inr(dep)} a year.`, marks: 2, source: SRC("Accounts", "depreciation", "ISC Class XI") };
  } },
  eco_elastic: { levels: ["11", "12"], subject: "Economics", topic: "Price elasticity of demand", make(r) {
    const p1 = r.pick([10, 20, 25, 40, 50]), dp = r.pick([10, 20, 25, 50]) / 100 * p1 * r.pick([1, -1]); const q1 = r.pick([100, 200, 400, 500, 1000]);
    const e = r.pick([0.5, 0.8, 1, 1.5, 2, 2.5]); const dq = -e * (dp / p1) * q1; if (!Number.isInteger(dq) || q1 + dq <= 0) return null;
    const kind = e > 1 ? "elastic (greater than one)" : e < 1 ? "inelastic (less than one)" : "unitary";
    return { type: "mcq", difficulty: "medium", q: `When the price of a good ${dp > 0 ? "rises" : "falls"} from ₹${p1} to ₹${p1 + dp}, the quantity demanded ${dq < 0 ? "falls" : "rises"} from ${q1} units to ${q1 + dq} units. Find the price elasticity of demand by the percentage method.`, ...mcq(r, fmt(e), [fmt(1 / e), fmt(e * 2), fmt(e / 2 + 0.1), fmt(e + 1)]), solution: `Ed = (% change in quantity) ÷ (% change in price) = (${Math.abs(dq)}/${q1} × 100) ÷ (${Math.abs(dp)}/${p1} × 100) = ${fmt(Math.abs(dq) / q1 * 100)}% ÷ ${fmt(Math.abs(dp) / p1 * 100)}% = ${fmt(e)}. Demand is ${kind}.`, marks: 3, source: SRC("Economics", "elasticity of demand", "ISC Class XI-XII") };
  } },
  isc_molarity: { levels: ["11", "12"], subject: "Chemistry", topic: "Some basic concepts (molarity)", make(r) {
    const [name, f, M] = r.pick([["sodium hydroxide", "NaOH", 40], ["sodium chloride", "NaCl", 58.5], ["glucose", "C₆H₁₂O₆", 180], ["sulphuric acid", "H₂SO₄", 98], ["potassium hydroxide", "KOH", 56], ["urea", "CO(NH₂)₂", 60]]);
    const mol = r.pick([0.05, 0.1, 0.2, 0.25, 0.5, 1]); const V = r.pick([100, 200, 250, 500, 1000]); const m = mol * M; const molar = mol / (V / 1000);
    return { type: "mcq", difficulty: "medium", q: `${fmt(m)} g of ${name} (${f}, molar mass ${M} g mol⁻¹) is dissolved in water to make ${V} mL of solution. Find the molarity.`, ...mcq(r, `${fmt(molar, 3)} M`, [`${fmt(mol, 3)} M`, `${fmt(molar * 10, 3)} M`, `${fmt(molar / 2, 3)} M`, `${fmt(m / V, 3)} M`]), solution: `Moles = ${fmt(m)} ÷ ${M} = ${mol} mol. Volume = ${V} mL = ${V / 1000} L. Molarity = ${mol} ÷ ${V / 1000} = ${fmt(molar, 3)} M.`, marks: 2, source: SRC("Chemistry", "molarity", "ISC Class XI") };
  } },
};
