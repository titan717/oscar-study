#!/usr/bin/env node
// Synthesises Dasu's short UI sounds as 16-bit mono WAV files (no third-party audio).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'dasu/assets/sfx');
fs.mkdirSync(out, { recursive: true });
const SR = 44100;

function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32000 | 0, 44 + i * 2));
  return buf;
}
// notes: [freqHz, startSec, durSec, gain, type]
function render(notes, total) {
  const n = Math.ceil(total * SR); const s = new Float32Array(n);
  for (const [f, st, d, g = 0.5, type = 'bell'] of notes) {
    const a = Math.floor(st * SR), len = Math.floor(d * SR);
    for (let i = 0; i < len && a + i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * (type === 'pluck' ? 9 : 5));
      let v = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 8);
      if (type === 'buzz') v = Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.4 + Math.sin(2 * Math.PI * f * 0.5 * t) * 0.4;
      s[a + i] += v * env * g;
    }
  }
  return Array.from(s);
}
const files = {
  correct: render([[1046.5, 0, 0.35, 0.45], [1568, 0.09, 0.45, 0.4]], 0.6),
  wrong: render([[220, 0, 0.18, 0.35, 'buzz'], [185, 0.12, 0.25, 0.35, 'buzz']], 0.42),
  complete: render([[523.25, 0, 0.3], [659.25, 0.12, 0.3], [783.99, 0.24, 0.3], [1046.5, 0.36, 0.7, 0.55], [1318.5, 0.5, 0.7, 0.3]], 1.3),
  tap: render([[880, 0, 0.06, 0.25, 'pluck']], 0.08),
  streak: render([[392, 0, 0.25], [523.25, 0.1, 0.25], [659.25, 0.2, 0.25], [783.99, 0.3, 0.3], [1046.5, 0.42, 0.8, 0.5], [1568, 0.42, 0.8, 0.2]], 1.3),
  chest: render([[659.25, 0, 0.2, 0.35, 'pluck'], [880, 0.07, 0.2, 0.35, 'pluck'], [1174.7, 0.14, 0.2, 0.35, 'pluck'], [1760, 0.21, 0.6, 0.35]], 0.9),
};
for (const [k, v] of Object.entries(files)) fs.writeFileSync(path.join(out, `${k}.wav`), wav(v));
console.log('sfx:', Object.keys(files).join(', '));
