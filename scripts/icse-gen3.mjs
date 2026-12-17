// Third set of ICSE and ISC generators: Computer Applications and Computer Science (number systems, loops,
// Boolean functions), junior Physics (speed, density), Chemistry (molecular mass, formulae from valency),
// ISC Accounts (interest on capital and drawings) and Economics (investment multiplier).
// Every answer is computed here, so the answer and the working always agree.
const fmt = (x, dp = 2) => String(Math.round(x * 10 ** dp) / 10 ** dp);
const inr = (x) => `₹${Number(fmt(x)).toLocaleString("en-IN")}`;
function mcq(r, answer, wrongs) {
  const a = String(answer);
  const set = [a, ...[...new Set(wrongs.map(String))].filter((x) => x !== a && !/NaN|undefined|Infinity|^-/.test(x))];
  if (set.length < 4) return null;
  return { options: r.shuffle(set.slice(0, 4)), answer: a };
}
const SRC = (subject, topic, cls) => ({ kind: "generated", name: `Chalk practice set, ${topic}`, ref: `CISCE ${cls} syllabus, ${subject}` });
const SUB = { 0: "₀", 1: "₁", 2: "₂", 3: "₃", 4: "₄", 5: "₅", 6: "₆", 7: "₇", 8: "₈", 9: "₉" };
const sub = (n) => (n === 1 ? "" : String(n).split("").map((d) => SUB[d]).join(""));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// Atomic masses used in ICSE Chemistry.
const AM = { H: 1, C: 12, N: 14, O: 16, Na: 23, Mg: 24, Al: 27, S: 32, Cl: 35.5, K: 39, Ca: 40, Mn: 55, Cu: 63.5, Zn: 65, Fe: 56 };
// [display formula, composition]
const COMPOUNDS = [
  ["H₂O", { H: 2, O: 1 }], ["CO₂", { C: 1, O: 2 }], ["NaCl", { Na: 1, Cl: 1 }], ["CaCO₃", { Ca: 1, C: 1, O: 3 }], ["H₂SO₄", { H: 2, S: 1, O: 4 }],
  ["NH₃", { N: 1, H: 3 }], ["NaOH", { Na: 1, O: 1, H: 1 }], ["HCl", { H: 1, Cl: 1 }], ["CH₄", { C: 1, H: 4 }], ["C₆H₁₂O₆", { C: 6, H: 12, O: 6 }],
  ["MgO", { Mg: 1, O: 1 }], ["Ca(OH)₂", { Ca: 1, O: 2, H: 2 }], ["KMnO₄", { K: 1, Mn: 1, O: 4 }], ["HNO₃", { H: 1, N: 1, O: 3 }], ["Al₂O₃", { Al: 2, O: 3 }],
  ["CuSO₄", { Cu: 1, S: 1, O: 4 }], ["ZnSO₄", { Zn: 1, S: 1, O: 4 }], ["Na₂CO₃", { Na: 2, C: 1, O: 3 }], ["(NH₄)₂SO₄", { N: 2, H: 8, S: 1, O: 4 }], ["Fe₂O₃", { Fe: 2, O: 3 }],
  ["C₂H₅OH", { C: 2, H: 6, O: 1 }], ["KCl", { K: 1, Cl: 1 }], ["MgCl₂", { Mg: 1, Cl: 2 }], ["SO₂", { S: 1, O: 2 }],
];
// [name, symbol, charge, polyatomic]
const CATIONS = [["sodium", "Na", 1], ["potassium", "K", 1], ["ammonium", "NH₄", 1, true], ["calcium", "Ca", 2], ["magnesium", "Mg", 2], ["zinc", "Zn", 2], ["copper(II)", "Cu", 2], ["iron(III)", "Fe", 3], ["aluminium", "Al", 3]];
const ANIONS = [["chloride", "Cl", 1], ["hydroxide", "OH", 1, true], ["nitrate", "NO₃", 1, true], ["oxide", "O", 2], ["sulphate", "SO₄", 2, true], ["carbonate", "CO₃", 2, true], ["phosphate", "PO₄", 3, true], ["sulphide", "S", 2]];
const part = (sym, n, poly) => (n === 1 ? sym : poly ? `(${sym})${sub(n)}` : `${sym}${sub(n)}`);
const formula = (c, a, nc, na) => part(c[1], nc, c[3]) + part(a[1], na, a[3]);

// Boolean functions over A, B, C. [text, function]
const BOOL = [
  ["A·B + A′·C", (A, B, C) => (A & B) | (!A & C)], ["(A + B)·C′", (A, B, C) => (A | B) & !C], ["A·B′ + B·C", (A, B, C) => (A & !B) | (B & C)],
  ["(A·B)′ + C", (A, B, C) => !(A & B) | C], ["A′·B′ + B·C′", (A, B, C) => (!A & !B) | (B & !C)], ["A·B·C + A′·B′·C′", (A, B, C) => (A & B & C) | (!A & !B & !C)],
  ["(A + C)·(B + C′)", (A, B, C) => (A | C) & (B | !C)], ["A ⊕ B", (A, B) => A ^ B], ["A + B·C", (A, B, C) => A | (B & C)], ["(A + B′)·(A′ + C)", (A, B, C) => (A | !B) & (!A | C)],
];

export const GEN_ICSE3 = {
  // ---------- Computer Applications and Computer Science ----------
  cs_base: { levels: ["11", "12"], subject: "Computer science", topic: "Number systems", make(r) {
    const n = r.int(12, 255); const kind = r.pick(["d2b", "b2d", "d2h", "d2o"]);
    if (kind === "b2d") { const b = n.toString(2);
      return { type: "mcq", difficulty: "easy", q: `Convert the binary number (${b})₂ to decimal.`, ...mcq(r, n, [n + 1, n - 2, n + 8, parseInt(b.split("").reverse().join(""), 2)]), solution: `Multiply each bit by its place value and add: ${b.split("").map((d, i) => `${d}×2${String(b.length - 1 - i).split("").map((x) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[x]).join("")}`).join(" + ")} = ${n}.`, marks: 1, source: SRC("Computer Science", "number systems", "ISC Class XI-XII") }; }
    const base = kind === "d2b" ? 2 : kind === "d2h" ? 16 : 8; const name = { 2: "binary", 16: "hexadecimal", 8: "octal" }[base];
    const ans = n.toString(base).toUpperCase(); const steps = []; let x = n; while (x > 0) { steps.push(`${x} ÷ ${base} = ${Math.floor(x / base)} remainder ${(x % base).toString(base).toUpperCase()}`); x = Math.floor(x / base); }
    return { type: "mcq", difficulty: base === 2 ? "easy" : "medium", q: `Convert the decimal number ${n} to ${name}.`, ...mcq(r, ans, [(n + 1).toString(base).toUpperCase(), ans.split("").reverse().join(""), (n - 1).toString(base).toUpperCase(), (n * 2).toString(base).toUpperCase()]), solution: `Divide by ${base} repeatedly and read the remainders from the bottom up: ${steps.join("; ")}. So ${n} = (${ans})${base === 16 ? "₁₆" : base === 8 ? "₈" : "₂"}.`, marks: 2, source: SRC("Computer Science", "number systems", "ISC Class XI-XII") };
  } },
  cs_loop: { levels: ["9", "10"], subject: "Computer science", topic: "Iterative constructs in Java", make(r) {
    const a = r.int(1, 6), k = r.pick([1, 2, 3]), b = a + k * r.int(3, 8); const kind = r.pick(["sum", "count", "product"]);
    const vals = []; for (let i = a; i <= b; i += k) vals.push(i);
    if (kind === "count") return { type: "mcq", difficulty: "easy", q: `How many times does the loop body run?\n\nfor (int i = ${a}; i <= ${b}; i += ${k}) { System.out.println(i); }`, ...mcq(r, vals.length, [vals.length + 1, vals.length - 1, b - a, Math.floor((b - a) / k) + 2]), solution: `i takes the values ${vals.join(", ")}, so the body runs ${vals.length} times. After ${vals[vals.length - 1]}, i becomes ${vals[vals.length - 1] + k}, which fails i <= ${b}.`, marks: 2, source: SRC("Computer Applications", "iterative constructs", "ICSE Class IX-X") };
    if (kind === "product") { const v = vals.slice(0, 4); const p = v.reduce((x, y) => x * y, 1); const end = v[v.length - 1];
      return { type: "mcq", difficulty: "medium", q: `What is printed?\n\nlong p = 1;\nfor (int i = ${a}; i <= ${end}; i += ${k}) p *= i;\nSystem.out.println(p);`, ...mcq(r, p, [p / v[v.length - 1], p * (end + k), v.reduce((x, y) => x + y, 0), p + 1]), solution: `p is multiplied by ${v.join(", ")} in turn: ${v.join(" × ")} = ${p}.`, marks: 2, source: SRC("Computer Applications", "iterative constructs", "ICSE Class IX-X") }; }
    const s = vals.reduce((x, y) => x + y, 0);
    return { type: "mcq", difficulty: "medium", q: `What is printed?\n\nint s = 0;\nfor (int i = ${a}; i <= ${b}; i += ${k}) s += i;\nSystem.out.println(s);`, ...mcq(r, s, [s - vals[vals.length - 1], s + b + k, s - a, vals.length]), solution: `i takes ${vals.join(", ")}. s = ${vals.join(" + ")} = ${s}.`, marks: 2, source: SRC("Computer Applications", "iterative constructs", "ICSE Class IX-X") };
  } },
  cs_bool: { levels: ["11", "12"], subject: "Computer science", topic: "Boolean algebra", make(r) {
    const [txt, f] = r.pick(BOOL); const ones = [];
    for (let m = 0; m < 8; m++) { const A = (m >> 2) & 1, B = (m >> 1) & 1, C = m & 1; if (f(A, B, C)) ones.push(m); }
    if (r.next() < 0.5) return { type: "mcq", difficulty: "medium", q: `For F(A, B, C) = ${txt}, for how many of the 8 input combinations is F = 1?`, ...mcq(r, ones.length, [ones.length + 1, ones.length - 1, 8 - ones.length, ones.length + 2]), solution: `Work through the truth table. F = 1 for minterms ${ones.join(", ")} (A is the most significant bit), which is ${ones.length} combinations.`, marks: 2, source: SRC("Computer Science", "Boolean algebra", "ISC Class XI-XII") };
    const ans = `Σ(${ones.join(", ")})`; const flip = [0, 1, 2, 3, 4, 5, 6, 7].filter((m) => !ones.includes(m));
    return { type: "mcq", difficulty: "hard", q: `Write F(A, B, C) = ${txt} in canonical sum-of-products form, as a list of minterms.`, ...mcq(r, ans, [`Σ(${flip.join(", ")})`, `Σ(${ones.map((m) => 7 - m).sort((a, b) => a - b).join(", ")})`, `Σ(${[...new Set(ones.map((m) => m ^ 1))].sort((a, b) => a - b).join(", ")})`]), solution: `Evaluate F for each row of the truth table (ABC = 000 to 111). It is 1 for rows ${ones.join(", ")}, so F = ${ans}.`, marks: 3, source: SRC("Computer Science", "Boolean algebra", "ISC Class XI-XII") };
  } },

  // ---------- Physics, Classes VI-IX ----------
  phy_speed: { levels: ["6", "7", "8"], subject: "Physics", topic: "Motion and speed", make(r) {
    if (r.next() < 0.5) { const v = r.pick([18, 36, 54, 72, 90, 108, 45, 27]); const ms = v * 5 / 18;
      return { type: "mcq", difficulty: "medium", q: `A bus moves at ${v} km/h. What is its speed in m/s?`, ...mcq(r, `${fmt(ms)} m/s`, [`${fmt(v * 18 / 5)} m/s`, `${fmt(v / 3.6 * 2)} m/s`, `${fmt(v / 10)} m/s`, `${v} m/s`]), solution: `1 km/h = 1000 m ÷ 3600 s = 5/18 m/s. ${v} × 5/18 = ${fmt(ms)} m/s.`, marks: 2, source: SRC("Physics", "motion", "ICSE Class VI-VIII") }; }
    const t = r.int(2, 9), v = r.pick([5, 8, 10, 12, 15, 20, 25, 40, 60]); const d = v * t; const unit = v > 30 ? ["km", "h", "km/h"] : ["m", "s", "m/s"];
    return { type: "mcq", difficulty: "easy", q: `A ${v > 30 ? "car" : "cyclist"} covers ${d} ${unit[0]} in ${t} ${unit[1]}. What is the average speed?`, ...mcq(r, `${v} ${unit[2]}`, [`${d * t} ${unit[2]}`, `${v + t} ${unit[2]}`, `${fmt(t / d, 3)} ${unit[2]}`, `${v * 2} ${unit[2]}`]), solution: `Average speed = distance ÷ time = ${d} ÷ ${t} = ${v} ${unit[2]}.`, marks: 1, source: SRC("Physics", "motion", "ICSE Class VI-VIII") };
  } },
  phy_density: { levels: ["7", "8", "9"], subject: "Physics", topic: "Matter: density", make(r) {
    const [name, rho] = r.pick([["aluminium", 2.7], ["iron", 7.8], ["copper", 8.9], ["glass", 2.5], ["ice", 0.92], ["wood", 0.6], ["lead", 11.3]]);
    const V = r.pick([10, 20, 25, 40, 50, 100, 150, 200]); const m = Number(fmt(rho * V, 1));
    if (r.next() < 0.5) return { type: "mcq", difficulty: "easy", q: `A block of ${name} has a mass of ${m} g and a volume of ${V} cm³. Find its density in g/cm³.`, ...mcq(r, `${rho} g/cm³`, [`${fmt(V / m, 3)} g/cm³`, `${fmt(m * V)} g/cm³`, `${fmt(rho * 10)} g/cm³`, `${fmt(rho * 1000)} g/cm³`]), solution: `Density = mass ÷ volume = ${m} ÷ ${V} = ${rho} g/cm³.`, marks: 1, source: SRC("Physics", "density", "ICSE Class VII-IX") };
    return { type: "mcq", difficulty: "medium", q: `The density of ${name} is ${rho} g/cm³. Express it in kg/m³.`, ...mcq(r, `${fmt(rho * 1000)} kg/m³`, [`${fmt(rho * 100)} kg/m³`, `${fmt(rho / 1000, 4)} kg/m³`, `${fmt(rho * 10)} kg/m³`, `${fmt(rho * 10000)} kg/m³`]), solution: `1 g/cm³ = 0.001 kg ÷ 0.000001 m³ = 1000 kg/m³. So ${rho} × 1000 = ${fmt(rho * 1000)} kg/m³.`, marks: 1, source: SRC("Physics", "density", "ICSE Class VII-IX") };
  } },

  // ---------- Chemistry, Classes VII-IX ----------
  chem_mass: { levels: ["8", "9"], subject: "Chemistry", topic: "Atomic and molecular mass", make(r) {
    const [f, comp] = r.pick(COMPOUNDS); const terms = Object.entries(comp); const M = terms.reduce((s, [e, n]) => s + AM[e] * n, 0);
    const near = terms.reduce((s, [e]) => s + AM[e], 0);
    return { type: "mcq", difficulty: terms.length > 2 ? "medium" : "easy", q: `Find the relative molecular mass of ${f}. (${terms.map(([e]) => `${e} = ${AM[e]}`).join(", ")})`, ...mcq(r, fmt(M, 1), [fmt(near, 1), fmt(M + 16, 1), fmt(M - 1, 1), fmt(M * 2, 1)]), solution: `Add the atomic masses of every atom: ${terms.map(([e, n]) => `${n} × ${AM[e]}`).join(" + ")} = ${fmt(M, 1)}.`, marks: 2, source: SRC("Chemistry", "atomic structure and the mole", "ICSE Class VIII-IX") };
  } },
  chem_valency: { levels: ["7", "8"], subject: "Chemistry", topic: "Valency and chemical formulae", make(r) {
    const c = r.pick(CATIONS), a = r.pick(ANIONS); const g = gcd(c[2], a[2]); const nc = a[2] / g, na = c[2] / g;
    const ans = formula(c, a, nc, na);
    const wrongs = [formula(c, a, na, nc), formula(c, a, 1, 1), formula(c, a, a[2], c[2]), formula(c, a, nc + 1, na), formula(c, a, nc, na + 1)];
    return { type: "mcq", difficulty: c[2] === a[2] ? "easy" : "medium", q: `What is the formula of ${c[0]} ${a[0]}? (valency of ${c[1]} = ${c[2]}, ${a[1]} = ${a[2]})`, ...mcq(r, ans, wrongs), solution: `Cross over the valencies: ${c[1]} takes ${a[2]} and ${a[1]} takes ${c[2]}${g > 1 ? `, then divide both by ${g}` : ""}. That gives ${nc} : ${na}, so the formula is ${ans}.`, marks: 1, source: SRC("Chemistry", "language of chemistry", "ICSE Class VII-VIII") };
  } },

  // ---------- ISC Accounts and Economics ----------
  acc_ioc: { levels: ["12"], subject: "Accounts", topic: "Partnership: interest on capital and drawings", make(r) {
    if (r.next() < 0.5) { const C = r.pick([200000, 250000, 300000, 400000, 500000, 600000]); const rate = r.pick([5, 6, 8, 10, 12]); const m = r.pick([12, 9, 6, 8, 3]); const i = C * rate / 100 * m / 12;
      return { type: "mcq", difficulty: m === 12 ? "easy" : "medium", q: `A partner brings in capital of ${inr(C)}${m < 12 ? `, ${12 - m} months after the year began` : " at the start of the year"}. Interest on capital is allowed at ${rate}% a year. Find the interest for the year ending 31 March.`, ...mcq(r, inr(i), [inr(C * rate / 100), inr(i * 2), inr(C * rate / 100 * (12 - m || 6) / 12), inr(i + 1000)]), solution: `Interest = capital × rate × time = ${inr(C)} × ${rate}/100 × ${m}/12 = ${inr(i)}.`, marks: 2, source: SRC("Accounts", "partnership", "ISC Class XII") }; }
    const d = r.pick([2000, 3000, 4000, 5000, 6000]); const rate = r.pick([6, 8, 10, 12]); const when = r.pick([["beginning", 6.5], ["end", 5.5], ["middle", 6]]);
    const i = d * 12 * rate / 100 * when[1] / 12;
    return { type: "mcq", difficulty: "hard", q: `A partner withdrew ${inr(d)} at the ${when[0]} of every month during the year. Interest on drawings is charged at ${rate}% a year. Find the interest on drawings.`, ...mcq(r, inr(i), [inr(d * 12 * rate / 100), inr(d * 12 * rate / 100 * 6.5 / 12 === i ? d * 12 * rate / 100 * 5.5 / 12 : d * 12 * rate / 100 * 6.5 / 12), inr(d * 12 * rate / 100 / 2 === i ? d * rate / 100 : d * 12 * rate / 100 / 2), inr(i + d * rate / 100)]), solution: `Total drawings = ${inr(d)} × 12 = ${inr(d * 12)}. Drawn at the ${when[0]} of each month, the average period is ${when[1]} months. Interest = ${inr(d * 12)} × ${rate}/100 × ${when[1]}/12 = ${inr(i)}.`, marks: 3, source: SRC("Accounts", "partnership", "ISC Class XII") };
  } },
  eco_mult: { levels: ["12"], subject: "Economics", topic: "Investment multiplier", make(r) {
    const mpc = r.pick([0.5, 0.6, 0.75, 0.8, 0.9]); const k = 1 / (1 - mpc); const dI = r.pick([100, 200, 250, 400, 500, 1000]); const dY = dI * k;
    if (r.next() < 0.5) return { type: "mcq", difficulty: "easy", q: `If the marginal propensity to consume is ${mpc}, what is the investment multiplier?`, ...mcq(r, fmt(k), [fmt(1 / mpc), fmt(1 - mpc), fmt(k + 1), fmt(mpc * 10)]), solution: `k = 1 ÷ (1 − MPC) = 1 ÷ (1 − ${mpc}) = 1 ÷ ${fmt(1 - mpc)} = ${fmt(k)}.`, marks: 1, source: SRC("Economics", "income determination", "ISC Class XII") };
    return { type: "mcq", difficulty: "medium", q: `In an economy the MPC is ${mpc}. Investment rises by ₹${dI} crore. By how much does national income rise?`, ...mcq(r, `₹${fmt(dY)} crore`, [`₹${fmt(dI / mpc)} crore`, `₹${fmt(dI * mpc)} crore`, `₹${fmt(dY + dI)} crore`, `₹${dI} crore`]), solution: `k = 1 ÷ (1 − ${mpc}) = ${fmt(k)}. ΔY = k × ΔI = ${fmt(k)} × ${dI} = ₹${fmt(dY)} crore.`, marks: 2, source: SRC("Economics", "income determination", "ISC Class XII") };
  } },
};
