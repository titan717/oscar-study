// Counts, per unit, how many real past ICSE papers touch that unit's key terms.
// Input: plain-text papers in $PYQ_TXT (default /tmp/pyq/txt) named <subject>-<year>-*.txt
// Output: content/board/frequency.json  { units: { "<subject>.<unit>": { y:[years], of:N } } }
import fs from 'node:fs'; import path from 'node:path';
const dir = process.env.PYQ_TXT || '/tmp/pyq/txt';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const stop = new Set('the and of in a an to for with its from by on at as is are or law laws type types its their unit part'.split(' '));
const papers = {};
for (const f of fs.readdirSync(dir)) {
  const m = f.match(/^([a-z-]+)-(\d{4})-.*\.txt$/); if (!m) continue;
  const t = fs.readFileSync(path.join(dir, f), 'utf8').toLowerCase().replace(/\s+/g, ' ');
  ((papers[m[1]] ||= {})[m[2]] ||= []).push(t);
}
const norm = s => s.toLowerCase().replace(/[*_`]/g, '').replace(/\(.*?\)/g, '').trim();
const out = { units: {} }; const report = [];
const over = {};
for (const l of fs.readFileSync(path.join(root, 'content/board/keywords.txt'), 'utf8').split('\n')) {
  const m = l.match(/^([\w-]+\.[\w-]+):\s*(.+)$/); if (m) over[m[1]] = m[2].split(' | ').map(p => new RegExp(p.trim(), 'i'));
}
for (const f of fs.readdirSync(path.join(root, 'content/curriculum'))) {
  const subject = f.replace('.dasu', ''); const years = papers[subject]; if (!years || subject === 'hindi' || Object.keys(years).length < 4) continue;
  const src = fs.readFileSync(path.join(root, 'content/curriculum', f), 'utf8');
  const units = []; let cur = null;
  for (const line of src.split('\n')) {
    const u = line.match(/^@unit\s+([\w-]+)\s*\|\s*([^|]+)(?:\|\s*bank:\s*(.*))?/);
    if (u) { cur = { id: u[1], kw: new Set() }; units.push(cur);
      for (const p of [u[2], ...(u[3] || '').split(';')]) for (const w of norm(p).split(/,|\band\b|&|\//)) { const k = w.trim(); if (k.length > 3 && !stop.has(k)) cur.kw.add(k); }
      continue; }
    if (!cur) continue;
    const c = line.match(/^:card\s+([^|]+)/); if (c) { const k = norm(c[1]); if (k.length > 3 && k.split(' ').length <= 4) cur.kw.add(k); }
    for (const b of line.matchAll(/\*\*([^*]{4,40})\*\*/g)) { const k = norm(b[1]); if (k.length > 3 && k.split(' ').length <= 4 && !/^\d/.test(k)) cur.kw.add(k); }
  }
  const ys = Object.keys(years).sort();
  for (const u of units) {
    const pats = over[`${subject}.${u.id}`]; const kws = [...u.kw];
    const need = pats ? (pats.length <= 3 ? 1 : 2) : kws.length <= 2 ? 1 : kws.length >= 8 ? 3 : 2;
    const hit = ys.filter(y => { const t = years[y].join(' ');
      return (pats ? pats.filter(p => p.test(t)) : kws.filter(k => t.includes(k))).length >= need; });
    if (/^booster/.test(u.id)) continue;
    out.units[`${subject}.${u.id}`] = { y: hit.map(Number), of: ys.length };
    report.push(`${subject}.${u.id}`.padEnd(36) + `${hit.length}/${ys.length}`.padStart(6) + `  kw=${kws.length}`);
  }
}
fs.writeFileSync(path.join(root, 'content/board/frequency.json'), JSON.stringify(out) + '\n');
console.log(report.join('\n'));
