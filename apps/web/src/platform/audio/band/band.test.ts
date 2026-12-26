import { beforeEach, describe, expect, it } from 'vitest';
import { CUES, type CueName, type Score } from './cues';
import { RATE, reseed, type Wave } from './dsp';
import { KINDS, rung } from './kinds';
import { stepHz } from './mixer';
import { render, SOUNDS, type Sound, type SoundName } from './sounds';

/* Nobody can listen here, so the band is measured: what each thing is by its nature, and what no sound of a child's game may be. */

const NAMES = Object.keys(SOUNDS) as SoundName[];
const all = SOUNDS as Record<SoundName, Sound>;
const play = (name: SoundName, o: { hz?: number; strong?: number } = {}) => { const s = all[name]; return render(name, { hz: o.hz ?? s.hz, to: o.hz ?? s.hz, strong: o.strong ?? 0.5, long: s.long }).data; };
/** How strongly one pitch is in it, over the first `seconds`. */
const at = (x: Wave, hz: number, from = 0, seconds = 0.05) => {
  let re = 0, im = 0;
  const n = Math.round(seconds * RATE), o = Math.round(from * RATE);
  for (let i = 0; i < n; i++) { const v = (x[o + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); re += v * Math.cos((2 * Math.PI * hz * i) / RATE); im += v * Math.sin((2 * Math.PI * hz * i) / RATE); }
  return Math.hypot(re, im) / n;
};
const power = (x: Wave) => x.reduce((s, v) => s + v * v, 0);
/** What is left of it above `hz` (two gentle slopes). */
const above = (x: Wave, hz: number) => { const a = 1 - Math.exp((-2 * Math.PI * hz) / RATE); let l = 0, m = 0; return x.map((v) => { l += (v - l) * a; const h = v - l; m += (h - m) * a; return h - m; }); };
const top = (x: Wave) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

beforeEach(() => reseed(259));

describe.each(NAMES)('%s', (name) => {
  it('starts and ends at nothing, is never wild and never long', () => {
    for (const strong of [0, 0.5, 1]) {
      const x = play(name, { strong }), high = top(x);
      expect(x.every(Number.isFinite)).toBe(true);
      expect(high).toBeGreaterThan(0.02);
      expect(high).toBeLessThanOrEqual(0.7501);
      expect(Math.abs(x[0]!)).toBeLessThan(high * 0.35); // (the push of a mallet takes a few samples)
      expect(Math.abs(x.at(-1)!)).toBeLessThan(high * 0.001);
      expect(x.length / RATE).toBeLessThan(1.4);
      expect(Math.abs(x.reduce((a, b) => a + b, 0) / x.length)).toBeLessThan(high * 0.005);
    }
  });
  it('is heard on a phone, and is not shrill', () => {
    const x = play(name);
    expect(power(above(x, 400)) / power(x)).toBeGreaterThan(0.04);
    expect(power(above(x, 6000)) / power(x)).toBeLessThan(0.35);
  });
  it('is another each time', () => {
    const a = play(name), b = play(name), n = Math.min(a.length, b.length);
    let diff = 0;
    for (let i = 0; i < n; i++) diff += (a[i]! - b[i]!) ** 2;
    expect(diff / power(a)).toBeGreaterThan(0.0005);
  });
});

describe('the bars', () => {
  it('a marimba’s bar sounds at 1, 3.9 and 9.2, and only the first stays', () => {
    const x = play('marimba', { hz: 440, strong: 1 });
    for (const k of [3.93, 9.24]) expect(at(x, 440 * k)).toBeGreaterThan(4 * at(x, 440 * (k - 0.9)));
    const early = at(x, 440 * 3.93) / at(x, 440), late = at(x, 440 * 3.93, 0.25) / at(x, 440, 0.25);
    expect(early).toBeGreaterThan(0.03);
    expect(late).toBeLessThan(early / 4);
  });
  it('a small bell at 1, 2.76 and 5.4', () => { const x = play('bell', { hz: 1046.5, strong: 1 }); for (const k of [2.756, 5.404]) expect(at(x, 1046.5 * k)).toBeGreaterThan(4 * at(x, 1046.5 * (k - 0.6))); });
  it.each(['marimba', 'kalimba', 'bell', 'harp', 'clink'] as const)('%s is in tune', (name) => {
    for (const hz of [stepHz(0), stepHz(4), stepHz(6)]) { const x = play(name, { hz }), here = at(x, hz, 0.01, 0.1); for (const off of [0.94, 1.06]) expect(here).toBeGreaterThan(2 * at(x, hz * off, 0.01, 0.1)); }
  });
  it.each(['marimba', 'kalimba', 'bell', 'harp', 'block'] as const)('%s is brighter when it is struck harder', (name) => {
    const bright = (strong: number) => { let s = 0; for (let i = 0; i < 4; i++) { const x = play(name, { strong }); s += power(above(x, 2500)) / power(x); } return s; };
    expect(bright(1)).toBeGreaterThan(1.15 * bright(0));
  });
});

describe('the cues', () => {
  const steps: number[] = [];
  const read = (name: keyof typeof CUES) => {
    const notes: { name: SoundName; delay: number; hz?: number }[] = [];
    const add = (n: SoundName | CueName, o: { delay?: number; gain?: number; strong?: number; step?: number }, delay = 0) => { if (o.step !== undefined) steps.push(o.step); notes.push({ name: n as SoundName, delay: (o.delay ?? 0) + delay, hz: o.step === undefined ? undefined : stepHz(o.step) }); };
    const score: Score = { play: (n, o = {}) => add(n, o), tune: (n, line, o = {}) => line.forEach((s, i) => { for (const step of s === null ? [] : [s].flat()) add(n, { ...o, step }, i * (o.every ?? 0.1)); }) };
    CUES[name][2](score);
    return notes;
  };
  it('the five notes are C D E G A', () => { expect([0, 1, 2, 3, 4, 5, -1].map((s) => Math.round(stepHz(s)))).toEqual([523, 587, 659, 784, 880, 1047, 440]); });
  it.each(Object.keys(CUES) as (keyof typeof CUES)[])('%s begins at once and is over before the next thing', (name) => {
    const notes = read(name);
    expect(Math.min(...notes.map((n) => n.delay))).toBeLessThan(0.005);
    expect(Math.max(...notes.map((n) => n.delay))).toBeLessThan(1);
    expect(steps.every(Number.isInteger)).toBe(true);
  });
  it('nothing is louder than a win, and only what is little is one stroke', () => {
    const loud = (n: CueName) => { const [k, s] = CUES[n]; return KINDS[k].from + (KINDS[k].to - KINDS[k].from) * s; };
    for (const n of Object.keys(CUES) as CueName[]) if (n !== 'win') expect(loud(n), n).toBeLessThan(loud('win'));
    expect(loud('lose')).toBeLessThan(loud('win') - 4);
    expect(loud('fade')).toBeLessThan(loud('power') - 6);
    expect(read('count')).toHaveLength(1);
  });
  it('one more in a row climbs nine steps and goes round on top, never shrill', () => {
    const ladder = Array.from({ length: 40 }, (_, i) => rung(i + 1));
    expect(ladder.slice(0, 9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    for (let i = 1; i < 40; i++) { expect(ladder[i]).not.toBe(ladder[i - 1]); expect(stepHz(ladder[i]!)).toBeLessThan(2000); }
    for (const odd of [0, -3, NaN, 2.4]) expect(Number.isInteger(rung(odd))).toBe(true);
  });
  it('a power’s end goes down and its beginning up', () => {
    const line = (n: keyof typeof CUES) => read(n).flatMap((x) => (x.hz && x.name !== 'bell' ? [x.hz] : []));
    expect(line('fade')[1]).toBeLessThan(line('fade')[0]!);
    expect(line('power')).toEqual([...line('power')].sort((a, b) => a - b));
  });
});
