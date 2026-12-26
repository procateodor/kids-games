import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '../registry';
import { configFromLevel } from '../highway/engine/config';
import { createGame, tick } from '../highway/engine/game';
import { LEVELS } from '../highway/engine/levels';
import { speaking } from '@/platform/audio/speaking';
import { ROOM, UNDER_VOICE } from '@/platform/audio/band';
import { reseed } from '@/platform/audio/band/dsp';
import { SOUNDS } from '@/platform/audio/band/sounds';
import type { Score } from '@/platform/audio/band/cues';
import { Desk, fetchBand, type Kind } from '@/platform/audio/player';
import { GameSound } from './sound';

/** The games' sounds, on a context that writes down what it is given; nothing here can be heard, so it is added up, sample by sample. */

type Step = [kind: 'set' | 'target', value: number, at: number, ease: number];
class Param {
  steps: Step[] = [];
  value = 1;
  setValueAtTime(v: number, t: number) { this.steps.push(['set', v, t, 0]); this.value = v; }
  setTargetAtTime(v: number, t: number, ease: number) { this.steps.push(['target', v, t, ease]); this.value = v; }
}
class Gain { gain = new Param(); to: unknown = null; also: unknown = null; connect(n: unknown) { if (this.to) this.also = n; else this.to = n; return n; } disconnect() { this.to = null; } }
class Pan extends Gain { pan = new Param(); }
class Source {
  playbackRate = { value: 1 };
  buffer: { data: Float32Array; rate: number } | null = null;
  out: Gain | null = null; t0 = 0; t1 = 0;
  connect(n: Gain) { this.out = n; return n; }
  start(t: number) { this.t0 = t; }
  stop(t: number) { this.t1 = t; }
  /** How high it was put: its own gain, of samples that reach some 0.1 to 0.75. */
  get gain() { return this.out!.gain.steps[0]![1]; }
}
class Ctx {
  static last: Ctx;
  static begins: AudioContextState = 'running';
  state: AudioContextState = Ctx.begins;
  currentTime = 0;
  destination = {};
  played: Source[] = [];
  constructor() { Ctx.last = this; Ctx.many++; }
  static many = 0;
  createGain() { return new Gain(); }
  createStereoPanner() { return new Pan(); }
  createBufferSource() { const s = new Source(); this.played.push(s); return s; }
  createBuffer(_: number, length: number, rate: number) { const data = new Float32Array(length); return { data, rate, length, copyToChannel(x: Float32Array) { data.set(x); }, getChannelData: () => data }; }
  resume = vi.fn(async () => {});
  suspend = vi.fn(async () => { this.state = 'suspended'; });
  close = vi.fn(async () => {});
  /** What a sound goes through on its way out, and by how much it is turned down there. */
  way(s: Source) { const all: Gain[] = []; for (let n: unknown = s.out; n instanceof Gain; n = n.to) all.push(n); return all; }
  /** The sounds that still reach the loudspeaker, and the highest sample all their waves together come to (at 16 kHz). */
  heard() { return this.played.filter((s) => { const w = this.way(s); return w.at(-1)?.to === this.destination && w.slice(1, -1).every((g) => g.gain.value > 0); }); }
  most(): number {
    const RATE = 16000, all = this.heard(), end = Math.max(0, ...all.map((s) => s.t1)), sum = new Float32Array(Math.ceil(end * RATE) + 1);
    for (const s of all) {
      const { data, rate } = s.buffer!, g = this.way(s).slice(1).reduce((v, n) => v * n.gain.value, s.gain), k = (rate * s.playbackRate.value) / RATE;
      for (let i = Math.round(s.t0 * RATE), n = 0; i < s.t1 * RATE; i++, n++) sum[i]! += g * (data[Math.round(n * k)] ?? 0);
    }
    return sum.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  }
}

class Loud extends GameSound {
  hit(hz: number, gain = 1, delay = 0) { this.play('marimba', { hz, gain, delay, strong: 0.5 }); }
  old(hz: number, gain = 0.2) { this.tone(hz, 0.2, { type: 'triangle', gain }); }
}
const pass = async (ms: number) => { Ctx.last.currentTime += ms / 1000; await vi.advanceTimersByTimeAsync(ms); };

let level = 1;
const make = <S extends GameSound>(C: new (level: () => number) => S): S => { const s = new C(() => level); s.unlock(); return s; };

beforeAll(async () => { await fetchBand(); });
beforeEach(() => { level = 1; speaking.now = false; Ctx.begins = 'running'; vi.useFakeTimers(); vi.stubGlobal('AudioContext', Ctx); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('many sounds together', () => {
  it('never add up to more than there is room for, so nothing is cut flat', () => {
    const s = make(Loud);
    for (let i = 0; i < 24; i++) s.hit(300 + i * 40, 4, i * 0.0015);
    expect(Ctx.last.most()).toBeGreaterThan(0.45);
    expect(Ctx.last.most()).toBeLessThanOrEqual(ROOM + 1e-6);
  });

  const games = import.meta.glob<Record<string, unknown>>('../*/ui/sound.ts');
  it('(every game has its sounds)', () => { expect(Object.keys(games)).toHaveLength(GAMES.length); });
  it.each(Object.entries(games))('every cue of a game on one step stays under the ceiling: %s', async (file, load) => {
    const C = Object.values(await load()).find((v) => typeof v === 'function' && v.prototype instanceof GameSound) as new (l: () => number) => GameSound;
    const s = make(C);
    for (const p of [C.prototype, GameSound.prototype]) for (const name of Object.getOwnPropertyNames(p)) {
      if (/^(constructor|tone|big|tap|strike)$/.test(name)) continue; // (the kit's own helpers, and Snap's: each of its cues goes through it)
      (s as unknown as Record<string, (...a: unknown[]) => void>)[name]!(3, 5);
    }
    // the later notes of a tune are made in the moments after
    await vi.advanceTimersByTimeAsync(600);
    expect(Ctx.last.played.length).toBeGreaterThan(8);
    expect(Ctx.last.most(), file).toBeGreaterThan(0.05);
    expect(Ctx.last.most(), file).toBeLessThanOrEqual(ROOM + 1e-6);
    s.dispose();
  });

  it('the same sound twice on one step is one, not one twice as loud', () => {
    const s = make(Loud);
    for (let i = 0; i < 8; i++) s.hit(210);
    expect(Ctx.last.heard()).toHaveLength(1);
    Ctx.last.currentTime = 0.1;
    s.hit(210);
    expect(Ctx.last.heard()).toHaveLength(2);
  });

  it('a lone cue is as loud as it asks, also after a long row of them', async () => {
    const s = make(Loud);
    for (let i = 0; i < 40; i++) { s.hit(400); await pass(100); }
    const gains = Ctx.last.played.map((n) => n.gain), mean = gains.reduce((a, b) => a + b) / 40;
    expect(gains).toHaveLength(40);
    for (const g of gains) expect(Math.abs(g / mean - 1)).toBeLessThan(0.1);
  });

  it('is never the same twice in a row: another take, another hair of pitch and loudness', async () => {
    const s = make(Loud);
    // (its other takes are made in the moments after the first)
    for (let i = 0; i < 14; i++) { s.hit(400); await pass(400); }
    const [, , ...rest] = Ctx.last.played;
    rest.forEach((n, i) => { if (i) { expect(n.buffer).not.toBe(rest[i - 1]!.buffer); expect(n.playbackRate.value).not.toBe(rest[i - 1]!.playbackRate.value); expect(n.gain).not.toBe(rest[i - 1]!.gain); } });
    // (and a melody stays in tune: within five hundredths of a half-tone)
    const by = rest.map((n) => n.playbackRate.value);
    expect(1200 * Math.log2(Math.max(...by) / Math.min(...by))).toBeLessThan(10);
  });
});

describe('what gives way when things meet', () => {
  class Cues extends GameSound {
    bite(n = 1) { this.cue('gain', (b) => { b.play('crunch'); b.play('kalimba', { combo: n, delay: 0.03 }); }); }
    touch() { this.play('cloth', { as: 'touch' }); }
    tell(k: Kind, hz: number, delay = 0) { this.play('marimba', { hz, as: k, delay }); }
  }
  /** What is left at the end of each sound asked for, in the order asked: 1 whole, 0 gone. */
  const left = () => Ctx.last.played.map((s) => Ctx.last.way(s).slice(1, -1).reduce((v, g) => v * g.gain.value, 1));

  it('a cue is brought to its kind’s loudness, however it was written', () => {
    const height = (k: Kind, gain: number, strong: number, many: number) => { const s = make(Cues); (s as unknown as { cue(k: Kind, w: (b: Score) => void, o: object): void }).cue(k, (b) => { for (let i = 0; i < many; i++) b.play('marimba', { step: i, gain, delay: i * 0.001 }); }, { strong }); const n = Ctx.last.played.reduce((v, x) => v + x.gain ** 2, 0); s.dispose(); return 10 * Math.log10(n); };
    for (const k of ['touch', 'gain', 'event'] as const) {
      const one = height(k, 1, 0.5, 1);
      expect(Math.abs(height(k, 0.2, 0.5, 1) - one)).toBeLessThan(2);
      expect(Math.abs(height(k, 1, 0.5, 4) - one)).toBeLessThan(2);
      expect(height(k, 1, 1, 1)).toBeGreaterThan(height(k, 1, 0, 1) + 2);
    }
    expect(height('event', 1, 0.5, 1)).toBeGreaterThan(height('gain', 1, 0.5, 1) + 2);
    expect(height('gain', 1, 0.5, 1)).toBeGreaterThan(height('touch', 1, 0.5, 1) + 3);
  });
  it('on one step the child’s own touch is left out beside something gained, and of a gain beside an event only the thing stays', () => {
    let s = make(Cues);
    s.bite(); s.touch();
    expect(Ctx.last.played).toHaveLength(2);
    s = make(Cues);
    s.touch(); s.bite();
    expect(left()).toEqual([0, 1, 1]);
    s = make(Cues);
    s.tell('event', 523); s.bite();
    expect(Ctx.last.played).toHaveLength(2);
    expect(left()).toEqual([1, 1]);
  });
  it('it is the moment a cue is heard that counts, not when it was asked for: a landing later on is no part of this step', async () => {
    // (what is not made yet is placed a moment later)
    const placed = () => vi.advanceTimersByTimeAsync(20);
    let s = make(Cues);
    s.tell('touch', 440, 0.3); s.tell('event', 784);
    await placed();
    expect(left()).toEqual([1, 1]);
    s = make(Cues);
    s.tell('event', 784, 0.3); s.tell('gain', 440); s.tell('touch', 523, 0.3);
    await placed();
    expect(left()).toEqual([1, 1]); // (the touch, heard with the event, is left out)
    s = make(Cues);
    s.tell('gain', 440, 0.3); s.tell('gain', 440);
    await placed();
    expect(Ctx.last.played).toHaveLength(2);
    s = make(Cues);
    s.tell('gain', 440); s.tell('big', 784, 0.4);
    await placed();
    const fades = Ctx.last.way(Ctx.last.played[0]!)[1]!.gain.steps;
    expect(fades.every(([, , t]) => t >= 0.4)).toBe(true);
  });
  it('a win makes the rest softer, what sounds and what comes while it does', async () => {
    const s = make(Cues);
    s.bite(); await pass(100);
    s.win(); await pass(300);
    const [bite] = left();
    expect(bite).toBeLessThan(0.5);
    const before = Ctx.last.played.length, loud = Ctx.last.played[0]!.gain;
    s.bite();
    expect(Ctx.last.played[before]!.gain).toBeLessThan(loud * 0.55);
    await pass(3000);
    s.bite();
    expect(Ctx.last.played.at(-1)!.gain).toBeGreaterThan(Ctx.last.played[1]!.gain * 0.7);
  });
  it('a win waits for the thing that won it, and what is new for the win to end', async () => {
    const from = async (say: (s: GameSound) => void) => { const s = new GameSound(() => 0.8); s.unlock(); say(s); await vi.advanceTimersByTimeAsync(60); s.dispose(); return Math.min(...Ctx.last.played.map((n) => n.t0)); };
    expect(await from((s) => s.win())).toBeLessThan(0.05);
    expect(await from((s) => s.win(0.4))).toBeCloseTo(0.4, 1);
    expect(await from((s) => s.fresh())).toBeCloseTo(1.6, 1);
    expect(await from((s) => s.cardStar(3, 0.51))).toBeCloseTo(0.51, 1);
  });
  it('two events do not sing at once: the second waits a little, and the first gives it the word', () => {
    const s = make(Cues);
    s.tell('event', 523); s.tell('event', 784);
    const [a, b] = Ctx.last.played;
    expect(b!.t0 - a!.t0).toBeCloseTo(0.18, 2);
    expect(left()).toEqual([0, 1]);
  });
  it('at most six cues at once: the oldest of what matters least goes', () => {
    const s = make(Cues);
    s.tell('gain', 440);
    for (let i = 0; i < 7; i++) { Ctx.last.currentTime += 0.02; s.tell(i === 2 ? 'touch' : 'gain', 523 + 60 * i); }
    expect(left()).toEqual([0, 1, 1, 0, 1, 1, 1, 1]);
  });
  it('what was stopped keeps no place: however many phrases were given up for the next, the next one sounds', async () => {
    const s = make(Cues), placed: number[] = [];
    for (let i = 0; i < 14; i++) {
      const before = Ctx.last.played.length;
      s.win();
      await vi.advanceTimersByTimeAsync(20);
      placed.push(Ctx.last.played.length - before);
      Ctx.last.currentTime += 0.07;
    }
    expect(Math.min(...placed)).toBeGreaterThan(5);
  });
  it('the same cue twice in a moment is one', async () => {
    const s = make(Cues);
    s.bite(3); await pass(30); s.bite(3);
    expect(Ctx.last.played).toHaveLength(2);
    s.bite(4);
    expect(Ctx.last.played).toHaveLength(4);
  });
});

describe('two players in one page', () => {
  class Half extends GameSound { tell(k: Kind, step: number) { this.play('marimba', { step, as: k }); } }
  const two = () => { const desk = new Desk(), n = Ctx.many; const [a, b] = [-0.35, 0.35].map((pan) => { const s = new Half(() => level).seatAt(desk, pan); s.unlock(); return s; }) as [Half, Half]; expect(Ctx.many).toBe(n + 1); return { a, b }; };
  const pans = () => Ctx.last.played.map((s) => Ctx.last.way(s).flatMap((g) => (g instanceof Pan ? [g.pan.value] : [])));

  it('share one context and one room, each a little to its own side', () => {
    const { a, b } = two();
    a.tell('gain', 0); b.tell('gain', 3);
    expect(pans()).toEqual([[-0.35], [0.35]]);
    for (let i = 0; i < 6; i++) { a.tell('big', i); b.tell('big', i + 6); Ctx.last.currentTime += 0.02; }
    expect(Ctx.last.most()).toBeLessThanOrEqual(ROOM + 1e-6); // (as if both were in the middle; apart, each ear has less)
  });
  it('the same cue from both at once is one, from the middle', () => {
    const { a, b } = two();
    a.count(false); Ctx.last.currentTime += 0.03; b.count(false);
    expect(Ctx.last.played).toHaveLength(1);
    const out = Ctx.last.way(Ctx.last.played[0]!)[1]!;
    expect([(out.to as Pan).pan.value, (out.also as Pan).pan.value]).toEqual([-0.35, 0.35]);
    expect(out.gain.value).toBeCloseTo(Math.SQRT1_2, 3);
  });
  it('neither takes the other’s sounds away: not on one step, not with a win', async () => {
    const { a, b } = two();
    a.tell('event', 0); b.tell('touch', 3); b.tell('event', 4);
    expect(Ctx.last.played.map((s) => s.t0)).toEqual([0, 0, 0]);
    const n = Ctx.last.played.length;
    a.win(); await pass(40);
    const mine = Ctx.last.played.slice(0, n).map((s) => Ctx.last.way(s)[1]!.gain.value);
    expect(mine[0]).toBeLessThan(0.5);
    expect(mine[2]).toBe(1);
  });
  it('one leaves: the other plays on; the last one closes the context', () => {
    const { a, b } = two(), ctx = Ctx.last;
    a.dispose();
    expect(ctx.close).not.toHaveBeenCalled();
    b.tell('gain', 1);
    expect(ctx.played).toHaveLength(1);
    b.dispose();
    expect(ctx.close).toHaveBeenCalled();
  });
});

describe('the mute and the volume', () => {
  const master = () => Ctx.last.way(Ctx.last.played[0]!).at(-1)!.gain;

  it('muted: nothing at all', async () => {
    level = 0;
    const s = make(Loud);
    s.hit(400); s.old(400); s.win(); s.crash(); s.fade();
    await pass(10);
    expect(Ctx.last.played).toHaveLength(0);
  });

  it('turned off in the middle of a cue: it stops, and does not come back when the sound does', async () => {
    const s = make(Loud);
    s.win();
    await pass(120);
    level = 0;
    await pass(200);
    expect(Ctx.last.heard()).toHaveLength(0);
    level = 0.5;
    await pass(100);
    expect(Ctx.last.heard()).toHaveLength(0);
    s.hit(400);
    expect(Ctx.last.heard()).toHaveLength(1);
    expect(Ctx.last.way(Ctx.last.heard()[0]!).at(-1)!.gain.value).toBe(0.5);
  });

  it('turned off before the later notes of a tune were made: they are never made', async () => {
    const s = make(Loud);
    s.win();
    level = 0;
    s.hit(400);
    await pass(60);
    level = 1;
    const n = Ctx.last.played.length;
    await pass(3000);
    expect(Ctx.last.played).toHaveLength(n);
  });

  it('a new volume is taken by the cue that is playing', async () => {
    const s = make(Loud);
    s.win();
    await pass(60);
    level = 0.25;
    await pass(60);
    expect(master().value).toBe(0.25);
  });

  it('a line spoken over the cues makes them softer, quickly, and lets them back slowly; none is lost', async () => {
    const s = make(Loud);
    level = 0.8;
    s.win();
    await pass(60);
    speaking.now = true;
    await pass(60);
    expect(master().value).toBeCloseTo(0.8 * UNDER_VOICE, 6);
    const n = Ctx.last.heard().length;
    s.hit(400);
    expect(Ctx.last.heard()).toHaveLength(n + 1);
    speaking.now = false;
    await pass(60);
    expect(master().value).toBeCloseTo(0.8, 6);
    const [down, up] = master().steps.filter(([kind]) => kind === 'target').map(([, , , ease]) => ease);
    expect(down! * 3).toBeCloseTo(0.06, 2);
    expect(up! * 3).toBeCloseTo(0.2, 2);
  });

  it('a cue that starts under a voice is heard, softer; a mute under a voice is silence', async () => {
    speaking.now = true;
    const s = make(Loud);
    s.hit(400);
    expect(Ctx.last.heard()).toHaveLength(1);
    expect(master().value).toBeCloseTo(UNDER_VOICE, 6);
    level = 0;
    await pass(200);
    expect(Ctx.last.heard()).toHaveLength(0);
    s.hit(500);
    speaking.now = false;
    await pass(60);
    expect(Ctx.last.played).toHaveLength(1);
  });

  it('looks for a change only while something sounds', async () => {
    const s = make(Loud);
    await pass(5000); // (the shared cues' takes are made, one at a time, and what the tests before this one left)
    s.hit(400);
    await pass(1200);
    expect(vi.getTimerCount()).toBe(1); // the sleeper's alone
    s.dispose();
  });
});

describe('a context that stands still', () => {
  it('is asked to run on every touch, whatever holds it', () => {
    Ctx.begins = 'suspended';
    const s = make(Loud);
    expect(Ctx.last.resume).toHaveBeenCalledTimes(1);
    Ctx.last.state = 'interrupted' as AudioContextState;
    s.unlock();
    expect(Ctx.last.resume).toHaveBeenCalledTimes(2);
    s.hit(400);
    expect(Ctx.last.resume).toHaveBeenCalledTimes(3);
  });

  it('does not save up cues to play them all at once later', async () => {
    Ctx.begins = 'suspended';
    const s = make(Loud);
    // the clock of a held context does not move
    for (let i = 0; i < 5; i++) { s.hit(300 + i * 50); await vi.advanceTimersByTimeAsync(700); }
    expect(Ctx.last.played).toHaveLength(5);
    expect(Ctx.last.heard()).toEqual([Ctx.last.played[4]]);
    s.unlock();
    expect(Ctx.last.heard()).toHaveLength(0);
  });

  it('is woken by a finger or a key going down, before the cue it brings; and sleeps again if none comes', async () => {
    const s = make(Loud);
    s.hit(400);
    for (const e of ['pointerdown', 'keydown']) {
      await pass(4000);
      expect(Ctx.last.state).toBe('suspended');
      Ctx.last.resume.mockClear(); Ctx.last.suspend.mockClear();
      window.dispatchEvent(new Event(e));
      expect(Ctx.last.resume).toHaveBeenCalled();
      Ctx.last.state = 'running';
      expect(Ctx.last.suspend).not.toHaveBeenCalled();
    }
    await pass(4000);
    level = 0;
    Ctx.last.resume.mockClear();
    window.dispatchEvent(new Event('pointerdown'));
    expect(Ctx.last.resume).not.toHaveBeenCalled(); // (muted, it is left alone)
    level = 1;
    s.dispose();
    window.dispatchEvent(new Event('pointerdown'));
    expect(Ctx.last.resume).not.toHaveBeenCalled();
  });

  it('sleeps only once the longest sound has ended, also when a short one came after it', async () => {
    const s = make(Loud);
    s.hit(400, 1, 2);
    s.hit(800);
    await pass(2100);
    expect(Ctx.last.state).toBe('running');
    await pass(3000);
    expect(Ctx.last.state).toBe('suspended');
  });
});

describe('the band is not here yet', () => {
  const late = async (ms: number, ask: (s: Loud) => void) => {
    vi.useRealTimers();
    vi.resetModules();
    const { GameSound: Fresh } = await import('./sound'), P = await import('@/platform/audio/player');
    class Early extends Fresh { hit(hz: number) { this.play('marimba', { hz }); } }
    let now = 1e4;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
    level = 0;
    const s = new Early(() => level) as unknown as Loud;
    s.unlock();
    level = 1;
    ask(s);
    now += ms;
    await P.fetchBand();
    await new Promise((r) => { setTimeout(r, 5); });
    clock.mockRestore();
    return Ctx.last.played.length;
  };
  it('what was just asked for sounds when it comes, all of it', async () => { expect(await late(100, (s) => { s.hit(300); s.hit(500); })).toBe(2); });
  it('after a while only the newest', async () => { expect(await late(500, (s) => { s.hit(300); s.hit(500); })).toBe(1); });
  it('old news is not told', async () => { expect(await late(900, (s) => { s.hit(300); s.hit(500); })).toBe(0); });
});

describe('the notes of a game not yet written for the band', () => {
  it.each(['sine', 'triangle', 'square', 'sawtooth'] as const)('a bare %s is played by an instrument, about as loud as it asked', (type) => {
    class Old extends GameSound { note(f: number, d: number, to: number | undefined, gain: number) { this.tone(f, d, { type, to, gain }); } }
    for (const f of [70, 150, 260, 440, 700, 1200, 2600]) for (const d of [0.03, 0.09, 0.3]) for (const slide of [undefined, 0.4, 0.8, 1.2, 2]) {
      reseed(f + type.length); // (the same takes in every run of the test)
      const s = make(Old);
      s.note(f, d, slide && f * slide, 0.05);
      const [soft] = Ctx.last.played;
      s.dispose();
      const t = make(Old);
      t.note(f, d, slide && f * slide, 0.2);
      expect(Ctx.last.played, `${f} ${d} ${slide}`).toHaveLength(1);
      expect(Ctx.last.played[0]!.gain / soft!.gain, `${f} ${d} ${slide}`).toBeGreaterThan(2.3);
      t.dispose();
    }
  });
  it('knows every sound it names', () => { expect(Object.keys(SOUNDS).length).toBeGreaterThan(20); });
});

/** The pitch of a take: how often its wave goes up through nothing in its first tenth of a second after the stroke. */
const pitch = (s: Source): number => { const { data, rate } = s.buffer!; let n = 0, first = 0, last = 0; for (let i = Math.round(rate * 0.03); i < rate * 0.13; i++) if (data[i]! <= 0 && data[i + 1]! > 0) { if (!n++) first = i; last = i; } return ((n - 1) * rate * s.playbackRate.value) / (last - first); };

describe('a power that runs out (`fade`)', () => {
  const notes = async (say: (s: Loud) => void) => { const s = make(Loud); say(s); await pass(2500); const n = Ctx.last.played; s.dispose(); return n; };

  it('is two soft notes down, once, however many end together', async () => {
    const [a, b, ...rest] = await notes((s) => { s.fade(); s.fade(); s.fade(); });
    expect(rest).toEqual([]);
    expect(b!.t0).toBeGreaterThan(a!.t0 + 0.05);
    expect(pitch(b!)).toBeLessThan(pitch(a!) * 0.95);
  });

  it.each(['crash', 'win', 'lose', 'shield', 'power'] as const)('says nothing beside a %s, whichever comes first', async (big) => {
    const alone = (await notes((s) => s[big]())).length;
    expect(await notes((s) => { s.fade(); s[big](); })).toHaveLength(alone);
    expect(await notes((s) => { s[big](); s.fade(); })).toHaveLength(alone);
  });

  it('sounds again on a later step', async () => {
    const s = make(Loud);
    s.power(); await pass(500);
    const before = Ctx.last.played.length;
    s.fade(); await pass(30);
    expect(Ctx.last.played.length).toBe(before + 2);
  });

  it('is told by the powers left after each step, in the games that count them down; not by a new run (D-243)', async () => {
    const s = make(Loud);
    const heard = async (left: Record<string, number>) => { const n = Ctx.last?.played.length ?? 0; s.powers(left); await pass(300); return (Ctx.last?.played.length ?? 0) - n; };
    const run = { wide: 2, slow: 9 };
    expect(await heard(run)).toBe(0);
    run.wide = 0;
    expect(await heard(run)).toBe(2);
    expect(await heard(run)).toBe(0);
    expect(await heard({ wide: 0, slow: 0 })).toBe(0);
  });

  it('comes from the end of a power, not from one renewed in time', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    s.power.magnet = s.timeMs + 40;
    const ends = () => tick(s).filter((e) => e.type === 'powerEnd').length;
    expect(ends()).toBe(0);
    s.power.magnet = s.timeMs + 200; // gathered again
    let n = 0, at = 0;
    for (let i = 0; i < 60 && !n; i++) { at = s.timeMs; n += ends(); }
    expect(n).toBe(1);
    expect(at).toBeGreaterThan(150);
  });
});
