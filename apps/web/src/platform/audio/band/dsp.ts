/*
 * What the Glade's band is made of (D-259): things that ring when struck, air pushed through a gap, many small breaks, and
 * the room they stand in. Every function adds to `out`, a sound of one channel; times are in seconds, pitches in Hz.
 */

/** Samples a second. Nothing here lives above 12 kHz, and a third less than the device's own rate is a third less work and memory. */
export const RATE = 32000;
export type Wave = Float32Array;

let seed = (Math.random() * 2 ** 32) >>> 0;
/** The studio's way to make the same take twice (scripts/sound-studio.ts). */
export const reseed = (n: number) => { seed = n >>> 0; };
/** 0..1 (mulberry32). */
export const rnd = (): number => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};
export const between = (a: number, b: number): number => a + (b - a) * rnd();
/** `v`, give or take the part `by` of it: no two strokes of a hand are the same. */
export const about = (v: number, by: number): number => v * between(1 - by, 1 + by);
export const wave = (seconds: number): Wave => new Float32Array(Math.ceil(seconds * RATE));

/** One way a thing rings: its pitch, how long until it is a thousandth (−60 dB), how loud. */
export type Mode = readonly [hz: number, t60: number, amp: number];

/** A push as long as the mallet stays on the wood (`ms`): the softer the head, the longer, and the less of the high modes it wakes. */
export const push = (ms: number): Wave => {
  const n = Math.max(2, Math.round((ms / 1000) * RATE));
  return Float32Array.from({ length: n }, (_, i) => (Math.sin((Math.PI * (i + 0.5)) / n) * Math.PI) / 2 / n);
};

/** Modes set ringing by a push, each its own damped spring. */
export function ring(out: Wave, modes: readonly Mode[], hit: Wave, at = 0, amp = 1) {
  const from = Math.round(at * RATE);
  for (const [hz, t60, a] of modes) {
    if (hz > RATE * 0.42 || !(a * amp)) continue;
    const w = (2 * Math.PI * hz) / RATE;
    const r = 10 ** (-3 / (t60 * RATE));
    const a1 = 2 * r * Math.cos(w), a2 = -r * r, g = a * amp * Math.sin(w);
    const end = Math.min(out.length, from + hit.length + Math.ceil(t60 * RATE * 1.1));
    let y1 = 0, y2 = 0;
    for (let i = from, k = 0; i < end; i++, k++) {
      const y = a1 * y1 + a2 * y2 + (k < hit.length ? hit[k]! * g : 0);
      y2 = y1; y1 = y;
      out[i]! += y;
    }
  }
}

/** How loud a breath is over its length (`p` from 0 to 1): `up` is the part of it that rises, `bow` how steeply it falls. */
const swell = (p: number, up: number, bow: number): number => (p < up ? Math.sin((p / up) * (Math.PI / 2)) ** 2 : ((1 - p) / (1 - up)) ** bow);

/** Air: noise through a band around `hz` (sliding to `to`, over `top` in the middle where given), `q` how narrow; `dull`: without the hiss over so many times `hz`. */
export function air(out: Wave, o: { at?: number; dur: number; hz: number; to?: number; top?: number; q?: number; amp: number; up?: number; bow?: number; grain?: number; dull?: number }) {
  const from = Math.round((o.at ?? 0) * RATE), n = Math.round(o.dur * RATE), end = Math.min(n, out.length - from);
  const k = 1 / (o.q ?? 1), up = o.up ?? 0.1, bow = o.bow ?? 2;
  let s1 = 0, s2 = 0, g = 0, a1 = 0, level = 0, rough = 1, want = 1, d1 = 0, d2 = 0, cut = 1;
  for (let i = 0; i < end; i++) {
    if (i % 32 === 0) {
      const p = i / n;
      const line = o.hz * ((o.to ?? o.hz) / o.hz) ** p;
      const hz = o.top ? line * (o.top / line) ** Math.sin(Math.PI * p) : line;
      g = Math.tan((Math.PI * Math.min(hz, RATE * 0.45)) / RATE);
      a1 = 1 / (1 + g * (g + k));
      if (o.dull) cut = 1 - Math.exp((-2 * Math.PI * hz * o.dull) / RATE);
      level = swell(p, up, bow) * o.amp;
      if (o.grain) { if (rnd() < 0.25) want = rnd() < o.grain ? rnd() ** 2 * 0.5 : between(0.7, 1.4); rough += (want - rough) * 0.5; }
    }
    const v3 = rnd() * 2 - 1 - s2;
    const v1 = a1 * s1 + g * a1 * v3;
    const v2 = s2 + g * v1;
    s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
    d1 += (v1 - d1) * cut; d2 += (d1 - d2) * cut;
    out[from + i]! += d2 * k * level * rough;
  }
}

/** Many small breaks or knocks: `n` of them between `at` and `at + dur`, `bow` over 1 crowds them to the front. */
export function grains(out: Wave, o: { at?: number; dur: number; n: number; hz: readonly [number, number]; t60: readonly [number, number]; amp: number; bow?: number; fade?: number; ms?: number }) {
  const hit = push(o.ms ?? 0.25);
  for (let i = 0; i < o.n; i++) {
    const p = rnd() ** (o.bow ?? 1);
    const hz = o.hz[0] * (o.hz[1] / o.hz[0]) ** rnd();
    // a few large ones among many small, as things break
    ring(out, [[hz, between(...o.t60), 1], [about(hz * 1.7, 0.2), o.t60[0], 0.5]], hit, (o.at ?? 0) + p * o.dur, o.amp * (0.12 + 0.88 * rnd() ** 3) * (1 - p) ** (o.fade ?? 0.7));
  }
}

/** A sine that slides from `hz` to `to` while it dies away (`t60`): a bubble in water, a cork, a skin let go. `late`: the slide comes at the end. */
export function drip(out: Wave, o: { at?: number; hz: number; to: number; t60: number; amp: number; soft?: number; late?: number }) {
  const from = Math.round((o.at ?? 0) * RATE), n = Math.min(out.length - from, Math.round(o.t60 * RATE * 1.1));
  const soft = Math.max(1, Math.round((o.soft ?? 0.0012) * RATE)), slide = o.t60 * 0.45 * RATE;
  const fall = 10 ** (-3 / (o.t60 * RATE));
  let phase = 0, turn = 0, amp = o.amp;
  for (let i = 0; i < n; i++, amp *= fall) {
    if (i % 16 === 0) turn = (2 * Math.PI * o.hz * (o.to / o.hz) ** (Math.min(1, (i + 8) / slide) ** (o.late ?? 1))) / RATE;
    out[from + i]! += Math.sin(phase) * amp * (i < soft ? i / soft : 1);
    phase += turn;
  }
}

/** A plucked string (Karplus and Strong): a short tangle of noise that runs round, a little duller each time. */
export function string(out: Wave, hz: number, t60: number, bright: number, amp: number) {
  // (the averaging in the loop is half a sample late, the allpass takes the rest of the period)
  const period = RATE / hz - 0.5, n = Math.floor(period - 0.2), frac = period - n;
  const c = (1 - frac) / (1 + frac), line = new Float32Array(n);
  let was = 0, sum = 0;
  for (let i = 0; i < n; i++) sum += line[i] = was += (rnd() * 2 - 1 - was) * bright;
  // plucked a fifth of the way along, where every fifth overtone is still
  const pick = Math.max(1, Math.round(n / 5)), start = line.map((v, i) => v - sum / n - (line[(i + n - pick) % n]! - sum / n));
  const top = start.reduce((m, v) => Math.max(m, Math.abs(v)), 1e-6);
  const loss = 10 ** (-3 / (t60 * hz));
  let last = 0, x1 = 0, y1 = 0;
  for (let i = 0, k = 0; i < out.length; i++, k = (k + 1) % n) {
    const v = start[k]!;
    const x = loss * 0.5 * (v + last);
    last = v;
    const y = c * x + x1 - c * y1;
    x1 = x; y1 = y;
    start[k] = y;
    out[i]! += (v / top) * amp * Math.min(1, i / 24);
  }
}

/** A soft pipe of clay: nearly a pure note that flutters with the breath that makes it and is slow to speak, never twice alike; breath round it, the pitch settling as the breath does, a slow shake later on. */
export function pipe(out: Wave, o: { at?: number; hz: number; to?: number; dur: number; amp: number; air: number }) {
  const from = Math.round((o.at ?? 0) * RATE), n = Math.min(out.length - from, Math.round(o.dur * RATE));
  const up = Math.min(between(0.045, 0.075), o.dur * between(0.32, 0.45)) * RATE, down = Math.min(0.09, o.dur * 0.45) * RATE, shake = between(4.8, 5.6), late = rnd() * 6;
  let phase = 0, wander = 0, turn = 0, e = 0, rise = 0, puff = 1;
  const low = between(35, 70), edge = between(0.09, 0.17);
  for (let i = 0; i < n; i++, e += rise) {
    if (i % 16 === 0) {
      const t = i / RATE, p = i / n, q = Math.min(1, (i + 16) / n);
      if (i % 64 === 0) { wander += (between(-0.007, 0.007) - wander) * 0.14; puff += (between(0.6, 1.4) - puff) * 0.16; }
      // a slide begins and ends gently, as a finger rolls off a hole
      const s = p * p * (3 - 2 * p);
      const cents = -low * Math.exp(-t / 0.024) + 11 * Math.min(1, Math.max(0, (t - 0.16) / 0.2)) * Math.sin(2 * Math.PI * shake * t + late);
      turn = (2 * Math.PI * o.hz * ((o.to ?? o.hz) / o.hz) ** s * 2 ** (cents / 1200) * (1 + wander)) / RATE;
      rise = (Math.min(1, (q * n) / up) ** 1.4 * Math.min(1, (n - q * n) / down) ** 1.3 * (1 - 0.18 * q) * puff - e) / 16;
    }
    phase += turn;
    out[from + i]! += o.amp * e * (Math.sin(phase) + edge * e * Math.sin(2 * phase) + 0.07 * e * Math.sin(3 * phase));
  }
  air(out, { at: o.at, dur: o.dur, hz: o.hz, to: o.to, q: 3.5, amp: 1.6 * o.air * o.amp, up: 0.08, bow: 0.8 });
  // the breath over the hole: first of all, and a little of it to the end
  air(out, { at: o.at, dur: Math.min(0.07, o.dur), hz: o.hz * 1.9, q: 0.9, amp: o.air * o.amp * 1.7, up: 0.15, dull: 1.6 });
  air(out, { at: o.at, dur: o.dur, hz: o.hz * 1.8, q: 0.7, amp: o.air * o.amp * 0.7, up: 0.2, bow: 0.7, dull: 1.6, grain: 0.3 });
}

/** The Glade's one light room, the same round everything: a few near walls of leaves and wood, and a breath of tail. */
export function room(dry: Wave, wet: number): Wave {
  const PAD = 896, n = dry.length + Math.round(0.16 * RATE), out = new Float32Array(n);
  // (what the walls are given stands `PAD` samples late, so there is no looking before its beginning)
  const soft = new Float32Array(n + PAD), a = new Float32Array(1187), b = new Float32Array(1523);
  let low = 0, x1 = 0, y1 = 0, ia = 0, ib = 0;
  for (let i = 0; i < n; i++) {
    const x = i < dry.length ? dry[i]! : 0, j = i + PAD;
    soft[j] = low += (x - low) * 0.42;
    // walls 2, 3.3, 4.8, 6.6 and 9 metres off and back
    const w = 0.2 * soft[j - 195]! - 0.16 * soft[j - 310]! + 0.13 * soft[j - 445]! - 0.1 * soft[j - 618]! + 0.08 * soft[j - 842]!;
    const tail = a[ia]! - b[ib]!;
    a[ia] = w + a[ia]! * 0.42 + b[ib]! * 0.12;
    b[ib] = w + b[ib]! * 0.38 - a[ia]! * 0.1;
    if (++ia === 1187) ia = 0;
    if (++ib === 1523) ib = 0;
    const v = x + (w + tail * 0.35) * wet;
    // nothing under what a small loudspeaker plays: it would only take room from the rest
    y1 = 0.982 * (y1 + v - x1);
    x1 = v;
    out[i] = y1;
  }
  return out;
}
