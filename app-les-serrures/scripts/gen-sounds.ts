/**
 * Synthétise les sons du jeu (aucun fichier sous droits) : bronze feutré, carillons doux.
 * Usage : npx tsx scripts/gen-sounds.ts
 */
import { writeFileSync } from 'node:fs';

const RATE = 44100;

function wav(samples: Float32Array): Buffer {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + samples.length * 2, 4);
  b.write('WAVE', 8);
  b.write('fmt ', 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return b;
}

function buf(sec: number) {
  return new Float32Array(Math.floor(sec * RATE));
}

/** Cloche : partiels inharmoniques à décroissance exponentielle, attaque douce. */
function bell(out: Float32Array, f: number, t0: number, amp: number, decay = 1.6) {
  const partials = [
    [1, 1],
    [2.01, 0.45],
    [2.76, 0.25],
    [5.4, 0.08],
    [0.5, 0.2],
  ];
  const s0 = Math.floor(t0 * RATE);
  for (let i = s0; i < out.length; i++) {
    const t = (i - s0) / RATE;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * (3 / decay));
    let v = 0;
    for (const [r, a] of partials) v += a * Math.sin(2 * Math.PI * f * r * t) * Math.exp(-t * r * 0.6);
    out[i] += amp * env * v;
  }
}

/** Frottement de pierre : bruit filtré passe-bas, très court. */
function thud(out: Float32Array, t0: number, amp: number, len = 0.09, lp = 0.08, tone = 0) {
  let y = 0;
  const s0 = Math.floor(t0 * RATE);
  let seed = 7;
  for (let i = s0; i < Math.min(out.length, s0 + len * RATE); i++) {
    const t = (i - s0) / RATE;
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const n = (seed / 0x7fffffff) * 2 - 1;
    y += lp * (n - y);
    const env = Math.min(1, t / 0.004) * Math.exp(-t / (len / 4));
    out[i] += amp * env * (y * 3 + (tone ? Math.sin(2 * Math.PI * tone * t) * 0.5 : 0));
  }
}

function pad(out: Float32Array, freqs: number[], t0: number, amp: number, attack: number, hold: number) {
  const s0 = Math.floor(t0 * RATE);
  for (let i = s0; i < out.length; i++) {
    const t = (i - s0) / RATE;
    const env = Math.min(1, t / attack) * (t < hold ? 1 : Math.exp(-(t - hold) * 2.2));
    let v = 0;
    for (const f of freqs) v += Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * t + 0.4);
    out[i] += (amp * env * v) / freqs.length;
  }
}

function normalize(out: Float32Array, peak: number) {
  let m = 0;
  for (const s of out) m = Math.max(m, Math.abs(s));
  if (m > 0) for (let i = 0; i < out.length; i++) out[i] *= peak / m;
  // fondu final anti-clic
  const f = Math.min(out.length, 400);
  for (let i = 0; i < f; i++) out[out.length - 1 - i] *= i / f;
  return out;
}

const sounds: Record<string, Float32Array> = {};
{
  const o = buf(0.14);
  thud(o, 0, 1, 0.1, 0.06, 90);
  sounds.step = normalize(o, 0.35);
}
{
  const o = buf(1.4);
  bell(o, 1046.5, 0, 1, 1.1);
  sounds.light = normalize(o, 0.5);
}
{
  const o = buf(1.8);
  bell(o, 784, 0, 1, 1.3);
  bell(o, 1174.7, 0.07, 0.8, 1.3);
  sounds.link = normalize(o, 0.55);
}
{
  const o = buf(0.2);
  thud(o, 0, 1, 0.14, 0.04, 60);
  sounds.blocked = normalize(o, 0.3);
}
{
  const o = buf(0.7);
  pad(o, [138.6, 146.8], 0, 1, 0.01, 0.05);
  sounds.hurt = normalize(o, 0.35);
}
{
  const o = buf(0.35);
  thud(o, 0, 1, 0.25, 0.03, 70);
  bell(o, 392, 0.02, 0.15, 0.4);
  sounds.door = normalize(o, 0.35);
}
{
  const o = buf(0.09);
  thud(o, 0, 1, 0.05, 0.2);
  sounds.tap = normalize(o, 0.2);
}
{
  const o = buf(0.12);
  thud(o, 0, 1, 0.08, 0.05, 110);
  sounds.wait = normalize(o, 0.2);
}
{
  const o = buf(3.6);
  pad(o, [130.8, 196, 261.6, 329.6], 0, 0.9, 0.5, 1.2);
  [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(o, f, 0.25 + i * 0.13, 0.5, 1.8));
  sounds.win = normalize(o, 0.6);
}
{
  // impasse : deux cloches graves qui descendent, distinctes du choc contre un mur
  const o = buf(1.6);
  thud(o, 0, 0.6, 0.2, 0.04, 60);
  bell(o, 196, 0.02, 0.5, 1.2);
  bell(o, 146.8, 0.32, 0.6, 1.4);
  sounds.dead = normalize(o, 0.4);
}
for (const [k, v] of Object.entries(sounds)) writeFileSync(`assets/sounds/${k}.wav`, wav(v));
console.log(Object.keys(sounds).join(', '));
