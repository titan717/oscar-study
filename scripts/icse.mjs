// ICSE and ISC question generators. Every numeric question is computed here, so the answer and the working
// always agree. Topics and paper patterns follow the CISCE Regulations and Syllabuses (ICSE Class IX-X, ISC XI-XII)
// and the CISCE curriculum for Classes I-VIII.
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d) || 1; n /= g; d /= g; if (d < 0) { n = -n; d = -d; } return d === 1 ? `${n}` : `${n}/${d}`; };
const fmt = (x, dp = 2) => { const v = Math.round(x * 10 ** dp) / 10 ** dp; return Number.isInteger(v) ? String(v) : String(v); };
const inr = (x) => `₹${Number(fmt(x)).toLocaleString("en-IN")}`;

/** Four distinct options with the answer somewhere among them. Returns null when distractors collide. */
function mcq(r, answer, wrongs) {
  const a = String(answer);
  const set = [a, ...[...new Set(wrongs.map(String))].filter((x) => x !== a && x !== "NaN" && x !== "undefined" && x !== "Infinity")];
  if (set.length < 4) return null;
  return { options: r.shuffle(set.slice(0, 4)), answer: a };
}
const SRC = (subject, topic, cls) => ({ kind: "generated", name: `Chalk practice set, ${topic}`, ref: `CISCE ${cls} syllabus, ${subject}` });
const ICSE = (l) => (/^(11|12)$/.test(l) ? "ISC" : "ICSE");

// name, formula, molar mass (g/mol)
const COMPOUNDS = [["water", "H₂O", 18], ["carbon dioxide", "CO₂", 44], ["ammonia", "NH₃", 17], ["methane", "CH₄", 16], ["sodium chloride", "NaCl", 58.5], ["calcium carbonate", "CaCO₃", 100], ["sulphuric acid", "H₂SO₄", 98], ["sodium hydroxide", "NaOH", 40], ["oxygen gas", "O₂", 32], ["nitrogen gas", "N₂", 28], ["hydrogen chloride", "HCl", 36.5], ["glucose", "C₆H₁₂O₆", 180]];
// symbol, Z, name
const ELEMENTS = [["H", 1, "hydrogen"], ["He", 2, "helium"], ["Li", 3, "lithium"], ["Be", 4, "beryllium"], ["B", 5, "boron"], ["C", 6, "carbon"], ["N", 7, "nitrogen"], ["O", 8, "oxygen"], ["F", 9, "fluorine"], ["Ne", 10, "neon"], ["Na", 11, "sodium"], ["Mg", 12, "magnesium"], ["Al", 13, "aluminium"], ["Si", 14, "silicon"], ["P", 15, "phosphorus"], ["S", 16, "sulphur"], ["Cl", 17, "chlorine"], ["Ar", 18, "argon"], ["K", 19, "potassium"], ["Ca", 20, "calcium"]];
const shells = (z) => { const cap = [2, 8, 8, 2]; const out = []; let left = z; for (const c of cap) { if (left <= 0) break; out.push(Math.min(c, left)); left -= c; } return out; };
const groupOf = (z) => { const s = shells(z); const v = s[s.length - 1]; if (z === 2) return 18; if (s.length === 1) return 1; return v <= 2 ? v : v + 10; };

export const GEN_ICSE = {
  // ---------- Mathematics, ICSE IX-X ----------
  gst: { levels: ["10"], subject: "Mathematics", topic: "Goods and Services Tax", make(r) {
    const price = r.int(4, 90) * 100, rate = r.pick([5, 12, 18, 28]); const tax = (price * rate) / 100;
    const ask = r.pick(["CGST", "total"]);
    const ans = ask === "CGST" ? tax / 2 : price + tax;
    return { type: "mcq", difficulty: "easy", q: `A shopkeeper sells an article within the same state for ${inr(price)}. GST is ${rate}%. Find ${ask === "CGST" ? "the CGST charged" : "the amount the customer pays"}.`, ...mcq(r, inr(ans), ask === "CGST" ? [inr(tax), inr(tax / 4), inr(price * rate / 200 + 50)] : [inr(price + tax / 2), inr(price - tax), inr(price + tax * 2)]), solution: `For an intra-state sale, GST ${rate}% splits into CGST ${rate / 2}% and SGST ${rate / 2}%. Total tax = ${rate}% of ${inr(price)} = ${inr(tax)}. CGST = ${inr(tax / 2)}. Amount paid = ${inr(price)} + ${inr(tax)} = ${inr(price + tax)}.`, marks: 3, source: SRC("Mathematics", "GST", "ICSE Class X") };
  } },
  rd: { levels: ["10"], subject: "Mathematics", topic: "Banking (recurring deposit)", make(r) {
    const p = r.int(2, 20) * 100, n = r.pick([12, 24, 36]), rate = r.pick([6, 8, 9, 10, 12]);
    const i = (p * (n * (n + 1)) / 2 * rate) / (100 * 12); const mv = p * n + i;
    const ask = r.pick(["interest", "maturity value"]);
    return { type: "mcq", difficulty: "medium", q: `Ravi deposits ${inr(p)} per month in a recurring deposit account for ${n / 12} year${n > 12 ? "s" : ""} at ${rate}% per annum. Find the ${ask}.`, ...mcq(r, inr(ask === "interest" ? i : mv), ask === "interest" ? [inr(i * 2), inr((p * n * rate) / 100), inr(i / 2)] : [inr(p * n), inr(p * n + i * 2), inr(mv + p)]), solution: `Qualifying principal = P × n(n + 1)/2 = ${p} × ${n}×${n + 1}/2 = ${inr(p * n * (n + 1) / 2)} for 1 month. Interest = that × ${rate}/100 × 1/12 = ${inr(i)}. Maturity value = P × n + I = ${inr(p * n)} + ${inr(i)} = ${inr(mv)}.`, marks: 3, source: SRC("Mathematics", "banking", "ICSE Class X") };
  } },
  shares: { levels: ["10"], subject: "Mathematics", topic: "Shares and dividend", make(r) {
    const fv = r.pick([10, 20, 50, 100]), mv = fv + r.int(-2, 8) * (fv / 10), n = r.int(5, 40) * 10, d = r.pick([5, 6, 8, 10, 12, 15]);
    const div = (fv * d / 100) * n; const ret = (fv * d) / mv;
    const ask = r.pick(["dividend", "return"]);
    return { type: "mcq", difficulty: "medium", q: ask === "dividend" ? `A man buys ${n} shares of ${inr(fv)} each at ${inr(mv)}. The company pays a ${d}% dividend. Find his annual dividend.` : `A ${inr(fv)} share paying a ${d}% dividend is bought at ${inr(mv)}. Find the rate of return on the investment.`, ...mcq(r, ask === "dividend" ? inr(div) : `${fmt(ret)}%`, ask === "dividend" ? [inr(mv * d / 100 * n), inr(div / 2), inr(div + fv * n / 10)] : [`${d}%`, `${fmt((mv * d) / fv)}%`, `${fmt(ret + 2)}%`]), solution: ask === "dividend" ? `Dividend is paid on face value: ${d}% of ${inr(fv)} = ${inr(fv * d / 100)} per share. For ${n} shares: ${inr(div)}.` : `Dividend per share = ${d}% of ${inr(fv)} = ${inr(fv * d / 100)}. Return = ${fv * d / 100}/${mv} × 100 = ${fmt(ret)}%.`, marks: 3, source: SRC("Mathematics", "shares and dividend", "ICSE Class X") };
  } },
  remainder: { levels: ["10"], subject: "Mathematics", topic: "Factorisation (remainder theorem)", make(r) {
    const a = r.int(-5, 5), b = r.int(-9, 9), c = r.int(-12, 12), k = r.pick([-3, -2, -1, 1, 2, 3]);
    const f = (x) => x ** 3 + a * x ** 2 + b * x + c; const ans = f(k);
    const poly = `x³ ${a < 0 ? "−" : "+"} ${Math.abs(a)}x² ${b < 0 ? "−" : "+"} ${Math.abs(b)}x ${c < 0 ? "−" : "+"} ${Math.abs(c)}`;
    return { type: "mcq", difficulty: "medium", q: `Find the remainder when ${poly} is divided by (x ${k < 0 ? "+" : "−"} ${Math.abs(k)}).`, ...mcq(r, ans, [f(-k), ans + 2, c]), solution: `By the remainder theorem the remainder is f(${k}) = (${k})³ + (${a})(${k})² + (${b})(${k}) + (${c}) = ${ans}.`, marks: 3, source: SRC("Mathematics", "remainder theorem", "ICSE Class X") };
  } },
  section: { levels: ["10"], subject: "Mathematics", topic: "Section and mid-point formula", make(r) {
    const m = r.int(1, 4), n = r.int(1, 4); const x1 = r.int(-6, 6), y1 = r.int(-6, 6);
    const x2 = x1 + (m + n) * r.int(-2, 2), y2 = y1 + (m + n) * r.int(-2, 2) || y1 + (m + n);
    const X = (m * x2 + n * x1) / (m + n), Y = (m * y2 + n * y1) / (m + n);
    return { type: "mcq", difficulty: "medium", q: `Find the point that divides the join of A(${x1}, ${y1}) and B(${x2}, ${y2}) internally in the ratio ${m} : ${n}.`, ...mcq(r, `(${X}, ${Y})`, [`(${(n * x2 + m * x1) / (m + n)}, ${(n * y2 + m * y1) / (m + n)})`, `(${(x1 + x2) / 2}, ${(y1 + y2) / 2})`, `(${X + 1}, ${Y - 1})`]), solution: `x = (m·x₂ + n·x₁)/(m + n) = (${m}×${x2} + ${n}×${x1})/${m + n} = ${X}. y = (${m}×${y2} + ${n}×${y1})/${m + n} = ${Y}.`, marks: 3, source: SRC("Mathematics", "section formula", "ICSE Class X") };
  } },
  slope: { levels: ["10"], subject: "Mathematics", topic: "Equation of a line", make(r) {
    const x1 = r.int(-5, 5), y1 = r.int(-5, 5), dx = r.pick([1, 2, 3, 4, -1, -2]), dy = r.int(-6, 6);
    const s = frac(dy, dx);
    return { type: "mcq", difficulty: "easy", q: `Find the slope of the line through (${x1}, ${y1}) and (${x1 + dx}, ${y1 + dy}).`, ...mcq(r, s, [frac(dx, dy || 1), frac(-dy, dx), frac(dy + 1, dx)]), solution: `Slope = (y₂ − y₁)/(x₂ − x₁) = ${dy}/${dx} = ${s}.`, marks: 2, source: SRC("Mathematics", "equation of a line", "ICSE Class X") };
  } },
  matrix2: { levels: ["10"], subject: "Mathematics", topic: "Matrices", make(r) {
    const [a, b, c, d, e, f, g, h] = Array.from({ length: 8 }, () => r.int(-4, 5));
    const p11 = a * e + b * g, p12 = a * f + b * h;
    return { type: "mcq", difficulty: "medium", q: `A = [[${a}, ${b}], [${c}, ${d}]] and B = [[${e}, ${f}], [${g}, ${h}]]. Find the first row of AB.`, ...mcq(r, `[${p11}, ${p12}]`, [`[${a * e}, ${b * h}]`, `[${a * e + c * g}, ${a * f + c * h}]`, `[${p11 + 1}, ${p12}]`]), solution: `Row 1 of AB = [a·e + b·g, a·f + b·h] = [${a}×${e} + ${b}×${g}, ${a}×${f} + ${b}×${h}] = [${p11}, ${p12}].`, marks: 3, source: SRC("Mathematics", "matrices", "ICSE Class X") };
  } },
  gp: { levels: ["10", "11"], subject: "Mathematics", topic: "Geometric progression", make(r) {
    const a = r.int(1, 6), q = r.pick([2, 3, -2]), n = r.int(4, 8); const t = a * q ** (n - 1);
    return { type: "mcq", difficulty: "medium", q: `Find the ${n}th term of the G.P. ${a}, ${a * q}, ${a * q * q}, …`, ...mcq(r, t, [a * q ** n, a * q ** (n - 2), t + a]), solution: `tₙ = a·rⁿ⁻¹ = ${a} × (${q})^${n - 1} = ${t}.`, marks: 2, source: SRC("Mathematics", "geometric progression", ICSE("10") === "ICSE" ? "ICSE Class X" : "ISC") };
  } },
  solids: { levels: ["10"], subject: "Mathematics", topic: "Mensuration (cylinder, cone, sphere)", make(r) {
    const R = 7 * r.int(1, 3), h = r.int(2, 12) * 3; const kind = r.pick(["cylinder", "cone", "sphere"]);
    const v = kind === "cylinder" ? (22 / 7) * R * R * h : kind === "cone" ? (1 / 3) * (22 / 7) * R * R * h : (4 / 3) * (22 / 7) * R ** 3;
    const q = kind === "sphere" ? `Find the volume of a sphere of radius ${R} cm. Take π = 22/7.` : `Find the volume of a ${kind} of radius ${R} cm and height ${h} cm. Take π = 22/7.`;
    const formula = kind === "cylinder" ? "V = πr²h" : kind === "cone" ? "V = ⅓πr²h" : "V = ⁴⁄₃πr³";
    return { type: "mcq", difficulty: "medium", q, ...mcq(r, `${fmt(v)} cm³`, [`${fmt(v * 3)} cm³`, `${fmt(v / 2)} cm³`, `${fmt((22 / 7) * R * h * 2)} cm³`]), solution: `${formula}. Substituting r = ${R}${kind === "sphere" ? "" : `, h = ${h}`}: V = ${fmt(v)} cm³.`, marks: 3, source: SRC("Mathematics", "mensuration", "ICSE Class X") };
  } },
  mean: { levels: ["9", "10"], subject: "Mathematics", topic: "Statistics (mean and median)", make(r) {
    const n = r.pick([5, 7]); const xs = Array.from({ length: n }, () => r.int(2, 40)); const ask = r.pick(["mean", "median"]);
    const sorted = [...xs].sort((a, b) => a - b); const mean = xs.reduce((a, b) => a + b, 0) / n; const med = sorted[(n - 1) / 2];
    const ans = ask === "mean" ? fmt(mean) : med;
    return { type: "mcq", difficulty: "easy", q: `Find the ${ask} of ${xs.join(", ")}.`, ...mcq(r, ans, ask === "mean" ? [med, fmt(mean + 1), fmt(xs.reduce((a, b) => a + b, 0) / (n - 1))] : [xs[(n - 1) / 2], fmt(mean), sorted[(n - 1) / 2 + 1]]), solution: ask === "mean" ? `Sum = ${xs.reduce((a, b) => a + b, 0)}, n = ${n}. Mean = ${fmt(mean)}.` : `Arrange in order: ${sorted.join(", ")}. The middle (${(n + 1) / 2}th) value is ${med}.`, marks: 2, source: SRC("Mathematics", "statistics", "ICSE Class X") };
  } },
  logs: { levels: ["9"], subject: "Mathematics", topic: "Logarithms", make(r) {
    const b = r.pick([2, 3, 5, 10]), n = r.int(2, b === 10 ? 4 : 5); const x = b ** n;
    return { type: "mcq", difficulty: "easy", q: `Evaluate log${b === 10 ? "" : `₍${b}₎`} ${x}${b === 10 ? " (base 10)" : ""}.`, ...mcq(r, n, [n + 1, n - 1, x / b]), solution: `${b}^${n} = ${x}, so log base ${b} of ${x} = ${n}.`, marks: 2, source: SRC("Mathematics", "logarithms", "ICSE Class IX") };
  } },
  indices: { levels: ["9", "8"], subject: "Mathematics", topic: "Indices", make(r) {
    const b = r.pick([2, 3, 5]), p = r.int(2, 6), q = r.int(1, 5), s = r.int(1, 4); const e = p + q - s;
    return { type: "mcq", difficulty: "easy", q: `Simplify ${b}^${p} × ${b}^${q} ÷ ${b}^${s}.`, ...mcq(r, `${b}^${e}`, [`${b}^${p * q - s}`, `${b}^${p + q + s}`, `${b}^${p - q + s}`]), solution: `Add powers when multiplying and subtract when dividing: ${p} + ${q} − ${s} = ${e}. Answer ${b}^${e}.`, marks: 2, source: SRC("Mathematics", "indices", "ICSE Class IX") };
  } },
  pythag: { levels: ["7", "8", "9"], subject: "Mathematics", topic: "Pythagoras theorem", make(r) {
    const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]]); const k = r.int(1, 4);
    return { type: "mcq", difficulty: "easy", q: `The two shorter sides of a right-angled triangle are ${a * k} cm and ${b * k} cm. Find the hypotenuse.`, ...mcq(r, `${c * k} cm`, [`${(a + b) * k} cm`, `${c * k + 1} cm`, `${b * k + 1} cm`]), solution: `h² = ${a * k}² + ${b * k}² = ${(a * k) ** 2 + (b * k) ** 2}, so h = ${c * k} cm.`, marks: 2, source: SRC("Mathematics", "Pythagoras theorem", "CISCE Class VIII") };
  } },
  si: { levels: ["7", "8"], subject: "Mathematics", topic: "Simple interest", make(r) {
    const p = r.int(5, 50) * 200, rate = r.pick([4, 5, 6, 8, 10, 12]), t = r.int(2, 5); const i = (p * rate * t) / 100;
    return { type: "mcq", difficulty: "easy", q: `Find the simple interest on ${inr(p)} at ${rate}% per annum for ${t} years.`, ...mcq(r, inr(i), [inr(i / t), inr(p + i), inr(i * 2)]), solution: `SI = P × R × T / 100 = ${p} × ${rate} × ${t} / 100 = ${inr(i)}.`, marks: 2, source: SRC("Mathematics", "simple interest", "CISCE Class VIII") };
  } },
  profit: { levels: ["7", "8"], subject: "Mathematics", topic: "Profit, loss and discount", make(r) {
    const cp = r.int(4, 80) * 25, pct = r.pick([5, 10, 12, 15, 20, 25]), gain = r.next() > 0.4; const sp = cp * (1 + (gain ? pct : -pct) / 100);
    return { type: "mcq", difficulty: "easy", q: `An article bought for ${inr(cp)} is sold at a ${pct}% ${gain ? "profit" : "loss"}. Find the selling price.`, ...mcq(r, inr(sp), [inr(cp * (1 + (gain ? -pct : pct) / 100)), inr(cp + pct), inr(sp + cp / 10)]), solution: `SP = CP × (100 ${gain ? "+" : "−"} ${pct})/100 = ${cp} × ${100 + (gain ? pct : -pct)}/100 = ${inr(sp)}.`, marks: 2, source: SRC("Mathematics", "profit and loss", "CISCE Class VIII") };
  } },
  heights: { levels: ["10"], subject: "Mathematics", topic: "Heights and distances", make(r) {
    const d = r.int(2, 30) * 5;
    return { type: "mcq", difficulty: "medium", q: `From a point ${d} m from the foot of a tower, the angle of elevation of its top is 45°. Find the height of the tower.`, ...mcq(r, `${d} m`, [`${d * 2} m`, `${d}√3 m`, `${d / 2} m`]), solution: `tan 45° = h/${d} and tan 45° = 1, so h = ${d} m.`, marks: 3, source: SRC("Mathematics", "heights and distances", "ICSE Class X") };
  } },
  ratio: { levels: ["10"], subject: "Mathematics", topic: "Ratio and proportion", make(r) {
    const a = r.int(1, 9), b = r.int(1, 9); const A = a * a, B = b * b; if (A === B) return null;
    return { type: "mcq", difficulty: "easy", q: `Find the mean proportional between ${A} and ${B}.`, ...mcq(r, a * b, [(A + B) / 2, A * B, a + b]), solution: `Mean proportional = √(${A} × ${B}) = √${A * B} = ${a * b}.`, marks: 2, source: SRC("Mathematics", "ratio and proportion", "ICSE Class X") };
  } },
  // ---------- Physics, ICSE IX-X ----------
  work: { levels: ["9", "10"], subject: "Physics", topic: "Work, energy and power", make(r) {
    const F = r.int(2, 50) * 10, d = r.int(2, 20), t = r.pick([2, 4, 5, 10]); const W = F * d; const ask = r.pick(["work", "power"]);
    return { type: "mcq", difficulty: "easy", q: `A force of ${F} N moves a box ${d} m along its direction in ${t} s. Find the ${ask === "work" ? "work done" : "power developed"}.`, ...mcq(r, ask === "work" ? `${W} J` : `${fmt(W / t)} W`, ask === "work" ? [`${F + d} J`, `${fmt(W / t)} J`, `${W * 2} J`] : [`${W} W`, `${fmt(W * t)} W`, `${fmt(F / t)} W`]), solution: `W = F × d = ${F} × ${d} = ${W} J. P = W/t = ${W}/${t} = ${fmt(W / t)} W.`, marks: 2, source: SRC("Physics", "work, energy and power", "ICSE Class X") };
  } },
  ke: { levels: ["9", "10"], subject: "Physics", topic: "Work, energy and power", make(r) {
    const m = r.int(1, 20), v = r.int(2, 20); const ke = 0.5 * m * v * v;
    return { type: "mcq", difficulty: "easy", q: `Find the kinetic energy of a ${m} kg body moving at ${v} m/s.`, ...mcq(r, `${fmt(ke)} J`, [`${m * v} J`, `${fmt(ke * 2)} J`, `${fmt(m * v * v * 2)} J`]), solution: `KE = ½mv² = ½ × ${m} × ${v}² = ${fmt(ke)} J.`, marks: 2, source: SRC("Physics", "kinetic energy", "ICSE Class X") };
  } },
  moment: { levels: ["10"], subject: "Physics", topic: "Force (moment of a force)", make(r) {
    const F = r.int(2, 40), d = r.pick([0.1, 0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.5, 2]); const M = F * d;
    return { type: "mcq", difficulty: "easy", q: `A force of ${F} N acts at a perpendicular distance of ${d} m from the pivot. Find the moment of the force.`, ...mcq(r, `${fmt(M)} N m`, [`${fmt(F / d)} N m`, `${fmt(F + d)} N m`, `${fmt(M * 10)} N m`]), solution: `Moment = F × perpendicular distance = ${F} × ${d} = ${fmt(M)} N m.`, marks: 2, source: SRC("Physics", "moment of force", "ICSE Class X") };
  } },
  machines: { levels: ["10"], subject: "Physics", topic: "Machines", make(r) {
    const L = r.int(10, 100) * 10, E = r.int(2, 9) * 25; if (E >= L) return null; const vr = r.pick([4, 5, 6, 8, 10]); const ma = L / E; const eff = (ma / vr) * 100; if (eff > 100 || eff < 45) return null;
    return { type: "mcq", difficulty: "medium", q: `A machine lifts a load of ${L} N with an effort of ${E} N. Its velocity ratio is ${vr}. Find its efficiency.`, ...mcq(r, `${fmt(eff)}%`, [`${fmt(ma * 10)}%`, `${fmt((vr / ma) * 100)}%`, `${fmt(eff / 2)}%`]), solution: `MA = load/effort = ${L}/${E} = ${fmt(ma)}. Efficiency = MA/VR × 100 = ${fmt(ma)}/${vr} × 100 = ${fmt(eff)}%.`, marks: 3, source: SRC("Physics", "machines", "ICSE Class X") };
  } },
  refraction: { levels: ["10"], subject: "Physics", topic: "Refraction of light", make(r) {
    const [m, n] = r.pick([["glass", 1.5], ["water", 1.33], ["diamond", 2.4], ["a plastic", 1.6], ["a liquid", 1.25]]); const v = 3e8 / n;
    return { type: "mcq", difficulty: "medium", q: `The refractive index of ${m} is ${n}. Find the speed of light in it (c = 3 × 10⁸ m/s).`, ...mcq(r, `${fmt(v / 1e8)} × 10⁸ m/s`, [`${fmt(3 * n)} × 10⁸ m/s`, `${fmt(3 / n + 0.5)} × 10⁸ m/s`, `3 × 10⁸ m/s`]), solution: `n = c/v, so v = c/n = 3 × 10⁸ / ${n} = ${fmt(v / 1e8)} × 10⁸ m/s.`, marks: 2, source: SRC("Physics", "refraction", "ICSE Class X") };
  } },
  lens: { levels: ["10"], subject: "Physics", topic: "Lenses", make(r) {
    const f = r.pick([10, 20, 25, 40, 50, 100, -20, -25, -50]); const P = 100 / f;
    return { type: "mcq", difficulty: "easy", q: `Find the power of a ${f > 0 ? "convex" : "concave"} lens of focal length ${Math.abs(f)} cm.`, ...mcq(r, `${fmt(P)} D`, [`${fmt(-P)} D`, `${fmt(f / 100)} D`, `${fmt(P * 10)} D`]), solution: `P = 1/f (in metres) = 100/${f} = ${fmt(P)} D. A ${f > 0 ? "convex lens has positive" : "concave lens has negative"} power.`, marks: 2, source: SRC("Physics", "lenses", "ICSE Class X") };
  } },
  heat: { levels: ["10"], subject: "Physics", topic: "Calorimetry", make(r) {
    const [mat, c] = r.pick([["water", 4200], ["aluminium", 900], ["copper", 400], ["iron", 450]]); const m = r.pick([0.2, 0.5, 1, 2, 0.25]), dT = r.int(5, 60); const Q = m * c * dT;
    return { type: "mcq", difficulty: "medium", q: `How much heat is needed to raise the temperature of ${m} kg of ${mat} by ${dT} °C? (c = ${c} J kg⁻¹ K⁻¹)`, ...mcq(r, `${fmt(Q)} J`, [`${fmt(c * dT)} J`, `${fmt(Q * 2)} J`, `${fmt(m * c)} J`]), solution: `Q = mcΔT = ${m} × ${c} × ${dT} = ${fmt(Q)} J.`, marks: 2, source: SRC("Physics", "calorimetry", "ICSE Class X") };
  } },
  echo: { levels: ["10", "9"], subject: "Physics", topic: "Sound (echo)", make(r) {
    const v = r.pick([320, 330, 340, 350]), t = r.pick([0.5, 1, 1.2, 1.5, 2, 3, 4]); const d = (v * t) / 2;
    return { type: "mcq", difficulty: "medium", q: `A person hears the echo of a clap ${t} s after clapping. If sound travels at ${v} m/s, how far is the reflecting wall?`, ...mcq(r, `${fmt(d)} m`, [`${fmt(v * t)} m`, `${fmt(d / 2)} m`, `${fmt(v / t)} m`]), solution: `Sound goes to the wall and back: 2d = v × t, so d = ${v} × ${t} / 2 = ${fmt(d)} m.`, marks: 2, source: SRC("Physics", "sound", "ICSE Class X") };
  } },
  kwh: { levels: ["10"], subject: "Physics", topic: "Household circuits (electrical energy)", make(r) {
    const W = r.pick([40, 60, 100, 200, 500, 1000, 1500, 2000]), h = r.int(2, 10), days = 30, rate = r.pick([5, 6, 7, 8]); const kwh = (W * h * days) / 1000;
    return { type: "mcq", difficulty: "medium", q: `A ${W} W appliance runs ${h} hours a day for ${days} days. At ${inr(rate)} per kWh, what does it cost?`, ...mcq(r, inr(kwh * rate), [inr(kwh), inr((W * h * rate) / 1000), inr(kwh * rate * 2)]), solution: `Energy = ${W} W × ${h} h × ${days} = ${fmt(kwh)} kWh. Cost = ${fmt(kwh)} × ${rate} = ${inr(kwh * rate)}.`, marks: 3, source: SRC("Physics", "electrical energy", "ICSE Class X") };
  } },
  resist: { levels: ["10", "12"], subject: "Physics", topic: "Current electricity", make(r) {
    const a = r.pick([2, 3, 4, 6, 12]), b = r.pick([3, 4, 6, 12]); const par = r.next() > 0.5; const R = par ? (a * b) / (a + b) : a + b;
    return { type: "mcq", difficulty: "easy", q: `Find the equivalent resistance of ${a} Ω and ${b} Ω connected in ${par ? "parallel" : "series"}.`, ...mcq(r, `${fmt(R)} Ω`, [`${fmt(par ? a + b : (a * b) / (a + b))} Ω`, `${fmt(a * b)} Ω`, `${fmt(Math.abs(a - b) || 1)} Ω`]), solution: par ? `1/R = 1/${a} + 1/${b}, so R = ${a}×${b}/(${a}+${b}) = ${fmt(R)} Ω.` : `In series R = ${a} + ${b} = ${R} Ω.`, marks: 2, source: SRC("Physics", "current electricity", "ICSE Class X") };
  } },
  pressure: { levels: ["9", "8"], subject: "Physics", topic: "Fluids (pressure)", make(r) {
    const F = r.int(2, 60) * 10, A = r.pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 2]); const P = F / A;
    return { type: "mcq", difficulty: "easy", q: `A force of ${F} N acts on an area of ${A} m². Find the pressure.`, ...mcq(r, `${fmt(P)} Pa`, [`${fmt(F * A)} Pa`, `${fmt(P / 10)} Pa`, `${fmt(F)} Pa`]), solution: `P = F/A = ${F}/${A} = ${fmt(P)} Pa.`, marks: 2, source: SRC("Physics", "pressure", "ICSE Class IX") };
  } },
  wave: { levels: ["9", "10"], subject: "Physics", topic: "Sound (wave equation)", make(r) {
    const f = r.pick([50, 100, 170, 256, 340, 500, 680]), l = r.pick([0.5, 1, 2, 0.25, 1.5]); const v = f * l;
    return { type: "mcq", difficulty: "easy", q: `A wave of frequency ${f} Hz has wavelength ${l} m. Find its speed.`, ...mcq(r, `${fmt(v)} m/s`, [`${fmt(f / l)} m/s`, `${fmt(v / 2)} m/s`, `${fmt(f + l)} m/s`]), solution: `v = fλ = ${f} × ${l} = ${fmt(v)} m/s.`, marks: 2, source: SRC("Physics", "waves", "ICSE Class IX") };
  } },
  halflife: { levels: ["10", "12"], subject: "Physics", topic: "Radioactivity", make(r) {
    const T = r.pick([2, 3, 5, 8, 10]), n = r.int(1, 4), m0 = r.pick([16, 32, 64, 80, 160]); const left = m0 / 2 ** n;
    return { type: "mcq", difficulty: "medium", q: `A radioactive sample of ${m0} g has a half-life of ${T} days. How much remains after ${T * n} days?`, ...mcq(r, `${fmt(left)} g`, [`${fmt(m0 / (2 * n))} g`, `${fmt(m0 - left)} g`, `${fmt(left * 2)} g`]), solution: `${T * n} days is ${n} half-lives. Remaining = ${m0} × (½)^${n} = ${fmt(left)} g.`, marks: 2, source: SRC("Physics", "radioactivity", "ICSE Class X") };
  } },
  density: { levels: ["8", "9"], subject: "Physics", topic: "Matter (density)", make(r) {
    const m = r.int(2, 80) * 10, V = r.pick([10, 20, 25, 40, 50, 100]); const d = m / V;
    return { type: "mcq", difficulty: "easy", q: `A block has mass ${m} g and volume ${V} cm³. Find its density.`, ...mcq(r, `${fmt(d)} g/cm³`, [`${fmt(V / m)} g/cm³`, `${fmt(m * V)} g/cm³`, `${fmt(d + 1)} g/cm³`]), solution: `Density = mass/volume = ${m}/${V} = ${fmt(d)} g/cm³.`, marks: 2, source: SRC("Physics", "density", "CISCE Class VIII") };
  } },
  // ---------- Chemistry, ICSE IX-X ----------
  moles: { levels: ["10", "9"], subject: "Chemistry", topic: "Mole concept and stoichiometry", make(r) {
    const [nm, f, M] = r.pick(COMPOUNDS); const n = r.pick([0.1, 0.25, 0.5, 1, 2, 3, 4]); const m = n * M;
    const ask = r.pick(["moles", "mass"]);
    return { type: "mcq", difficulty: "easy", q: ask === "moles" ? `How many moles are there in ${fmt(m)} g of ${nm} (${f})? Molar mass = ${M} g/mol.` : `Find the mass of ${n} mol of ${nm} (${f}). Molar mass = ${M} g/mol.`, ...mcq(r, ask === "moles" ? `${n} mol` : `${fmt(m)} g`, ask === "moles" ? [`${fmt(n * 2)} mol`, `${fmt(M / m)} mol`, `${fmt(n + 1)} mol`] : [`${fmt(M / n)} g`, `${fmt(m * 2)} g`, `${M} g`]), solution: ask === "moles" ? `n = mass/molar mass = ${fmt(m)}/${M} = ${n} mol.` : `mass = n × M = ${n} × ${M} = ${fmt(m)} g.`, marks: 2, source: SRC("Chemistry", "mole concept", "ICSE Class X") };
  } },
  vd: { levels: ["10"], subject: "Chemistry", topic: "Mole concept (vapour density)", make(r) {
    const [nm, f, M] = r.pick(COMPOUNDS.filter((c) => Number.isInteger(c[2] / 2)));
    return { type: "mcq", difficulty: "medium", q: `Find the vapour density of ${nm} (${f}), molecular mass ${M}.`, ...mcq(r, M / 2, [M * 2, M, M / 2 + 1]), solution: `Molecular mass = 2 × vapour density, so VD = ${M}/2 = ${M / 2}.`, marks: 2, source: SRC("Chemistry", "vapour density", "ICSE Class X") };
  } },
  gasvol: { levels: ["10"], subject: "Chemistry", topic: "Mole concept (molar volume)", make(r) {
    const n = r.pick([0.1, 0.25, 0.5, 1, 2, 5]); const V = n * 22.4;
    return { type: "mcq", difficulty: "easy", q: `What volume do ${n} mol of a gas occupy at STP?`, ...mcq(r, `${fmt(V)} L`, [`${fmt(n * 24)} L`, `${fmt(22.4 / n)} L`, `${fmt(V * 2)} L`]), solution: `One mole of any gas occupies 22.4 L at STP. ${n} × 22.4 = ${fmt(V)} L.`, marks: 2, source: SRC("Chemistry", "molar volume", "ICSE Class X") };
  } },
  boyle: { levels: ["9"], subject: "Chemistry", topic: "Study of gas laws", make(r) {
    const P1 = r.pick([1, 2, 4, 760, 380]), V1 = r.int(2, 20) * 10, k = r.pick([2, 4, 0.5]); const P2 = P1 * k; const V2 = (P1 * V1) / P2;
    const unit = P1 > 100 ? "mm Hg" : "atm";
    return { type: "mcq", difficulty: "medium", q: `A gas occupies ${V1} cm³ at ${P1} ${unit}. At constant temperature, what is its volume at ${fmt(P2)} ${unit}?`, ...mcq(r, `${fmt(V2)} cm³`, [`${fmt(V1 * k)} cm³`, `${fmt(V1)} cm³`, `${fmt(V2 + 10)} cm³`]), solution: `Boyle's law: P₁V₁ = P₂V₂. V₂ = ${P1} × ${V1} / ${fmt(P2)} = ${fmt(V2)} cm³.`, marks: 2, source: SRC("Chemistry", "gas laws", "ICSE Class IX") };
  } },
  charles: { levels: ["9"], subject: "Chemistry", topic: "Study of gas laws", make(r) {
    const t1 = r.pick([27, 127, 0, 77]), T1 = t1 + 273, V1 = r.int(2, 30) * 10, T2 = T1 * r.pick([2, 1.5, 0.5]); const V2 = (V1 * T2) / T1;
    return { type: "mcq", difficulty: "medium", q: `A gas has volume ${V1} cm³ at ${t1} °C. At constant pressure, find its volume at ${fmt(T2 - 273)} °C.`, ...mcq(r, `${fmt(V2)} cm³`, [`${fmt((V1 * (T2 - 273)) / (t1 || 1))} cm³`, `${fmt(V1 * 2)} cm³`, `${fmt(V2 + 20)} cm³`]), solution: `Charles' law uses kelvin: T₁ = ${T1} K, T₂ = ${fmt(T2)} K. V₂ = V₁ × T₂/T₁ = ${V1} × ${fmt(T2)}/${T1} = ${fmt(V2)} cm³.`, marks: 2, source: SRC("Chemistry", "gas laws", "ICSE Class IX") };
  } },
  config: { levels: ["9", "8"], subject: "Chemistry", topic: "Atomic structure", make(r) {
    const [s, z, nm] = r.pick(ELEMENTS); const c = shells(z).join(", ");
    const alt = [shells(z + 1).join(", "), shells(Math.max(1, z - 1)).join(", "), [...shells(z)].reverse().join(", ")].filter((x) => x !== c);
    return { type: "mcq", difficulty: "easy", q: `What is the electronic configuration of ${nm} (${s}, atomic number ${z})?`, ...mcq(r, c, alt), solution: `Fill shells K, L, M, N with up to 2, 8, 8, 2 electrons for the first 20 elements: ${z} electrons give ${c}.`, marks: 1, source: SRC("Chemistry", "atomic structure", "ICSE Class IX") };
  } },
  period: { levels: ["10", "9"], subject: "Chemistry", topic: "Periodic table and periodicity", make(r) {
    const [s, z, nm] = r.pick(ELEMENTS.slice(2)); const p = shells(z).length, g = groupOf(z);
    return { type: "mcq", difficulty: "medium", q: `In which period and group is ${nm} (atomic number ${z})?`, ...mcq(r, `Period ${p}, group ${g}`, [`Period ${g > 9 ? p + 1 : g}, group ${p}`, `Period ${p + 1}, group ${g}`, `Period ${p}, group ${g === 18 ? 17 : g + 1}`]), solution: `Configuration ${shells(z).join(", ")}: ${p} shells means period ${p}, and ${shells(z).at(-1)} valence electron${shells(z).at(-1) > 1 ? "s" : ""} put it in group ${g}.`, marks: 2, source: SRC("Chemistry", "periodic table", "ICSE Class X") };
  } },
  percent: { levels: ["10"], subject: "Chemistry", topic: "Mole concept (percentage composition)", make(r) {
    const [nm, f, M, el, part] = r.pick([["water", "H₂O", 18, "oxygen", 16], ["carbon dioxide", "CO₂", 44, "carbon", 12], ["methane", "CH₄", 16, "carbon", 12], ["calcium carbonate", "CaCO₃", 100, "calcium", 40], ["ammonia", "NH₃", 17, "nitrogen", 14], ["sodium hydroxide", "NaOH", 40, "sodium", 23]]); const p = (part / M) * 100;
    return { type: "mcq", difficulty: "medium", q: `Find the percentage of ${el} in ${nm} (${f}), molar mass ${M}.`, ...mcq(r, `${fmt(p)}%`, [`${fmt(100 - p)}%`, `${fmt(part)}%`, `${fmt(p / 2)}%`]), solution: `% ${el} = mass of ${el} in one mole / molar mass × 100 = ${part}/${M} × 100 = ${fmt(p)}%.`, marks: 2, source: SRC("Chemistry", "percentage composition", "ICSE Class X") };
  } },
  // ---------- Computer Applications, ICSE IX-X ----------
  java_ops: { levels: ["9", "10"], subject: "Computer Applications", topic: "Operators in Java", make(r) {
    const a = r.int(5, 40), b = r.int(2, 9); const op = r.pick(["/", "%", "++", "+="]);
    let q, ans, wr, sol;
    if (op === "/") { q = `int a = ${a}, b = ${b}; System.out.println(a / b);`; ans = Math.trunc(a / b); wr = [fmt(a / b), ans + 1, a % b]; sol = `Both operands are int, so / is integer division: ${a} / ${b} = ${ans} (the fraction is dropped).`; }
    else if (op === "%") { q = `int a = ${a}, b = ${b}; System.out.println(a % b);`; ans = a % b; wr = [Math.trunc(a / b), b - (a % b) || b, ans + 1]; sol = `% gives the remainder: ${a} = ${b} × ${Math.trunc(a / b)} + ${ans}.`; }
    else if (op === "++") { q = `int a = ${a}; int c = a++ + ++a; System.out.println(c);`; ans = a + (a + 2); wr = [2 * a + 1, 2 * a, 2 * a + 3]; sol = `a++ gives ${a} then a becomes ${a + 1}; ++a makes it ${a + 2} and gives ${a + 2}. c = ${a} + ${a + 2} = ${ans}.`; }
    else { q = `int a = ${a}; a += ${b} * 2; System.out.println(a);`; ans = a + b * 2; wr = [(a + b) * 2, a + b, a * 2 + b]; sol = `a += ${b} * 2 means a = a + (${b} × 2) = ${a} + ${b * 2} = ${ans}.`; }
    return { type: "mcq", difficulty: op === "++" ? "hard" : "easy", q: `What is printed?\n${q}`, ...mcq(r, ans, wr), solution: sol, marks: 2, source: SRC("Computer Applications", "Java operators", "ICSE Class X") };
  } },
  java_loop: { levels: ["10"], subject: "Computer Applications", topic: "Iterative constructs in Java", make(r) {
    const s = r.int(1, 5), e = s + r.int(3, 8), st = r.pick([1, 2]); let sum = 0, n = 0; for (let i = s; i <= e; i += st) { sum += i; n++; }
    return { type: "mcq", difficulty: "medium", q: `What is printed?\nint s = 0;\nfor (int i = ${s}; i <= ${e}; i += ${st}) s += i;\nSystem.out.println(s);`, ...mcq(r, sum, [sum - e, sum + e + st, n]), solution: `The loop adds ${Array.from({ length: n }, (_, k) => s + k * st).join(" + ")} = ${sum}.`, marks: 2, source: SRC("Computer Applications", "loops", "ICSE Class X") };
  } },
  java_str: { levels: ["10"], subject: "Computer Applications", topic: "String handling", make(r) {
    const w = r.pick(["COMPUTER", "APPLICATION", "KEYBOARD", "PROGRAM", "LIBRARY", "ELEPHANT", "NOTEBOOK"]); const kind = r.pick(["length", "charAt", "indexOf", "substring"]);
    let q, ans, wr, sol;
    if (kind === "length") { q = `"${w}".length()`; ans = w.length; wr = [w.length - 1, w.length + 1, w.length * 2]; sol = `"${w}" has ${w.length} characters.`; }
    else if (kind === "charAt") { const i = r.int(0, w.length - 1); q = `"${w}".charAt(${i})`; ans = w[i]; wr = [w[i + 1] || w[0], w[i - 1] || w.at(-1), w.at(-1 - i)].map(String); sol = `Indexes start at 0, so position ${i} holds '${w[i]}'.`; }
    else if (kind === "indexOf") { const c = w[r.int(0, w.length - 1)]; q = `"${w}".indexOf('${c}')`; ans = w.indexOf(c); wr = [w.indexOf(c) + 1, w.lastIndexOf(c) === ans ? -1 : w.lastIndexOf(c), w.length]; sol = `indexOf returns the first position of '${c}', counting from 0: ${ans}.`; }
    else { const a = r.int(0, 3), b = a + r.int(2, 4); q = `"${w}".substring(${a}, ${b})`; ans = w.slice(a, b); wr = [w.slice(a, b + 1), w.slice(a + 1, b + 1), w.slice(a, b - 1)]; sol = `substring(${a}, ${b}) takes characters from index ${a} up to but not including ${b}: "${ans}".`; }
    return { type: "mcq", difficulty: "easy", q: `What does ${q} return?`, ...mcq(r, ans, wr), solution: sol, marks: 2, source: SRC("Computer Applications", "strings", "ICSE Class X") };
  } },
  // ---------- ISC XI-XII ----------
  isc_limit: { levels: ["11", "12"], subject: "Mathematics", topic: "Limits and derivatives", make(r) {
    const a = r.int(1, 6), n = r.int(2, 5);
    return { type: "mcq", difficulty: "medium", q: `Evaluate lim(x→${a}) (xⁿ − ${a}ⁿ)/(x − ${a}) for n = ${n}.`, ...mcq(r, n * a ** (n - 1), [a ** n, n * a ** n, (n - 1) * a ** (n - 1)]), solution: `lim (xⁿ − aⁿ)/(x − a) = n·aⁿ⁻¹ = ${n} × ${a}^${n - 1} = ${n * a ** (n - 1)}.`, marks: 2, source: SRC("Mathematics", "limits", "ISC Class XI") };
  } },
  isc_comb: { levels: ["11"], subject: "Mathematics", topic: "Permutations and combinations", make(r) {
    const n = r.int(5, 10), k = r.int(2, 4); const f = (x) => (x <= 1 ? 1 : x * f(x - 1)); const C = f(n) / (f(k) * f(n - k)), P = f(n) / f(n - k); const ask = r.pick(["C", "P"]);
    return { type: "mcq", difficulty: "medium", q: ask === "C" ? `In how many ways can a team of ${k} be chosen from ${n} students?` : `In how many ways can ${k} students from ${n} stand in a row?`, ...mcq(r, ask === "C" ? C : P, ask === "C" ? [P, C * 2, n * k] : [C, P / 2, n ** k]), solution: ask === "C" ? `Order does not matter: ⁿCᵣ = ${n}!/(${k}!·${n - k}!) = ${C}.` : `Order matters: ⁿPᵣ = ${n}!/${n - k}! = ${P}.`, marks: 2, source: SRC("Mathematics", "permutations and combinations", "ISC Class XI") };
  } },
  isc_coulomb: { levels: ["12"], subject: "Physics", topic: "Electrostatics", make(r) {
    const q1 = r.int(1, 9), q2 = r.int(1, 9), d = r.pick([0.1, 0.2, 0.3, 0.5, 1]); const F = (9e9 * q1 * 1e-6 * q2 * 1e-6) / (d * d);
    return { type: "mcq", difficulty: "medium", q: `Two charges of ${q1} μC and ${q2} μC are ${d} m apart in air. Find the force between them (k = 9 × 10⁹ N m² C⁻²).`, ...mcq(r, `${fmt(F, 3)} N`, [`${fmt(F * d, 3)} N`, `${fmt(F * 2, 3)} N`, `${fmt(F / 10, 3)} N`]), solution: `F = k q₁q₂/r² = 9×10⁹ × ${q1}×10⁻⁶ × ${q2}×10⁻⁶ / ${d}² = ${fmt(F, 3)} N.`, marks: 2, source: SRC("Physics", "electrostatics", "ISC Class XII") };
  } },
  isc_ph: { levels: ["11", "12"], subject: "Chemistry", topic: "Ionic equilibrium (pH)", make(r) {
    const n = r.int(1, 5); const acid = r.next() > 0.5;
    return { type: "mcq", difficulty: "medium", q: `Find the pH of a 10⁻${n} M ${acid ? "HCl" : "NaOH"} solution at 25 °C.`, ...mcq(r, acid ? n : 14 - n, acid ? [14 - n, n + 1, 7] : [n, 14 - n - 1, 7]), solution: acid ? `HCl ionises fully: [H⁺] = 10⁻${n}, so pH = ${n}.` : `[OH⁻] = 10⁻${n}, pOH = ${n}, pH = 14 − ${n} = ${14 - n}.`, marks: 2, source: SRC("Chemistry", "ionic equilibrium", "ISC Class XI") };
  } },
  // ---------- CISCE primary and middle ----------
  place: { levels: ["2", "3", "4"], subject: "Mathematics", topic: "Place value", make(r) {
    const n = r.int(1000, 99999); const s = String(n); const i = r.int(0, s.length - 1); const d = s[i]; if (d === "0") return null; const v = Number(d) * 10 ** (s.length - 1 - i);
    return { type: "mcq", difficulty: "easy", q: `What is the place value of ${d} in ${n.toLocaleString("en-IN")}?`, ...mcq(r, v.toLocaleString("en-IN"), [d, (v * 10).toLocaleString("en-IN"), (v / 10 || 1).toLocaleString("en-IN")]), solution: `${d} is in the ${["ones", "tens", "hundreds", "thousands", "ten thousands"][s.length - 1 - i]} place, so its value is ${v.toLocaleString("en-IN")}.`, marks: 1, source: SRC("Mathematics", "place value", "CISCE Class IV") };
  } },
  time: { levels: ["3", "4", "5"], subject: "Mathematics", topic: "Time", make(r) {
    const h = r.int(7, 11), m = r.pick([0, 15, 30, 45]), dh = r.int(1, 3), dm = r.pick([15, 30, 45, 20, 40]); const tot = h * 60 + m + dh * 60 + dm; const H = Math.floor(tot / 60), M = tot % 60;
    const t = (a, b) => `${a > 12 ? a - 12 : a}:${String(b).padStart(2, "0")} ${a >= 12 ? "pm" : "am"}`;
    return { type: "mcq", difficulty: "easy", q: `A class starts at ${t(h, m)} and lasts ${dh} h ${dm} min. When does it end?`, ...mcq(r, t(H, M), [t(H, (M + 15) % 60), t(H - 1, M), t(H + 1, M)]), solution: `${t(h, m)} + ${dh} h = ${t(h + dh, m)}, then + ${dm} min = ${t(H, M)}.`, marks: 1, source: SRC("Mathematics", "time", "CISCE Class IV") };
  } },
  roman: { levels: ["3", "4", "5"], subject: "Mathematics", topic: "Roman numerals", make(r) {
    const n = r.int(1, 99); const R = (x) => [[90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((s, [v, c]) => { while (x >= v) { s += c; x -= v; } return s; }, "");
    return { type: "mcq", difficulty: "easy", q: `Write ${n} in Roman numerals.`, ...mcq(r, R(n), [R(n + 1), R(n === 1 ? 2 : n - 1), R(n + 10 > 99 ? n - 10 : n + 10)]), solution: `Break ${n} into tens and ones: ${n} = ${R(n)}.`, marks: 1, source: SRC("Mathematics", "Roman numerals", "CISCE Class IV") };
  } },
  integers: { levels: ["6", "7"], subject: "Mathematics", topic: "Integers", make(r) {
    const a = r.int(-30, 30), b = r.int(-30, 30); const op = r.pick(["+", "−", "×"]); const ans = op === "+" ? a + b : op === "−" ? a - b : a * b;
    const p = (x) => (x < 0 ? `(${x})` : x);
    return { type: "mcq", difficulty: "easy", q: `Evaluate ${p(a)} ${op} ${p(b)}.`, ...mcq(r, ans, [-ans || 1, op === "×" ? a + b : a * b, ans + 2]), solution: `${p(a)} ${op} ${p(b)} = ${ans}.`, marks: 1, source: SRC("Mathematics", "integers", "CISCE Class VI") };
  } },
  ratio_simple: { levels: ["6", "7"], subject: "Mathematics", topic: "Ratio and proportion", make(r) {
    const a = r.int(1, 9), b = r.int(1, 9), k = r.int(2, 12); if (a === b) return null; const g = gcd(a * k, b * k);
    return { type: "mcq", difficulty: "easy", q: `Write ${a * k} : ${b * k} in its simplest form.`, ...mcq(r, `${(a * k) / g} : ${(b * k) / g}`, [`${b} : ${a}`, `${a * 2} : ${b}`, `${(a * k) / g + 1} : ${(b * k) / g}`]), solution: `Divide both by their HCF ${g}: ${(a * k) / g} : ${(b * k) / g}.`, marks: 1, source: SRC("Mathematics", "ratio", "CISCE Class VI") };
  } },
};

// Official CISCE sources. Only pages and files confirmed on cisce.org; the site blocks automated checks,
// so the link checker treats a 403 as reachable.
export const SOURCES_ICSE = [
  { id: "cisce-icse-sqp", name: "ICSE specimen question papers, Class IX and X", publisher: "CISCE", url: "https://cisce.org/icse-specimen-question-papers/", levels: ["9", "10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "cisce-isc-sqp-2027", name: "ISC Class XII specimen papers 2027, with answer keys", publisher: "CISCE", url: "https://cisce.org/specimen-question-papers-isc-class-xii-2027/", levels: ["12"], boards: ["ISC"], kind: "Specimen papers" },
  { id: "cisce-icse-ix-2026", name: "ICSE Class IX specimen papers 2026", publisher: "CISCE", url: "https://cisce.org/specimen-question-papers-icse-class-ix-2026-2/", levels: ["9"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "cisce-icse-x-2025", name: "ICSE Class X specimen papers 2025 (question paper and marking scheme)", publisher: "CISCE", url: "https://cisce.org/specimen-question-papers-icse-class-x-2025/", levels: ["10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "icse-2027-eng1", name: "ICSE 2027 specimen paper, English Language, with draft marking scheme", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2026/09/ICSE-2027-SPECIMEN-011-ENG1-QP-MS.pdf", levels: ["10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "icse-2026-phy", name: "ICSE 2026 specimen paper, Physics (Science Paper 1)", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2025/07/ICSE-2026-SPECIMEN-521-SCI1.pdf", levels: ["10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "icse-2026-bio", name: "ICSE 2026 specimen paper, Biology (Science Paper 3)", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2025/07/ICSE-2026-SPECIMEN-523-SCI3.pdf", levels: ["10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "icse-2026-hc", name: "ICSE 2026 specimen paper, History and Civics (H.C.G. Paper 1)", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2025/07/ICSE-2026-SPECIMEN-501-HCG1.pdf", levels: ["10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "icse-2026-geo", name: "ICSE 2026 specimen paper, Geography (H.C.G. Paper 2)", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2025/07/ICSE-2026-SPECIMEN-502-HCG2.pdf", levels: ["10"], boards: ["ICSE"], kind: "Specimen papers" },
  { id: "cisce-icse-syllabus-2027", name: "ICSE Regulations and Syllabuses 2027", publisher: "CISCE", url: "https://cisce.org/regulations-and-syllabus-icse-2027/", levels: ["9", "10"], boards: ["ICSE"], kind: "Syllabus" },
  { id: "cisce-icse-regs", name: "ICSE 2027 examination regulations (PDF)", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2025/03/1.-Regulations.pdf", levels: ["10"], boards: ["ICSE"], kind: "Syllabus" },
  { id: "cisce-isc-regs", name: "ISC 2027 examination regulations (PDF)", publisher: "CISCE", url: "https://cisce.org/wp-content/uploads/2025/02/1.-ISC-Regulations.pdf", levels: ["11", "12"], boards: ["ISC"], kind: "Syllabus" },
  { id: "cisce-icse-pubs", name: "ICSE publications: syllabuses, previous papers and specimen papers", publisher: "CISCE", url: "https://cisce.org/icse-publications/", levels: ["9", "10"], boards: ["ICSE"], kind: "Previous papers" },
  { id: "cisce-isc-pubs", name: "ISC publications: syllabuses, revised syllabus and practice questions", publisher: "CISCE", url: "https://cisce.org/isc-publications/", levels: ["11", "12"], boards: ["ISC"], kind: "Previous papers" },
  { id: "cisce-library", name: "CISCE library: item banks, competency-focused practice questions, curriculum for Classes I to VIII", publisher: "CISCE", url: "https://cisce.org/library/", levels: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], boards: ["ICSE", "ISC"], kind: "Practice questions" },
  { id: "cisce-exams", name: "CISCE examinations: previous years, specimen papers, analysis of pupil performance", publisher: "CISCE", url: "https://cisce.org/examinations/", levels: ["10", "12"], boards: ["ICSE", "ISC"], kind: "Previous papers" },
  { id: "cisce-home", name: "Council for the Indian School Certificate Examinations", publisher: "CISCE", url: "https://cisce.org/", levels: ["pre-kg", "lkg", "ukg", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"], boards: ["ICSE", "ISC"], kind: "Board" },
  { id: "nptel", name: "NPTEL courses", publisher: "IITs and IISc", url: "https://nptel.ac.in/", levels: ["ug"], kind: "Courses" },
  { id: "swayam", name: "SWAYAM courses", publisher: "Ministry of Education", url: "https://swayam.gov.in/", levels: ["ug"], kind: "Courses" },
];

/** How each ICSE and ISC paper is set, from the CISCE specimen papers. Used by paper mode. */
export const PATTERNS = {
  "10": { board: "ICSE", marks: 80, minutes: { Mathematics: 150, default: 120 }, sections: [{ id: "A", label: "Section A", note: "Compulsory, short and objective questions", share: 0.5 }, { id: "B", label: "Section B", note: "Structured questions", share: 0.5 }] },
  "9": { board: "ICSE", marks: 80, minutes: { Mathematics: 150, default: 120 }, sections: [{ id: "A", label: "Section A", note: "Compulsory, short and objective questions", share: 0.5 }, { id: "B", label: "Section B", note: "Structured questions", share: 0.5 }] },
  "12": { board: "ISC", marks: 70, minutes: { default: 180 }, sections: [{ id: "A", label: "Section A", note: "Short answer and objective", share: 0.5 }, { id: "B", label: "Section B", note: "Long answer", share: 0.5 }] },
  "11": { board: "ISC", marks: 70, minutes: { default: 180 }, sections: [{ id: "A", label: "Section A", note: "Short answer and objective", share: 0.5 }, { id: "B", label: "Section B", note: "Long answer", share: 0.5 }] },
};
