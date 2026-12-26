import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '../registry';
import { configFromLevel } from '../highway/engine/config';
import { createGame, tick } from '../highway/engine/game';
import { LEVELS } from '../highway/engine/levels';
import { speaking } from '@/platform/audio/speaking';
import { GameSound, ROOM, UNDER_VOICE } from './sound';

/** The games' blips, on a context that writes down what it is given; nothing here can be heard, so it is added up. */

type Step = [kind: 'set' | 'exp' | 'target', value: number, at: number];
class Param {
  steps: Step[] = [];
  value = 1;
  setValueAtTime(v: number, t: number) { this.steps.push(['set', v, t]); this.value = v; }
  exponentialRampToValueAtTime(v: number, t: number) { this.steps.push(['exp', v, t]); }
  eases: number[] = [];
  setTargetAtTime(v: number, t: number, tc: number) { this.steps.push(['target', v, t]); this.eases.push(tc); this.value = v; }
  /** The value at `t` of a line of ramps. */
  at(t: number): number {
    let [, v0, t0] = this.steps[0]!;
    for (const [kind, v, end] of this.steps.slice(1)) {
      if (t >= end) { v0 = v; t0 = end; continue; }
      return kind === 'exp' && t > t0 ? v0 * Math.pow(v / v0, (t - t0) / (end - t0)) : v0;
    }
    return v0;
  }
}
class Gain { gain = new Param(); to: unknown = null; connect(n: unknown) { this.to = n; return n; } disconnect() { this.to = null; } }
class Osc { frequency = new Param(); type = 'sine'; out: Gain | null = null; t0 = 0; t1 = 0; connect(n: Gain) { this.out = n; return n; } start(t: number) { this.t0 = t; } stop(t: number) { this.t1 = t; } }
class Ctx {
  static last: Ctx;
  static begins: AudioContextState = 'running';
  state: AudioContextState = Ctx.begins;
  currentTime = 0;
  destination = {};
  oscs: Osc[] = [];
  constructor() { Ctx.last = this; }
  createGain() { return new Gain(); }
  createOscillator() { const o = new Osc(); this.oscs.push(o); return o; }
  resume = vi.fn(async () => {});
  suspend = vi.fn(async () => { this.state = 'suspended'; });
  close = vi.fn(async () => {});
  /** Notes that still reach the speaker, and the most their waves can add up to at any moment. */
  heard() { return this.oscs.filter((o) => (o.out!.to as Gain | null)?.to === this.destination); }
  most(): number {
    let most = 0;
    for (const { t0 } of this.heard()) for (const t of [t0 + 0.004, t0 + 0.012, t0 + 0.03]) {
      most = Math.max(most, this.heard().reduce((sum, o) => (t >= o.t0 && t < o.t1 ? sum + o.out!.gain.at(t) * (o.out!.to as Gain).gain.value : sum), 0));
    }
    return most;
  }
}

class Loud extends GameSound {
  hit(freq: number, gain = 0.2, delay = 0) { this.tone(freq, 0.2, { type: 'triangle', gain, delay }); }
}
const pass = async (ms: number) => { Ctx.last.currentTime += ms / 1000; await vi.advanceTimersByTimeAsync(ms); };

let level = 1;
const make = <S extends GameSound>(C: new (level: () => number) => S): S => { const s = new C(() => level); s.unlock(); return s; };

beforeEach(() => { level = 1; speaking.now = false; Ctx.begins = 'running'; vi.useFakeTimers(); vi.stubGlobal('AudioContext', Ctx); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('many sounds together', () => {
  it('never add up to more than there is room for, so nothing is cut flat', () => {
    const s = make(Loud);
    for (let i = 0; i < 30; i++) s.hit(300 + i * 40, 0.2, i * 0.005);
    expect(Ctx.last.most()).toBeGreaterThan(0.5);
    expect(Ctx.last.most()).toBeLessThanOrEqual(ROOM + 1e-6);
  });

  it('every cue of a game on one step stays under the ceiling, in all the games', async () => {
    const games = import.meta.glob<Record<string, unknown>>('../*/ui/sound.ts');
    expect(Object.keys(games)).toHaveLength(GAMES.length);
    for (const [file, load] of Object.entries(games)) {
      const C = Object.values(await load()).find((v) => typeof v === 'function' && v.prototype instanceof GameSound) as new (l: () => number) => GameSound;
      const s = make(C);
      for (const p of [C.prototype, GameSound.prototype]) for (const name of Object.getOwnPropertyNames(p)) {
        if (/^(constructor|unlock|dispose|tone|wake|silence|follow|big|watchLevel|newMaster|heard|tap|play)$/.test(name)) continue; // (`play` is Snap's own helper: each of its cues goes through it)
        (s as unknown as Record<string, (...a: unknown[]) => void>)[name]!(3, 5);
      }
      expect(Ctx.last.most(), file).toBeLessThanOrEqual(ROOM + 1e-6);
      s.dispose();
    }
  }, 30_000);

  it('the same note twice on one step is one note, not one twice as loud', () => {
    const s = make(Loud);
    for (let i = 0; i < 8; i++) s.hit(210);
    expect(Ctx.last.heard()).toHaveLength(1);
    Ctx.last.currentTime = 0.1;
    s.hit(210);
    expect(Ctx.last.heard()).toHaveLength(2);
  });

  it('a lone cue is as loud as it asks, also after a long row of them', () => {
    const s = make(Loud);
    for (let i = 0; i < 40; i++) { s.hit(400); Ctx.last.currentTime += 0.1; }
    expect(Ctx.last.oscs.every((o) => Math.abs(o.out!.gain.at(o.t0 + 0.012) - 0.2) < 1e-6)).toBe(true);
  });
});

describe('the mute and the volume', () => {
  it('muted: nothing at all', async () => {
    level = 0;
    const s = make(Loud);
    s.hit(400); s.win(); s.crash(); s.fade();
    await pass(10);
    expect(Ctx.last.oscs).toHaveLength(0);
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
    expect(Ctx.last.most()).toBeCloseTo(0.1, 5);
  });

  it('a new volume is taken by the cue that is playing', async () => {
    const s = make(Loud);
    s.win();
    await pass(60);
    level = 0.25;
    await pass(60);
    expect((Ctx.last.oscs[3]!.out!.to as Gain).gain.value).toBe(0.25);
  });

  it('a line spoken over the cues makes them softer, quickly, and lets them back slowly; none is lost', async () => {
    const s = make(Loud);
    const master = () => (Ctx.last.oscs[0]!.out!.to as Gain).gain;
    level = 0.8;
    s.win();
    await pass(60);
    speaking.now = true;
    await pass(60);
    expect(master().value).toBeCloseTo(0.8 * UNDER_VOICE, 6);
    s.hit(400);
    expect(Ctx.last.heard()).toHaveLength(5);
    speaking.now = false;
    await pass(60);
    expect(master().value).toBeCloseTo(0.8, 6);
    const [down, up] = master().eases;
    expect(down! * 3).toBeCloseTo(0.06, 2);
    expect(up! * 3).toBeCloseTo(0.2, 2);
  });

  it('a cue that starts under a voice is heard, softer; a mute under a voice is silence', async () => {
    speaking.now = true;
    const s = make(Loud);
    s.hit(400);
    expect(Ctx.last.most()).toBeCloseTo(0.2 * UNDER_VOICE, 5);
    level = 0;
    await pass(200);
    expect(Ctx.last.heard()).toHaveLength(0);
    s.hit(500);
    speaking.now = false;
    await pass(60);
    expect(Ctx.last.oscs).toHaveLength(1);
  });

  it('looks for a change only while something sounds', async () => {
    const s = make(Loud);
    s.hit(400);
    await pass(400);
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
    expect(Ctx.last.heard().map((o) => o.frequency.value)).toEqual([500]);
    s.unlock();
    expect(Ctx.last.heard()).toHaveLength(0);
  });
});

describe('a power that runs out (`fade`)', () => {
  const notes = async (say: (s: Loud) => void) => { const s = make(Loud); say(s); await pass(0); const n = Ctx.last.oscs.map((o) => o.frequency.value); s.dispose(); return n; };

  it('is two soft notes down, once, however many end together', async () => {
    const [a, b, ...rest] = await notes((s) => { s.fade(); s.fade(); s.fade(); });
    expect(rest).toEqual([]);
    expect(b).toBeLessThan(a!);
  });

  it.each(['crash', 'win', 'lose', 'shield', 'power'] as const)('says nothing beside a %s, whichever comes first', async (big) => {
    const alone = await notes((s) => s[big]());
    expect(await notes((s) => { s.fade(); s[big](); })).toEqual(alone);
    expect(await notes((s) => { s[big](); s.fade(); })).toEqual(alone);
  });

  it('sounds again on a later step', async () => {
    const s = make(Loud);
    s.power(); await pass(500);
    const before = Ctx.last.oscs.length;
    s.fade(); await pass(0);
    expect(Ctx.last.oscs.length).toBe(before + 2);
  });

  it('is told by the powers left after each step, in the games that count them down; not by a new run (D-243)', async () => {
    const s = make(Loud);
    const heard = async (left: Record<string, number>) => { const n = Ctx.last?.oscs.length ?? 0; s.powers(left); await pass(300); return (Ctx.last?.oscs.length ?? 0) - n; };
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
