// Procedural question generators. Every question is computed, so the answer and worked solution are always right.
// Each generator takes a seeded RNG and returns one question object without id/level (the caller adds them).

export function rng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const int = (a, b) => a + Math.floor(next() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(next() * arr.length)];
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return { next, int, pick, shuffle };
}

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d) || 1; n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? `${n}` : `${n}/${d}`; };
/** Four options with the answer at a random position; distractors are plausible mistakes, never duplicates. */
function mcq(r, answer, wrongs) {
  const set = [...new Set([String(answer), ...wrongs.map(String)])].filter((x) => x !== "NaN" && x !== "undefined");
  const m = String(answer).match(/^(-?\d+)\/(\d+)$/);
  let k = 1; while (set.length < 4 && k < 20) {
    const cand = m ? frac(Number(m[1]) + k, Number(m[2])) : Number.isFinite(Number(answer)) ? String(Number(answer) + k * (r.next() > 0.5 ? 1 : -1) * (k + 1)) : null;
    if (cand == null) break; if (!set.includes(cand)) set.push(cand); k++;
  }
  if (set.length < 4) return null;
  const opts = r.shuffle([...new Set(set)].slice(0, 4));
  if (!opts.includes(String(answer))) opts[0] = String(answer);
  return { options: opts, answer: String(answer) };
}
const SRC = (topic, ref) => ({ kind: "generated", name: `Oscar Study practice set, ${topic}`, ref });

const OBJECTS = ["apples", "balls", "stars", "ducks", "pencils", "flowers", "cars", "kites"];
const SHAPES = [["circle", "no corners"], ["triangle", "3 corners"], ["square", "4 equal sides"], ["rectangle", "4 sides, opposite sides equal"], ["pentagon", "5 sides"], ["hexagon", "6 sides"]];
const ANIMALS = [["cow", "calf"], ["dog", "puppy"], ["cat", "kitten"], ["hen", "chick"], ["horse", "foal"], ["sheep", "lamb"], ["frog", "tadpole"], ["butterfly", "caterpillar"]];
const COLORS = [["sky on a clear day", "blue"], ["grass", "green"], ["a ripe banana", "yellow"], ["milk", "white"], ["coal", "black"], ["a ripe tomato", "red"]];

export const GEN = {
  // Pre-KG to UKG
  count: { levels: ["pre-kg", "lkg", "ukg"], subject: "Maths", topic: "Counting", make(r) {
    const n = r.int(1, 10), o = r.pick(OBJECTS);
    return { type: "mcq", difficulty: "easy", q: `Count the ${o}: ${"● ".repeat(n).trim()}. How many ${o} are there?`, ...mcq(r, n, [n + 1, n - 1 || n + 2, n + 2]), solution: `Point to each one and count aloud: ${Array.from({ length: n }, (_, i) => i + 1).join(", ")}. There are ${n} ${o}.`, marks: 1, source: SRC("counting 1 to 10", "NCERT Mathematical pre-school activities") };
  } },
  shapes: { levels: ["pre-kg", "lkg", "ukg", "1"], subject: "Maths", topic: "Shapes", make(r) {
    const [s, d] = r.pick(SHAPES);
    return { type: "mcq", difficulty: "easy", q: `Which shape has ${d}?`, ...mcq(r, s, r.shuffle(SHAPES.map((x) => x[0]).filter((x) => x !== s)).slice(0, 3)), solution: `A ${s} has ${d}.`, marks: 1, source: SRC("shapes", "NCERT Joyful Mathematics, Class 1") };
  } },
  young: { levels: ["lkg", "ukg", "1", "2"], subject: "EVS", topic: "Animals and their young", make(r) {
    const [a, y] = r.pick(ANIMALS);
    return { type: "mcq", difficulty: "easy", q: `What is the young one of a ${a} called?`, ...mcq(r, y, r.shuffle(ANIMALS.map((x) => x[1]).filter((x) => x !== y)).slice(0, 3)), solution: `The young one of a ${a} is called a ${y}.`, marks: 1, source: SRC("animals", "NCERT Our Wondrous World, Class 3") };
  } },
  colors: { levels: ["pre-kg", "lkg", "ukg"], subject: "General awareness", topic: "Colours", make(r) {
    const [t, c] = r.pick(COLORS);
    return { type: "mcq", difficulty: "easy", q: `What colour is ${t}?`, ...mcq(r, c, r.shuffle(COLORS.map((x) => x[1]).filter((x) => x !== c)).slice(0, 3)), solution: `${t[0].toUpperCase() + t.slice(1)} is ${c}.`, marks: 1, source: SRC("colours", "Early years learning activities") };
  } },
  letters: { levels: ["pre-kg", "lkg", "ukg"], subject: "English", topic: "Alphabet", make(r) {
    const i = r.int(1, 24); const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    return { type: "mcq", difficulty: "easy", q: `Which letter comes after ${A[i - 1]}?`, ...mcq(r, A[i], [A[i + 1], A[i - 1], A[(i + 5) % 26]]), solution: `The alphabet goes ${A[i - 1]}, ${A[i]}, ${A[i + 1]}. So ${A[i]} comes after ${A[i - 1]}.`, marks: 1, source: SRC("alphabet", "Early years literacy") };
  } },
  // Primary
  add: { levels: ["1", "2", "3"], subject: "Maths", topic: "Addition and subtraction", make(r) {
    const big = r.next() > 0.5; const a = r.int(big ? 10 : 1, big ? 99 : 20), b = r.int(1, big ? 99 : 20); const sub = r.next() > 0.5 && a > b;
    const ans = sub ? a - b : a + b;
    return { type: "mcq", difficulty: big ? "medium" : "easy", q: `${a} ${sub ? "−" : "+"} ${b} = ?`, ...mcq(r, ans, [ans + 1, ans - 1, ans + 10]), solution: sub ? `Take ${b} away from ${a}: ${a} − ${b} = ${ans}.` : `Add the ones, then the tens: ${a} + ${b} = ${ans}.`, marks: 1, source: SRC("addition and subtraction", "NCERT Maths Mela, Class 3") };
  } },
  times: { levels: ["2", "3", "4"], subject: "Maths", topic: "Multiplication tables", make(r) {
    const a = r.int(2, 12), b = r.int(2, 12);
    return { type: "mcq", difficulty: a > 9 || b > 9 ? "medium" : "easy", q: `${a} × ${b} = ?`, ...mcq(r, a * b, [a * b + a, a * b - b, a * (b + 1) + 1]), solution: `${a} groups of ${b} make ${a * b}.`, marks: 1, source: SRC("multiplication tables", "NCERT Maths Mela, Class 3") };
  } },
  word_money: { levels: ["3", "4", "5"], subject: "Maths", topic: "Money", make(r) {
    const p = r.int(5, 60) * 5, n = r.int(2, 6), paid = Math.ceil((p * n) / 500) * 500;
    return { type: "numeric", difficulty: "medium", q: `A notebook costs ₹${p}. Riya buys ${n} notebooks and pays with ₹${paid}. How much change does she get?`, answer: String(paid - p * n), solution: `Cost = ${n} × ₹${p} = ₹${p * n}. Change = ₹${paid} − ₹${p * n} = ₹${paid - p * n}.`, marks: 2, source: SRC("money word problems", "NCERT Math-Magic, Class 4") };
  } },
  fractions: { levels: ["4", "5", "6"], subject: "Maths", topic: "Fractions", make(r) {
    const d1 = r.pick([2, 3, 4, 5, 6, 8]), d2 = r.pick([2, 3, 4, 5, 6, 8]), n1 = r.int(1, d1 - 1), n2 = r.int(1, d2 - 1);
    const n = n1 * d2 + n2 * d1, d = d1 * d2;
    return { type: "mcq", difficulty: d1 === d2 ? "easy" : "medium", q: `Add: ${n1}/${d1} + ${n2}/${d2}`, ...mcq(r, frac(n, d), [frac(n1 + n2, d1 + d2), frac(n1 + n2, d), frac(n + d2, d)]), solution: `Use a common denominator ${d}: ${n1 * d2}/${d} + ${n2 * d1}/${d} = ${n}/${d} = ${frac(n, d)}.`, marks: 2, source: SRC("fractions", "NCERT Mathematics, Class 6, Fractions") };
  } },
  decimals: { levels: ["5", "6", "7"], subject: "Maths", topic: "Decimals and percentages", make(r) {
    const p = r.pick([5, 10, 12, 15, 20, 25, 30, 40, 50]), n = r.int(4, 60) * 10;
    const ans = (p * n) / 100;
    return { type: "mcq", difficulty: "easy", q: `What is ${p}% of ${n}?`, ...mcq(r, ans, [ans * 2, ans / 2, ans + p]), solution: `${p}% of ${n} = ${p}/100 × ${n} = ${ans}.`, marks: 1, source: SRC("percentages", "NCERT Mathematics, Class 7, Comparing Quantities") };
  } },
  area: { levels: ["5", "6", "7"], subject: "Maths", topic: "Perimeter and area", make(r) {
    const l = r.int(3, 30), w = r.int(2, 20); const ask = r.pick(["area", "perimeter"]);
    const ans = ask === "area" ? l * w : 2 * (l + w);
    return { type: "numeric", difficulty: "easy", q: `A rectangle is ${l} cm long and ${w} cm wide. Find its ${ask}.`, answer: `${ans} ${ask === "area" ? "cm²" : "cm"}`, solution: ask === "area" ? `Area = length × width = ${l} × ${w} = ${ans} cm².` : `Perimeter = 2 × (length + width) = 2 × (${l} + ${w}) = ${ans} cm.`, marks: 2, source: SRC("mensuration", "NCERT Mathematics, Class 6, Mensuration") };
  } },
  hcf: { levels: ["6", "10"], subject: "Maths", topic: "HCF and LCM", make(r) {
    const g = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 12]), a = g * r.int(2, 9), b = g * r.int(2, 9); const h = gcd(a, b), l = (a * b) / h;
    const ask = r.pick(["HCF", "LCM"]);
    return { type: "mcq", difficulty: "medium", q: `Find the ${ask} of ${a} and ${b}.`, ...mcq(r, ask === "HCF" ? h : l, ask === "HCF" ? [h * 2, g === h ? h + 1 : g, 1] : [a * b, l * 2, l / 2]), solution: `HCF(${a}, ${b}) = ${h}. LCM = (${a} × ${b}) / HCF = ${a * b} / ${h} = ${l}.`, marks: 2, source: SRC("HCF and LCM", "NCERT Mathematics, Class 10, Real Numbers") };
  } },
  // Middle and secondary
  linear: { levels: ["7", "8", "9"], subject: "Maths", topic: "Linear equations", make(r) {
    const x = r.int(-9, 12), a = r.int(2, 9), b = r.int(-20, 20), c = a * x + b;
    return { type: "mcq", difficulty: "medium", q: `Solve for x: ${a}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${c}`, ...mcq(r, x, [x + 1, -x || x + 2, (c + b) / a]), solution: `${a}x = ${c} ${b < 0 ? "+" : "−"} ${Math.abs(b)} = ${c - b}. So x = ${c - b} / ${a} = ${x}.`, marks: 2, source: SRC("linear equations", "NCERT Mathematics, Class 8, Linear Equations in One Variable") };
  } },
  quadratic: { levels: ["10"], subject: "Maths", topic: "Quadratic equations", exam: ["cbse-board"], make(r) {
    const p = r.int(-9, 9) || 2, q = r.int(-9, 9) || -3; const b = -(p + q), c = p * q;
    const eq = `x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x ${c < 0 ? "−" : "+"} ${Math.abs(c)} = 0`;
    const roots = [p, q].sort((m, n) => m - n).join(" and ");
    return { type: "mcq", difficulty: "medium", q: `Find the roots of ${eq}.`, ...mcq(r, roots, [[-p, -q].sort((m, n) => m - n).join(" and "), [p, -q].sort((m, n) => m - n).join(" and "), [p + 1, q - 1].sort((m, n) => m - n).join(" and ")]), solution: `Find two numbers with product ${c} and sum ${-b}: ${p} and ${q}. So ${eq.replace(" = 0", "")} = (x ${p < 0 ? "+" : "−"} ${Math.abs(p)})(x ${q < 0 ? "+" : "−"} ${Math.abs(q)}), giving x = ${roots}.`, marks: 3, source: SRC("quadratic equations", "NCERT Mathematics, Class 10, Chapter 4") };
  } },
  discriminant: { levels: ["10"], subject: "Maths", topic: "Quadratic equations", exam: ["cbse-board"], make(r) {
    const a = r.int(1, 5), b = r.int(-10, 10), c = r.int(-10, 10); const D = b * b - 4 * a * c;
    const nat = D > 0 ? "two distinct real roots" : D === 0 ? "two equal real roots" : "no real roots";
    return { type: "mcq", difficulty: "medium", q: `What is the nature of the roots of ${a}x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x ${c < 0 ? "−" : "+"} ${Math.abs(c)} = 0?`, options: r.shuffle(["two distinct real roots", "two equal real roots", "no real roots", "infinitely many roots"]), answer: nat, solution: `D = b² − 4ac = ${b * b} − ${4 * a * c} = ${D}. Since D ${D > 0 ? "> 0" : D === 0 ? "= 0" : "< 0"}, it has ${nat}.`, marks: 2, source: SRC("nature of roots", "NCERT Mathematics, Class 10, Chapter 4") };
  } },
  ap: { levels: ["10", "11"], subject: "Maths", topic: "Arithmetic progressions", exam: ["cbse-board"], make(r) {
    const a = r.int(-10, 20), d = r.int(-5, 9) || 3, n = r.int(8, 40);
    const an = a + (n - 1) * d, Sn = (n * (2 * a + (n - 1) * d)) / 2; const ask = r.pick(["term", "sum"]);
    return { type: "numeric", difficulty: ask === "sum" ? "hard" : "medium", q: ask === "term" ? `Find the ${n}th term of the AP ${a}, ${a + d}, ${a + 2 * d}, …` : `Find the sum of the first ${n} terms of the AP ${a}, ${a + d}, ${a + 2 * d}, …`, answer: String(ask === "term" ? an : Sn), solution: ask === "term" ? `aₙ = a + (n − 1)d = ${a} + ${n - 1} × ${d} = ${an}.` : `Sₙ = n/2 × [2a + (n − 1)d] = ${n}/2 × [${2 * a} + ${(n - 1) * d}] = ${Sn}.`, marks: 3, source: SRC("arithmetic progressions", "NCERT Mathematics, Class 10, Chapter 5") };
  } },
  trig: { levels: ["10", "11"], subject: "Maths", topic: "Trigonometry", exam: ["cbse-board"], make(r) {
    const T = { "sin 30°": "1/2", "cos 60°": "1/2", "tan 45°": "1", "sin 60°": "√3/2", "cos 30°": "√3/2", "tan 60°": "√3", "tan 30°": "1/√3", "sin 45°": "1/√2", "cos 0°": "1", "sin 90°": "1", "cos 90°": "0" };
    const k = r.pick(Object.keys(T));
    return { type: "mcq", difficulty: "easy", q: `What is the value of ${k}?`, ...mcq(r, T[k], r.shuffle(["1/2", "√3/2", "1", "1/√2", "√3", "0", "1/√3"].filter((x) => x !== T[k])).slice(0, 3)), solution: `From the standard trigonometric table, ${k} = ${T[k]}.`, marks: 1, source: SRC("trigonometric ratios", "NCERT Mathematics, Class 10, Chapter 8") };
  } },
  distance: { levels: ["10", "11"], subject: "Maths", topic: "Coordinate geometry", exam: ["cbse-board"], make(r) {
    const trip = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]); const x1 = r.int(-5, 5), y1 = r.int(-5, 5);
    const x2 = x1 + trip[0] * (r.next() > 0.5 ? 1 : -1), y2 = y1 + trip[1] * (r.next() > 0.5 ? 1 : -1);
    return { type: "mcq", difficulty: "medium", q: `Find the distance between (${x1}, ${y1}) and (${x2}, ${y2}).`, ...mcq(r, trip[2], [trip[0] + trip[1], trip[2] + 1, trip[2] * trip[2]]), solution: `d = √[(${x2} − ${x1})² + (${y2} − ${y1})²] = √(${trip[0] ** 2} + ${trip[1] ** 2}) = √${trip[2] ** 2} = ${trip[2]}.`, marks: 2, source: SRC("distance formula", "NCERT Mathematics, Class 10, Chapter 7") };
  } },
  prob: { levels: ["9", "10", "11"], subject: "Maths", topic: "Probability", exam: ["cbse-board"], make(r) {
    const red = r.int(2, 9), blue = r.int(2, 9), green = r.int(1, 6), t = red + blue + green; const c = r.pick([["red", red], ["blue", blue], ["green", green]]);
    return { type: "mcq", difficulty: "easy", q: `A bag has ${red} red, ${blue} blue and ${green} green balls. One ball is drawn at random. What is the probability that it is ${c[0]}?`, ...mcq(r, frac(c[1], t), [frac(c[1], t - c[1]), frac(1, 3), frac(t - c[1], t)]), solution: `Favourable outcomes = ${c[1]}, total = ${t}. P = ${c[1]}/${t} = ${frac(c[1], t)}.`, marks: 1, source: SRC("probability", "NCERT Mathematics, Class 10, Chapter 14") };
  } },
  // Science numericals
  speed: { levels: ["7", "9"], subject: "Physics", topic: "Motion", make(r) {
    const v = r.int(2, 30), t = r.int(2, 20);
    return { type: "numeric", difficulty: "easy", q: `A cyclist moves at a steady ${v} m/s for ${t} s. How far does the cyclist travel?`, answer: `${v * t} m`, solution: `Distance = speed × time = ${v} × ${t} = ${v * t} m.`, marks: 1, source: SRC("speed, distance and time", "NCERT Science, Class 9, Motion") };
  } },
  kinematics: { levels: ["9", "11"], subject: "Physics", topic: "Equations of motion", exam: ["cbse-board", "jee-main", "neet"], make(r) {
    const u = r.int(0, 20), a = r.int(1, 6), t = r.int(2, 10); const v = u + a * t, s = u * t + (a * t * t) / 2;
    const ask = r.pick(["v", "s"]);
    return { type: "numeric", difficulty: "medium", q: `A car starts with velocity ${u} m/s and accelerates uniformly at ${a} m/s² for ${t} s. Find its ${ask === "v" ? "final velocity" : "displacement"}.`, answer: ask === "v" ? `${v} m/s` : `${s} m`, solution: ask === "v" ? `v = u + at = ${u} + ${a} × ${t} = ${v} m/s.` : `s = ut + ½at² = ${u} × ${t} + ½ × ${a} × ${t * t} = ${s} m.`, marks: 2, source: SRC("equations of motion", "NCERT Physics, Class 11, Motion in a Straight Line") };
  } },
  ohm: { levels: ["10", "12"], subject: "Physics", topic: "Electricity", exam: ["cbse-board", "neet"], make(r) {
    const I = r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]), R = r.int(2, 40); const V = I * R; const ask = r.pick(["V", "P"]);
    return { type: "numeric", difficulty: ask === "P" ? "medium" : "easy", q: ask === "V" ? `A current of ${I} A flows through a ${R} Ω resistor. What is the potential difference across it?` : `A current of ${I} A flows through a ${R} Ω resistor. How much power does it dissipate?`, answer: ask === "V" ? `${V} V` : `${I * I * R} W`, solution: ask === "V" ? `V = IR = ${I} × ${R} = ${V} V.` : `P = I²R = ${I}² × ${R} = ${I * I * R} W.`, marks: 2, source: SRC("Ohm's law", "NCERT Science, Class 10, Electricity") };
  } },
  molar: { levels: ["9", "11"], subject: "Chemistry", topic: "Mole concept", exam: ["cbse-board", "jee-main", "neet"], make(r) {
    const M = { H2O: 18, CO2: 44, NaCl: 58.5, CH4: 16, NH3: 17, O2: 32, CaCO3: 100, H2SO4: 98, C6H12O6: 180 };
    const f = r.pick(Object.keys(M)), n = r.pick([0.5, 1, 2, 2.5, 3, 4]); const m = +(M[f] * n).toFixed(1);
    return { type: "numeric", difficulty: "medium", q: `What is the mass of ${n} mol of ${f}? (Molar mass of ${f} = ${M[f]} g/mol)`, answer: `${m} g`, solution: `Mass = moles × molar mass = ${n} × ${M[f]} = ${m} g.`, marks: 2, source: SRC("mole concept", "NCERT Chemistry, Class 11, Some Basic Concepts of Chemistry") };
  } },
  // Senior secondary and university
  derivative: { levels: ["12", "ug"], subject: "Maths", topic: "Differentiation", exam: ["cbse-board", "jee-main"], make(r) {
    const a = r.int(1, 9), n = r.int(2, 6), b = r.int(1, 9), c = r.int(-9, 9);
    return { type: "mcq", difficulty: "medium", q: `Differentiate f(x) = ${a}x^${n} + ${b}x ${c < 0 ? "−" : "+"} ${Math.abs(c)} with respect to x.`, ...mcq(r, `${a * n}x^${n - 1} + ${b}`, [`${a}x^${n - 1} + ${b}`, `${a * n}x^${n} + ${b}`, `${a * n}x^${n - 1}`]), solution: `d/dx(${a}x^${n}) = ${a * n}x^${n - 1}, d/dx(${b}x) = ${b}, and the constant goes to 0. So f′(x) = ${a * n}x^${n - 1} + ${b}.`, marks: 2, source: SRC("differentiation", "NCERT Mathematics, Class 12, Continuity and Differentiability") };
  } },
  integral: { levels: ["12", "ug"], subject: "Maths", topic: "Integration", exam: ["cbse-board", "jee-main"], make(r) {
    const n = r.int(1, 4), up = r.int(1, 4); const val = up ** (n + 1) / (n + 1);
    return { type: "mcq", difficulty: "hard", q: `Evaluate ∫₀^${up} x^${n} dx.`, ...mcq(r, frac(up ** (n + 1), n + 1), [frac(up ** n, n), frac(up ** (n + 1), n), String(up ** (n + 1))]), solution: `∫x^${n} dx = x^${n + 1}/${n + 1}. From 0 to ${up}: ${up}^${n + 1}/${n + 1} = ${frac(up ** (n + 1), n + 1)}${Number.isInteger(val) ? "" : ` ≈ ${val.toFixed(3)}`}.`, marks: 3, source: SRC("definite integrals", "NCERT Mathematics, Class 12, Integrals") };
  } },
  matrix: { levels: ["12", "ug"], subject: "Maths", topic: "Determinants", exam: ["cbse-board", "jee-main"], make(r) {
    const [a, b, c, d] = [r.int(-6, 9), r.int(-6, 9), r.int(-6, 9), r.int(-6, 9)];
    return { type: "mcq", difficulty: "easy", q: `Find the determinant of the matrix [[${a}, ${b}], [${c}, ${d}]].`, ...mcq(r, a * d - b * c, [a * d + b * c, a * b - c * d, b * c - a * d]), solution: `|A| = ad − bc = (${a})(${d}) − (${b})(${c}) = ${a * d - b * c}.`, marks: 1, source: SRC("determinants", "NCERT Mathematics, Class 12, Determinants") };
  } },
  binary: { levels: ["ug", "11"], subject: "Computer science", topic: "Number systems", exam: ["gate"], make(r) {
    const n = r.int(5, 255);
    return { type: "mcq", difficulty: "easy", q: `Convert ${n} (decimal) to binary.`, ...mcq(r, n.toString(2), [(n + 1).toString(2), (n - 1).toString(2), n.toString(2).split("").reverse().join("")]), solution: `Divide by 2 repeatedly and read the remainders upward: ${n}₁₀ = ${n.toString(2)}₂.`, marks: 1, source: SRC("number systems", "NCERT Computer Science, Class 11, Data Representation") };
  } },
  complexity: { levels: ["ug"], subject: "Computer science", topic: "Algorithms", exam: ["gate"], make(r) {
    const C = [["binary search on a sorted array", "O(log n)"], ["linear search", "O(n)"], ["merge sort", "O(n log n)"], ["bubble sort (worst case)", "O(n²)"], ["accessing an array element by index", "O(1)"], ["building a heap from n elements", "O(n)"], ["BFS on a graph with V vertices and E edges", "O(V + E)"]];
    const [t, a] = r.pick(C);
    return { type: "mcq", difficulty: "medium", q: `What is the time complexity of ${t}?`, ...mcq(r, a, r.shuffle(["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(V + E)"].filter((x) => x !== a)).slice(0, 3)), solution: `${t[0].toUpperCase() + t.slice(1)} runs in ${a}.`, marks: 1, source: SRC("algorithm analysis", "GATE CS syllabus, Algorithms") };
  } },
  interest: { levels: ["8", "11", "ug"], subject: "Maths", topic: "Compound interest", make(r) {
    const P = r.int(5, 50) * 1000, R = r.pick([5, 8, 10, 12, 20]), n = r.int(2, 3); const A = Math.round(P * (1 + R / 100) ** n);
    return { type: "numeric", difficulty: "hard", q: `Find the amount on ₹${P.toLocaleString("en-IN")} at ${R}% per annum compounded annually for ${n} years.`, answer: `₹${A.toLocaleString("en-IN")}`, solution: `A = P(1 + R/100)ⁿ = ${P} × (1.${String(R).padStart(2, "0")})^${n} = ₹${A.toLocaleString("en-IN")} (rounded).`, marks: 3, source: SRC("compound interest", "NCERT Mathematics, Class 8, Comparing Quantities") };
  } },
};

// Table-backed generators: facts from fixed reference tables, so the answer is exact.
const ELEMENTS = [["Hydrogen", "H", 1], ["Helium", "He", 2], ["Lithium", "Li", 3], ["Carbon", "C", 6], ["Nitrogen", "N", 7], ["Oxygen", "O", 8], ["Fluorine", "F", 9], ["Neon", "Ne", 10], ["Sodium", "Na", 11], ["Magnesium", "Mg", 12], ["Aluminium", "Al", 13], ["Silicon", "Si", 14], ["Phosphorus", "P", 15], ["Sulphur", "S", 16], ["Chlorine", "Cl", 17], ["Argon", "Ar", 18], ["Potassium", "K", 19], ["Calcium", "Ca", 20], ["Iron", "Fe", 26], ["Copper", "Cu", 29], ["Zinc", "Zn", 30], ["Silver", "Ag", 47], ["Gold", "Au", 79], ["Mercury", "Hg", 80], ["Lead", "Pb", 82]];
const CAPITALS = [["Karnataka", "Bengaluru"], ["Maharashtra", "Mumbai"], ["Tamil Nadu", "Chennai"], ["Kerala", "Thiruvananthapuram"], ["Telangana", "Hyderabad"], ["Andhra Pradesh", "Amaravati"], ["West Bengal", "Kolkata"], ["Gujarat", "Gandhinagar"], ["Rajasthan", "Jaipur"], ["Uttar Pradesh", "Lucknow"], ["Bihar", "Patna"], ["Madhya Pradesh", "Bhopal"], ["Odisha", "Bhubaneswar"], ["Punjab", "Chandigarh"], ["Assam", "Dispur"], ["Jharkhand", "Ranchi"], ["Chhattisgarh", "Raipur"], ["Uttarakhand", "Dehradun"], ["Himachal Pradesh", "Shimla"], ["Goa", "Panaji"], ["Meghalaya", "Shillong"], ["Manipur", "Imphal"], ["Tripura", "Agartala"], ["Sikkim", "Gangtok"], ["Nagaland", "Kohima"], ["Mizoram", "Aizawl"], ["Arunachal Pradesh", "Itanagar"], ["Haryana", "Chandigarh"]];
const UNITS = [["force", "newton (N)"], ["energy", "joule (J)"], ["power", "watt (W)"], ["pressure", "pascal (Pa)"], ["electric current", "ampere (A)"], ["electric charge", "coulomb (C)"], ["potential difference", "volt (V)"], ["resistance", "ohm (Ω)"], ["frequency", "hertz (Hz)"], ["temperature", "kelvin (K)"], ["luminous intensity", "candela (cd)"], ["amount of substance", "mole (mol)"], ["magnetic field", "tesla (T)"]];
const FORMULAS = [["water", "H₂O"], ["carbon dioxide", "CO₂"], ["common salt", "NaCl"], ["ammonia", "NH₃"], ["methane", "CH₄"], ["sulphuric acid", "H₂SO₄"], ["hydrochloric acid", "HCl"], ["baking soda", "NaHCO₃"], ["limestone", "CaCO₃"], ["glucose", "C₆H₁₂O₆"], ["quicklime", "CaO"], ["washing soda", "Na₂CO₃·10H₂O"]];
const OPPOSITES = [["hot", "cold"], ["big", "small"], ["happy", "sad"], ["fast", "slow"], ["day", "night"], ["open", "close"], ["early", "late"], ["light", "heavy"], ["full", "empty"], ["strong", "weak"], ["inside", "outside"], ["friend", "enemy"], ["ancient", "modern"], ["generous", "selfish"], ["victory", "defeat"]];
const PLURALS = [["child", "children"], ["mouse", "mice"], ["tooth", "teeth"], ["foot", "feet"], ["man", "men"], ["box", "boxes"], ["baby", "babies"], ["leaf", "leaves"], ["knife", "knives"], ["sheep", "sheep"], ["bus", "buses"], ["city", "cities"]];
const others = (r, arr, i, ans) => r.shuffle(arr.map((x) => x[i]).filter((x) => x !== ans)).slice(0, 3);

Object.assign(GEN, {
  elements: { levels: ["8", "9", "11"], subject: "Chemistry", topic: "Elements and symbols", make(r) {
    const [n, s, z] = r.pick(ELEMENTS); const ask = r.pick(["symbol", "number"]);
    return ask === "symbol"
      ? { type: "mcq", difficulty: "easy", q: `What is the chemical symbol of ${n}?`, ...mcq(r, s, others(r, ELEMENTS, 1, s)), solution: `${n} has the symbol ${s}${s.length && n[0] !== s[0] ? ` (from its Latin name)` : ""}.`, marks: 1, source: SRC("elements", "NCERT Science, Class 9, Atoms and Molecules") }
      : { type: "mcq", difficulty: "medium", q: `What is the atomic number of ${n}?`, ...mcq(r, z, [z + 1, z - 1 || z + 2, z + 8]), solution: `${n} (${s}) has ${z} protons, so its atomic number is ${z}.`, marks: 1, source: SRC("atomic number", "NCERT Science, Class 9, Structure of the Atom") };
  } },
  capitals: { levels: ["4", "5", "6", "8"], subject: "Social science", topic: "States and capitals", make(r) {
    const [st, c] = r.pick(CAPITALS);
    return { type: "mcq", difficulty: "easy", q: `What is the capital of ${st}?`, ...mcq(r, c, others(r, CAPITALS, 1, c)), solution: `The capital of ${st} is ${c}.`, marks: 1, source: SRC("states and capitals", "Political map of India, Survey of India") };
  } },
  units: { levels: ["9", "11"], subject: "Physics", topic: "Units and measurement", exam: ["neet", "jee-main"], make(r) {
    const [q, u] = r.pick(UNITS);
    return { type: "mcq", difficulty: "easy", q: `What is the SI unit of ${q}?`, ...mcq(r, u, others(r, UNITS, 1, u)), solution: `The SI unit of ${q} is the ${u}.`, marks: 1, source: SRC("SI units", "NCERT Physics, Class 11, Units and Measurement") };
  } },
  formulas: { levels: ["9", "10"], subject: "Chemistry", topic: "Chemical formulae", exam: ["cbse-board"], make(r) {
    const [n, f] = r.pick(FORMULAS);
    return { type: "mcq", difficulty: "medium", q: `What is the chemical formula of ${n}?`, ...mcq(r, f, others(r, FORMULAS, 1, f)), solution: `${n[0].toUpperCase() + n.slice(1)} is ${f}.`, marks: 1, source: SRC("chemical formulae", "NCERT Science, Class 10, Acids, Bases and Salts") };
  } },
  opposites: { levels: ["1", "2", "3", "5"], subject: "English", topic: "Opposites", make(r) {
    const [w, o] = r.pick(OPPOSITES);
    return { type: "mcq", difficulty: w.length > 6 ? "medium" : "easy", q: `What is the opposite of "${w}"?`, ...mcq(r, o, others(r, OPPOSITES, 1, o)), solution: `The opposite of "${w}" is "${o}".`, marks: 1, source: SRC("opposites", "NCERT Marigold / Mridang English readers") };
  } },
  plurals: { levels: ["1", "2", "3", "4"], subject: "English", topic: "Plurals", make(r) {
    const [s, p] = r.pick(PLURALS);
    return { type: "mcq", difficulty: /child|mouse|tooth|foot|sheep/.test(s) ? "medium" : "easy", q: `What is the plural of "${s}"?`, ...mcq(r, p, [s + "s", s + "es", others(r, PLURALS, 1, p)[0]].filter((x) => x !== p)), solution: `The plural of "${s}" is "${p}".`, marks: 1, source: SRC("plurals", "NCERT English grammar, primary") };
  } },
});
