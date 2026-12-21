#!/usr/bin/env node
// Dasu content compiler.
// Reads hand-authored lessons in content/curriculum/*.dasu (a tiny text DSL, see
// content/README.md) plus the generated question bank in data/questions/10.json and
// writes compact JSON the Flutter app bundles in dasu/assets/content/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const srcDir = path.join(root, 'content/curriculum');
const outDir = path.join(root, 'dasu/assets/content');
const diagDir = path.join(root, 'dasu/assets/diagrams');
const boardDir = path.join(root, 'content/board');
// How often each unit's ideas appeared in past board papers (scripts/board-freq.mjs).
const freqFile = path.join(root, 'content/board/frequency.json');
const freq = fs.existsSync(freqFile) ? JSON.parse(fs.readFileSync(freqFile, 'utf8')).units : {};
fs.mkdirSync(outDir, { recursive: true });

const bankRaw = JSON.parse(fs.readFileSync(path.join(root, 'data/questions/10.json'), 'utf8'));
const bank = Array.isArray(bankRaw) ? bankRaw : bankRaw.questions;

const errors = [];
const err = (file, line, msg) => errors.push(`${path.basename(file)}:${line}: ${msg}`);
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);

function parse(file, into = null) {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  const subject = into || { units: [] };
  const boardFile = !!into;
  let unit = null, lesson = null, block = null;
  const close = () => {
    if (!block) return;
    if (block.kind === 'card') {
      block.body = block.body.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      lesson.cards.push(block.data({ body: block.body }));
    } else {
      const q = block.finish();
      if (q && lesson.board) q.b = 1;
      if (q) lesson.questions.push(q);
    }
    block = null;
  };
  lines.forEach((raw, i) => {
    const ln = i + 1;
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('//')) return;
    if (line.startsWith('@board ')) {
      close();
      const id = `${subject.id}.${line.slice(7).trim()}`;
      unit = subject.units.find((u) => u.id === id);
      if (!unit) { err(file, ln, `unknown unit ${id}`); lesson = null; return; }
      unit.bq = unit.bq || [];
      lesson = { cards: [], questions: unit.bq, board: true };
      return;
    }
    if (boardFile && !line.startsWith(':') && !lesson) { if (line.trim()) err(file, ln, 'board file: expected @board'); return; }
    if (line.startsWith('@subject ')) { subject.id = line.slice(9).trim(); return; }
    if (!unit && /^[a-z]+:\s/.test(line)) {
      const [k, ...v] = line.split(':');
      subject[k.trim()] = v.join(':').trim();
      return;
    }
    if (line.startsWith('@unit ')) {
      close();
      const [id, title, ...rest] = line.slice(6).split('|').map((s) => s.trim());
      const u = { id: `${subject.id}.${id}`, title, bank: [], lessons: [], section: subject._section || null };
      for (const r of rest) {
        const i = r.indexOf(':'); const k = r.slice(0, i).trim(), v = r.slice(i + 1).trim();
        if (k === 'bank') u.bank = v.split(';').map((s) => s.trim()).filter(Boolean);
        if (k === 'icon') u.icon = v;
        if (k === 'weight') u.weight = Number(v);
      }
      unit = u; subject.units.push(u); lesson = null; return;
    }
    if (line.startsWith('@section ')) { close(); subject._section = line.slice(9).trim(); return; }
    if (line.startsWith('@lesson ')) {
      close();
      if (!unit) return err(file, ln, '@lesson outside unit');
      lesson = { id: `${unit.id}.${unit.lessons.length + 1}`, title: line.slice(8).trim(), cards: [], questions: [] };
      unit.lessons.push(lesson); return;
    }
    if (line.startsWith(':')) {
      close();
      if (!lesson) return err(file, ln, 'block outside lesson');
      if (lesson.board && line.startsWith(':card')) return err(file, ln, 'board files hold questions only');
      const m = line.match(/^:(\w+)\s*(.*)$/);
      const kind = m[1], arg = m[2];
      const parts = arg.split('|').map((s) => s.trim());
      if (kind === 'card') {
        const meta = {};
        for (const p of parts.slice(1)) { const [k, ...v] = p.split(':'); meta[k.trim()] = v.join(':').trim(); }
        if (meta.diagram && !fs.existsSync(path.join(diagDir, meta.diagram + '.svg')) && !meta.diagram.startsWith('live:'))
          err(file, ln, `missing diagram ${meta.diagram}`);
        block = { kind, body: [], data: (x) => ({ title: parts[0], ...meta, ...x }) };
        return;
      }
      const q = { t: kind, q: parts[0], o: [], a: null, s: '', ln };
      block = { kind, q, items: [], finish: () => finishQ(file, q, block.items) };
      if (kind === 'tf') q.a = /^t/i.test(parts[1] || '') ? 'T' : 'F';
      if (kind === 'num') { q.a = parts[1]; if (parts[2]) q.un = parts[2]; }
      if (kind === 'fill') { q.a = parts[1]; q.o = [parts[1], ...(parts[2] || '').split(',').map((s) => s.trim()).filter(Boolean)]; }
      return;
    }
    if (!block) { if (line.trim()) err(file, ln, `stray text: ${line.slice(0, 40)}`); return; }
    if (block.kind === 'card') { block.body.push(line); return; }
    if (line.startsWith('= ')) { block.q.s += (block.q.s ? ' ' : '') + line.slice(2).trim(); return; }
    if (line.trim()) block.items.push(line.trim());
  });
  close();
  delete subject._section;
  return subject;
}

function finishQ(file, q, items) {
  const ln = q.ln; delete q.ln;
  if (q.t === 'mcq') {
    for (const it of items) {
      if (it.startsWith('+ ')) { q.a = it.slice(2).trim(); q.o.push(q.a); }
      else if (it.startsWith('- ')) q.o.push(it.slice(2).trim());
      else err(file, ln, 'mcq option must start with + or -');
    }
    if (!q.a) err(file, ln, 'mcq without correct option');
    if (items.filter((it) => it.startsWith('+ ')).length > 1) err(file, ln, 'mcq has more than one correct option');
    if (new Set(q.o).size !== q.o.length) err(file, ln, 'mcq has duplicate options');
    if (q.o.length < 2) err(file, ln, 'mcq needs 2+ options');
  } else if (q.t === 'match') {
    q.o = items.map((it) => it.split(' = ').map((s) => s.trim()));
    if (q.o.some((p) => p.length !== 2)) err(file, ln, 'match lines must be "a = b"');
    if (q.o.length < 3) err(file, ln, 'match needs 3+ pairs');
    const L = q.o.map((p) => (p[0] || '').toLowerCase()), R = q.o.map((p) => p[1] || '');
    if (new Set(L).size !== L.length) err(file, ln, 'match has a repeated left item');
    if (new Set(R).size !== R.length) err(file, ln, 'match has a repeated right item, so answers are ambiguous');
    if (q.o.some((p) => !p[0] || !p[1])) err(file, ln, 'match pair is empty');
    if (q.o.some((p) => p[0] && p[1] && p[0].toLowerCase() === p[1].toLowerCase())) err(file, ln, 'match pair matches itself');
  } else if (q.t === 'order') {
    q.o = items;
    if (q.o.length < 3) err(file, ln, 'order needs 3+ items');
    if (new Set(q.o.map((o) => o.toLowerCase())).size !== q.o.length) err(file, ln, 'order has repeated steps');
  } else if (q.t === 'fill') {
    if (!q.q.includes('___')) err(file, ln, 'fill needs ___');
    if (q.o.length < 3) err(file, ln, 'fill needs 2+ distractors');
    if (new Set(q.o.map((o) => o.toLowerCase())).size !== q.o.length) err(file, ln, 'fill distractor repeats the answer or another distractor');
  } else if (q.t === 'num') {
    if (q.a == null || (isNaN(Number(q.a)) && !/^-?\d+(\.\d+)?\/\d+(\.\d+)?$/.test(q.a))) err(file, ln, 'num answer must be numeric');
  } else if (q.t !== 'tf') {
    err(file, ln, `unknown block :${q.t}`);
    return null;
  }
  q.id = hash(q.t + q.q + JSON.stringify(q.o));
  return q;
}

// Bank questions: keep only Class 10 ICSE topics that a unit claims.
function bankFor(subjectName, units) {
  const byTopic = new Map();
  for (const u of units) for (const t of u.bank) byTopic.set(t.toLowerCase(), u.id);
  const out = [];
  // Generated questions often share a template with only the numbers changed.
  // Keep at most two per template (one easier, one harder) so practice never
  // feels like the same question again.
  const perTemplate = new Map();
  const seenText = new Set();
  for (const b of bank) {
    if (b.subject !== subjectName) continue;
    const key = String(b.q).replace(/[0-9][0-9.,]*/g, '#').replace(/\s+/g, ' ').trim().toLowerCase();
    const text = String(b.q).trim().toLowerCase();
    if (seenText.has(text)) continue;
    const have = perTemplate.get(key) || [];
    if (have.length >= 2 || have.includes(b.difficulty)) continue;
    have.push(b.difficulty); perTemplate.set(key, have); seenText.add(text);
    const uid = byTopic.get(String(b.topic).toLowerCase());
    if (!uid) continue;
    if (!b.q || b.answer == null) continue;
    const t = b.type === 'numeric' ? 'num' : 'mcq';
    if (t === 'mcq' && (!b.options || !b.options.includes(b.answer))) continue;
    out.push({
      id: b.id, u: uid, t, q: b.q, o: t === 'mcq' ? b.options : [], a: String(b.answer),
      s: b.solution || '', d: { easy: 1, medium: 2, hard: 3 }[b.difficulty] || 2, m: b.marks || 1,
      ...(b.source?.kind && b.source.kind !== 'generated' ? { src: b.source.name } : {}),
    });
  }
  return out;
}

const files = (fs.existsSync(srcDir) ? fs.readdirSync(srcDir).filter((f) => f.endsWith('.dasu')) : [])
  .map((f) => ({ f, o: Number((fs.readFileSync(path.join(srcDir, f), 'utf8').match(/^order:\s*(\d+)/m) || [0, 99])[1]) }))
  .sort((a, b) => a.o - b.o || a.f.localeCompare(b.f)).map((x) => x.f);
const catalog = { version: 0, generated: new Date().toISOString().slice(0, 10), subjects: [] };
let totals = { lessons: 0, cards: 0, authored: 0, bank: 0, board: 0 };
for (const f of files) {
  const s = parse(path.join(srcDir, f));
  const bf = path.join(boardDir, f);
  if (fs.existsSync(bf)) parse(bf, s);
  for (const u of s.units) {
    const fr = freq[u.id];
    if (fr) u.bf = fr;
  }
  // A question is asked once per subject: drop later exact repeats.
  const seenQ = new Set();
  let dropped = 0;
  const qkey = (q) => (q.t === 'match' || q.t === 'order' ? q.q + JSON.stringify(q.o) : q.q).trim().toLowerCase().replace(/\s+/g, ' ');
  const keep = (q) => { const k = qkey(q); if (seenQ.has(k)) { dropped++; return false; } seenQ.add(k); return true; };
  for (const u of s.units) {
    for (const l of u.lessons) l.questions = l.questions.filter(keep);
    if (u.bq) u.bq = u.bq.filter(keep);
  }
  const bq = bankFor(s.name, s.units).filter(keep);
  if (dropped) console.log(`${s.id}: ${dropped} repeated questions removed`);
  const counts = {};
  for (const q of bq) counts[q.u] = (counts[q.u] || 0) + 1;
  const full = { id: s.id, name: s.name, units: s.units.map((u) => ({ ...u, bankCount: counts[u.id] || 0 })), bank: bq };
  fs.writeFileSync(path.join(outDir, `${s.id}.json`), JSON.stringify(full));
  const lessons = s.units.reduce((n, u) => n + u.lessons.length, 0);
  const authored = s.units.reduce((n, u) => n + u.lessons.reduce((m, l) => m + l.questions.length, 0) + (u.bq?.length || 0), 0);
  const board = s.units.reduce((n, u) => n + (u.bq?.length || 0), 0);
  const cards = s.units.reduce((n, u) => n + u.lessons.reduce((m, l) => m + l.cards.length, 0), 0);
  totals.lessons += lessons; totals.cards += cards; totals.authored += authored; totals.bank += bq.length; totals.board += board;
  catalog.subjects.push({
    id: s.id, name: s.name, short: s.short || s.name, hindi: s.hindi || null, paper: s.paper || '', code: s.code || '',
    icon: s.icon || `subj-${s.id}`, color: s.color || '#1CB0F6', group: s.group || 'core', optional: s.optional === 'yes',
    blurb: s.blurb || '', units: s.units.map((u) => ({ id: u.id, title: u.title, section: u.section, lessons: u.lessons.map((l) => ({ id: l.id, title: l.title })), bankCount: counts[u.id] || 0, ...(u.bf ? { bf: u.bf } : {}), boardCount: u.bq?.length || 0 })),
    stats: { lessons, cards, authored, bank: bq.length, board },
  });
  console.log(`${s.id.padEnd(14)} units ${String(s.units.length).padStart(2)}  lessons ${String(lessons).padStart(3)}  cards ${String(cards).padStart(3)}  authored ${String(authored).padStart(4)}  board ${String(board).padStart(3)}  bank ${bq.length}`);
}
catalog.version = parseInt(hash(JSON.stringify(catalog.subjects)).slice(0, 7), 16);
catalog.totals = totals;
fs.writeFileSync(path.join(outDir, 'catalog.json'), JSON.stringify(catalog));
console.log('totals', totals);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
