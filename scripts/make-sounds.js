// Generates the short, original UI sounds as 16-bit mono WAV files (synthesised tones, no samples).
// Run: node scripts/make-sounds.js  -> assets/sounds/{tap,correct,almost,celebrate,stamp}.wav
const fs = require('fs');
const path = require('path');
const RATE = 22050;
const out = path.join(__dirname, '..', 'assets', 'sounds');
fs.mkdirSync(out, { recursive: true });

/** notes: [freqHz, startSec, durSec, gain, wave] */
function render(notes, total) {
  const n = Math.floor(total * RATE);
  const buf = new Float32Array(n);
  for (const [f, t0, d, g = 0.5, wave = 'sine'] of notes) {
    const s = Math.floor(t0 * RATE);
    const len = Math.floor(d * RATE);
    for (let i = 0; i < len && s + i < n; i++) {
      const t = i / RATE;
      const env = Math.min(1, i / (RATE * 0.005)) * Math.exp(-t * (4 / d));
      let v = Math.sin(2 * Math.PI * f * t);
      if (wave === 'tri') v = (2 / Math.PI) * Math.asin(v);
      if (wave === 'thump') v = Math.sin(2 * Math.PI * (f * (1 - 0.6 * (t / d))) * t);
      buf[s + i] += v * env * g;
    }
  }
  const data = Buffer.alloc(44 + n * 2);
  data.write('RIFF', 0); data.writeUInt32LE(36 + n * 2, 4); data.write('WAVE', 8); data.write('fmt ', 12);
  data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22); data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) data.writeInt16LE(Math.max(-1, Math.min(1, buf[i])) * 32000, 44 + i * 2);
  return data;
}

const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, A4 = 440, F4 = 349.23, D5 = 587.33;
const sounds = {
  tap: render([[880, 0, 0.07, 0.35, 'tri']], 0.09),
  correct: render([[C5, 0, 0.16, 0.4, 'tri'], [E5, 0.09, 0.16, 0.4, 'tri'], [G5, 0.18, 0.3, 0.45, 'tri']], 0.55),
  almost: render([[A4, 0, 0.18, 0.4, 'tri'], [F4, 0.14, 0.3, 0.4, 'tri']], 0.5),
  celebrate: render([[C5, 0, 0.18, 0.4, 'tri'], [E5, 0.12, 0.18, 0.4, 'tri'], [G5, 0.24, 0.18, 0.4, 'tri'], [C6, 0.36, 0.5, 0.5, 'tri'], [E5 * 2, 0.5, 0.5, 0.3, 'sine']], 1.1),
  stamp: render([[140, 0, 0.18, 0.7, 'thump'], [D5, 0.02, 0.06, 0.2, 'tri']], 0.3),
};
for (const [name, buf] of Object.entries(sounds)) fs.writeFileSync(path.join(out, `${name}.wav`), buf);
console.log('wrote', Object.keys(sounds).join(', '));
