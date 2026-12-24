import { rand, randInt, type HasRng } from '../../kit/rng';
import { SKIES } from './data';
import type { CloudKind, Difficulty, GiftSpec, Motion, Shape, WaveSpec } from './types';
import { easeInOut } from './world';

/**
 * Formations and waves (D-200). A formation is a shape (where each cloud's place is about the formation's middle) and
 * a motion (how the places move as time goes): rows that sway, a ring that turns, a snake, columns that bob, a block
 * that marches down a step at a time. A wave is a formation with its clouds, built here from the sky's tables and a
 * seed; three kinds of wave have nothing to tickle (a shower, a flock, cloud walls with a gap).
 */

/** The formation's middle, and how far a place may be from it. */
export const FORM = { cx: 5, cy: 3.9, maxX: 4.2, maxY: 2.5 } as const;

const TAU = Math.PI * 2;
/** How long a marching block glides at each of its steps. */
const GLIDE = 12;
const cache = new Map<string, readonly number[]>();

function rowsOf(o: number[], counts: readonly number[], dx: number, dy: number, x0 = 0): void {
  counts.forEach((c, r) => { for (let i = 0; i < c; i++) o.push(x0 + (i - (c - 1) / 2) * dx, (r - (counts.length - 1) / 2) * dy); });
}
/** `n` shared over `rows` rows, the fuller ones first. */
function share(n: number, rows: number): number[] {
  const out: number[] = [];
  let left = n;
  for (let r = 0; r < rows; r++) { const c = Math.ceil(left / (rows - r)); out.push(c); left -= c; }
  return out;
}

function build(shape: Shape, n: number): number[] {
  const o: number[] = [];
  switch (shape) {
    case 'rows': rowsOf(o, share(n, Math.ceil(n / 7)), 1.25, 1.15); break;
    case 'vee':
      for (let i = 0; i < n; i++) { const k = Math.ceil(i / 2); o.push((i % 2 ? -1 : 1) * k * 0.62, -k * 0.52); }
      break;
    case 'ring': {
      const inner = n > 9 ? Math.floor(n / 3) : 0;
      for (let i = 0; i < inner; i++) o.push(Math.cos((i / inner) * TAU) * 1.15, Math.sin((i / inner) * TAU) * 1.15);
      const outer = n - inner;
      const r = inner ? 2.5 : 1.3 + outer * 0.09;
      for (let i = 0; i < outer; i++) o.push(Math.cos((i / outer) * TAU + 0.3) * r, Math.sin((i / outer) * TAU + 0.3) * r);
      break;
    }
    case 'diamond': {
      const k = Math.ceil(Math.sqrt(n));
      const counts: number[] = [];
      for (let r = 1; r <= k; r++) counts.push(r);
      for (let r = k - 1; r >= 1; r--) counts.push(r);
      // too many places: the widest row gives one up, time after time
      for (let extra = k * k - n; extra > 0; extra--) {
        let widest = 0;
        counts.forEach((c, r) => { if (c > counts[widest]!) widest = r; });
        if (counts[widest]! > 1) counts[widest]!--; else counts.pop();
      }
      rowsOf(o, counts, 1.2, 0.82);
      break;
    }
    case 'cross': {
      const across = Math.min(7, Math.ceil(n / 2));
      rowsOf(o, [across], 1.2, 0);
      for (let i = 0; i < n - across; i++) o.push(0, (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1) * 1.05);
      break;
    }
    case 'arc': {
      const rows = n > 8 ? 2 : 1;
      share(n, rows).forEach((c, r) => {
        for (let i = 0; i < c; i++) { const x = (i - (c - 1) / 2) * Math.min(1.25, 7.8 / Math.max(1, c - 1)); o.push(x, (x / 3.9) * (x / 3.9) * 1.7 - 0.9 + r * 1.15); }
      });
      break;
    }
    case 'columns': {
      const cols = n <= 8 ? 3 : n <= 15 ? 4 : 5;
      share(n, cols).forEach((c, k) => { for (let i = 0; i < c; i++) o.push((k - (cols - 1) / 2) * 1.9, (i - (c - 1) / 2) * 1.05); });
      break;
    }
    case 'checker':
      for (let i = 0; i < n; i++) { const cell = i * 2; const r = Math.floor(cell / 8); o.push(((cell % 8) + (r % 2)) * 1.02, r * 0.98); }
      break;
    case 'wings': {
      const half = Math.ceil(n / 2);
      rowsOf(o, share(half, Math.ceil(half / 3)), 1.1, 1.05, -2.7);
      rowsOf(o, share(n - half, Math.max(1, Math.ceil((n - half) / 3))), 1.1, 1.05, 2.7);
      break;
    }
    case 'stairs':
      for (let i = 0; i < n; i++) o.push((i - (n - 1) / 2) * Math.min(1.1, 8 / Math.max(1, n - 1)), ((i % 4) - 1.5) * 0.95);
      break;
  }
  // about the middle, and inside the room a formation has
  let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
  for (let i = 0; i < o.length; i += 2) { x0 = Math.min(x0, o[i]!); x1 = Math.max(x1, o[i]!); y0 = Math.min(y0, o[i + 1]!); y1 = Math.max(y1, o[i + 1]!); }
  const kx = Math.min(1, (FORM.maxX * 2) / Math.max(0.01, x1 - x0));
  const ky = Math.min(1, (FORM.maxY * 2) / Math.max(0.01, y1 - y0));
  for (let i = 0; i < o.length; i += 2) { o[i] = (o[i]! - (x0 + x1) / 2) * kx; o[i + 1] = (o[i + 1]! - (y0 + y1) / 2) * ky; }
  // (the last number: how far the formation reaches sideways, so its sway knows its room)
  o.push(((x1 - x0) / 2) * kx);
  return o;
}

/** The places of a shape for `n` clouds, about its middle: x and y by turns, then its half-width. Worked out once. */
export function baseSlots(shape: Shape, n: number): readonly number[] {
  const key = `${shape}${n}`;
  let b = cache.get(key);
  if (!b) { b = build(shape, n); if (cache.size > 400) cache.clear(); cache.set(key, b); }
  return b;
}

/** Where place `i` of `n` is after `t` steps of the formation's clock, written into `out`. */
export function slotAt(shape: Shape, motion: Motion, i: number, n: number, t: number, out: { x: number; y: number }): void {
  const b = baseSlots(shape, Math.max(1, n));
  const j = Math.min(i, Math.max(1, n) - 1) * 2;
  let x = b[j]!;
  let y = b[j + 1]!;
  // the room to sway or march in before the widest place meets the field's side
  const room = Math.max(0, Math.min(1.5, 4.45 - b[b.length - 1]!));
  switch (motion) {
    case 'still': y += Math.sin(t * 0.03 + i) * 0.08; break;
    case 'sway': x += Math.sin(t * 0.018) * room; break;
    case 'march': {
      // a step every 36 steps of the clock: twelve to one side, a step down, twelve back; each step a short glide,
      // so a cloud is never suddenly somewhere else
      const phase = Math.floor(t / 36);
      const k = phase > 0 ? easeInOut(Math.min(1, (t - phase * 36) / GLIDE)) : 1;
      for (let i = 0; i < 2; i++) {
        const p = phase - i;
        const share = i ? 1 - k : k;
        if (share <= 0) continue;
        const m = p % 24;
        x += share * (((m < 12 ? m : 24 - m) - 6) / 6) * room;
        y += share * Math.min(4, Math.floor((p + 6) / 12)) * 0.4;
      }
      break;
    }
    case 'spin': {
      const a = t * 0.012;
      const c = Math.cos(a); const s = Math.sin(a);
      // (a little smaller, so the widest shape still turns inside the field)
      const rx = (x * c - y * s) * 0.85;
      y = (x * s + y * c) * 0.68;
      x = rx;
      break;
    }
    case 'snake': {
      const u = t * 0.02 - i * 0.34;
      x = 3.9 * Math.sin(u);
      y = 1.5 * Math.sin(2 * u);
      break;
    }
    case 'colsway': y += Math.sin(t * 0.03 + x * 1.7) * 0.55; break;
    case 'breathe': { const k = 0.9 + 0.14 * Math.sin(t * 0.025); x *= k; y *= k; break; }
  }
  out.x = FORM.cx + x;
  out.y = FORM.cy + y;
}

/* ---------------- waves ---------------- */

const BLANK: WaveSpec = { type: 'form', shape: 'rows', motion: 'still', kinds: [], entry: 0, wind: 0, gifts: [], sec: 0, dive: 0, divers: 1, boss: -1 };

/** A formation to tickle. */
export const formWave = (shape: Shape, motion: Motion, kinds: CloudKind[], more: Partial<WaveSpec> = {}): WaveSpec => ({ ...BLANK, shape, motion, kinds, ...more });
/** A wave with nothing to tickle: a shower to dodge, a flock that only drops raindrops, cloud walls with a gap. */
export const twistWave = (type: 'meteor' | 'bonus' | 'gap', sec: number): WaveSpec => ({ ...BLANK, type, sec });
export const bossWave = (boss: number): WaveSpec => ({ ...BLANK, type: 'boss', boss, kinds: ['boss'] });

/** `n` clouds drawn from kinds with weights. A puffer, a grump or a rumbler comes at most three times a wave. */
export function mixKinds(h: HasRng, n: number, weights: ReadonlyArray<readonly [CloudKind, number]>): CloudKind[] {
  const total = weights.reduce((a, w) => a + w[1], 0);
  const out: CloudKind[] = [];
  let big = 0;
  for (let i = 0; i < n; i++) {
    let roll = rand(h) * total;
    let kind: CloudKind = weights[0]![0];
    for (const [k, w] of weights) { roll -= w; if (roll <= 0) { kind = k; break; } }
    if (kind === 'puffer' || kind === 'grump' || kind === 'rumbler') { if (big >= 3) kind = weights[weights.length - 1]![0]; else big++; }
    out.push(kind);
  }
  return out;
}

const HELPS: readonly GiftSpec[] = ['shield', 'magnet', 'slow', 'double'];

/** What a wave's clouds carry: most waves a beam's gift, now and then a help. */
export function waveGifts(h: HasRng, beamChance: number, helpChance: number): GiftSpec[] {
  const g: GiftSpec[] = [];
  if (rand(h) < beamChance) g.push('beam');
  if (rand(h) < helpChance) g.push(HELPS[randInt(h, HELPS.length)]!);
  return g;
}

/** How a stage along the path (0 to 95) plays: how sulky its clouds are, how busy, how many come and how often one swoops. */
export function stageNumbers(g: number): { hp: number; pace: number; count: number; dive: number; divers: number } {
  return { hp: 1 + g * 0.034, pace: Math.min(1.3, 0.5 + g * 0.0085), count: Math.round(6 + g * 0.1), dive: Math.round(320 - g * 1.7), divers: 1 + Math.floor(g / 36) };
}

/**
 * A wave from a sky's tables (`plus` clouds more than the stage's usual: its last wave is its largest): `fresh` are the kinds the stage is about (they come most), the rest of the sky's kinds
 * fill in. `g` is the stage's number along the path.
 */
export function skyWave(h: HasRng, sky: number, g: number, fresh: readonly CloudKind[], more: Partial<WaveSpec> = {}, plus = 0): WaveSpec {
  const def = SKIES[sky]!;
  const num = stageNumbers(g);
  const weights: Array<readonly [CloudKind, number]> = [];
  for (const k of fresh) weights.push([k, 3]);
  for (const k of def.clouds) if (!fresh.includes(k)) weights.push([k, sky === 0 ? 1.5 : 1]);
  // (the plain pouter is the fallback, and always part of the flock)
  if (!weights.some((w) => w[0] === 'pouter')) weights.push(['pouter', 1.5]);
  else weights.push(weights.splice(weights.findIndex((w) => w[0] === 'pouter'), 1)[0]!);
  const shape = def.shapes[randInt(h, def.shapes.length)]!;
  const motion = def.motions[randInt(h, def.motions.length)]!;
  const n = Math.max(4, Math.min(20, num.count + plus + randInt(h, 5) - 2));
  const kinds = mixKinds(h, n, weights.filter((w) => w[0] !== 'streaker'));
  // a streaker does not keep a place: it crosses, so it rides along as an extra
  if (fresh.includes('streaker') || (def.clouds.includes('streaker') && rand(h) < 0.5)) kinds.push('streaker');
  return formWave(shape, motion, kinds, { entry: randInt(h, 4), gifts: waveGifts(h, 0.8, 0.35), dive: num.dive, divers: num.divers, ...more });
}

/** The skies an endless run has reached by a wave (it climbs a sky every four waves, then goes round). */
export const endlessSky = (wave: number): number => Math.floor(wave / 4) % SKIES.length;

/** Endless: the wave after `wave` (from 0): every tenth a boss, every fifth before it a wave with nothing to tickle. */
export function endlessWave(h: HasRng, wave: number, difficulty: Difficulty): WaveSpec {
  if (wave % 10 === 9) return bossWave(Math.floor(wave / 10) % 12);
  if (wave % 5 === 4) return twistWave((['bonus', 'meteor', 'gap'] as const)[Math.floor(wave / 5) % 3]!, difficulty === 'calm' ? 9 : 11);
  const sky = endlessSky(wave);
  const g = Math.min(95, wave * (difficulty === 'turbo' ? 5 : difficulty === 'classic' ? 4 : 3) + (difficulty === 'turbo' ? 16 : 0));
  const def = SKIES[sky]!;
  return skyWave(h, sky, g, def.clouds.slice(0, 2), { wind: wave > 6 && rand(h) < 0.2 ? (rand(h) < 0.5 ? -1 : 1) : 0 });
}
