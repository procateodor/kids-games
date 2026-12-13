import logic from '../logic';
import type { PathConfig } from '../schema';
import type { FillState, JumpState, PathAction, PathState } from '../logic/types';

const fill = (task: Partial<Extract<PathConfig['task'], { mode: 'fill' }>> = {}): PathConfig => ({
  theme: 'meadow-morning',
  task: { mode: 'fill', stones: [1, 2, 3, 4, 5], hidden: [2, 4], decoys: [], tray: [3, 5, 7], show: 'dots', arcs: 'none', checking: 'live', ...task },
});
const jump = (task: Partial<Extract<PathConfig['task'], { mode: 'jump' }>> = {}): PathConfig => ({
  theme: 'sunset', task: { mode: 'jump', from: 0, to: 12, target: 12, jumps: [2, 3, 4, 5], distinctSolutions: 2, ...task },
});
const types = (r: { events: Array<{ type: string }> }) => r.events.map((e) => e.type);
const run = (cfg: PathConfig, actions: PathAction[]) => actions.reduce((s, a) => logic.reduce(s, a, cfg).state, logic.init(cfg));

describe('fill mode, live checking (ages 3–6)', () => {
  const cfg = fill();
  it('a right stone stays, counts as progress, and its number is shown', () => {
    const r = logic.reduce(logic.init(cfg), { type: 'place', tile: 0, at: 2 }, cfg);
    expect(types(r)).toEqual(['sir/place', 'feedback/partial']);
    expect((r.state as FillState).placed).toEqual([null, null, 0, null, null]);
    expect(r.counts).toEqual({ moves: 1 });
    expect(logic.evaluate(r.state, cfg)).toEqual({ solved: false, progress: 0.5 });
  });
  it('a wrong stone wobbles and floats back: nothing changes, the retry has the gentle voice', () => {
    const s0 = logic.init(cfg);
    const r = logic.reduce(s0, { type: 'place', tile: 2, at: 2 }, cfg);
    expect(types(r)).toEqual(['sir/place', 'sir/wobble', 'feedback/retry', 'sir/tile-back']);
    expect(r.state).toBe(s0);
    expect(r.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ voice: 'sir.not-yet' });
    expect((r.events[0]!.show as FillState).placed[2]).toBe(2);          // shown on the stone first
    expect(r.events[3]!.show).toBe(s0);                                    // then back in the tray
  });
  it('the last right stone completes the row: Țup hops every stone and crosses', () => {
    const s = run(cfg, [{ type: 'place', tile: 0, at: 2 }]);
    const r = logic.reduce(s, { type: 'place', tile: 1, at: 4 }, cfg);
    expect(types(r)).toEqual(['sir/place', 'sir/start', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/cross']);
    expect(r.events.filter((e) => e.type === 'sir/hop').map((e) => (e as { value: number }).value)).toEqual([1, 2, 3, 4, 5]);
    expect(r.state.status).toBe('won');
    expect(logic.evaluate(r.state, cfg).solved).toBe(true);
  });
  it('the arcs of the step come before the hops when the level shows them', () => {
    const c = fill({ stones: [2, 4, 6], hidden: [2], tray: [6], arcs: 'after-fill' });
    expect(types(logic.reduce(logic.init(c), { type: 'place', tile: 0, at: 2 }, c)).slice(0, 3)).toEqual(['sir/place', 'sir/arcs', 'sir/start']);
  });
  it('given stones, unknown tiles and „Sari!” do nothing in live mode', () => {
    const s0 = logic.init(cfg);
    expect(logic.reduce(s0, { type: 'place', tile: 0, at: 0 }, cfg).events).toEqual([]);
    expect(logic.reduce(s0, { type: 'place', tile: 9, at: 2 }, cfg).events).toEqual([]);
    expect(logic.reduce(s0, { type: 'check' }, cfg).events).toEqual([]);
    expect(logic.reduce(s0, { type: 'jump', size: 2 }, cfg).events).toEqual([]);
  });
  it('a placed stone can be taken off again', () => {
    const s = run(cfg, [{ type: 'place', tile: 0, at: 2 }]);
    const r = logic.reduce(s, { type: 'clear', at: 2 }, cfg);
    expect(types(r)).toEqual(['sir/clear']);
    expect((r.state as FillState).placed[2]).toBeNull();
    expect(logic.reduce(r.state, { type: 'clear', at: 2 }, cfg).events).toEqual([]);
  });
});

describe('fill mode, checking on request (ages 7–10)', () => {
  const cfg = fill({ stones: [2, 4, 6, 8, 10, 12], hidden: [3, 5], tray: [8, 12, 9, 13], show: 'numerals', checking: 'on-request', arcs: 'after-fill' });
  it('placing never judges; „Sari!” with an empty stone asks for it and is not a run', () => {
    const s = run(cfg, [{ type: 'place', tile: 2, at: 3 }]);
    expect((s as FillState).placed[3]).toBe(2);
    const r = logic.reduce(s, { type: 'check' }, cfg);
    expect(types(r)).toEqual(['sir/empty', 'feedback/notice']);
    expect(r.events[0]).toMatchObject({ at: [5] });
    expect(r.counts).toBeUndefined();
  });
  it('the run plays to the first wrong stone, marks it, and keeps everything placed', () => {
    const s = run(cfg, [{ type: 'place', tile: 2, at: 3 }, { type: 'place', tile: 1, at: 5 }]);
    const r = logic.reduce(s, { type: 'check' }, cfg);
    expect(types(r)).toEqual(['sir/start', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/wobble', 'feedback/retry', 'sir/return']);
    const after = r.state as FillState;
    expect(after.mark).toBe(3);
    expect(after.placed).toEqual([null, null, null, 2, null, 1]);
    expect(r.counts).toEqual({ runs: 1 });
    // any change clears the mark; replacing the stone with the right one, then „Sari!”, wins
    const fixed = logic.reduce(after, { type: 'place', tile: 0, at: 3 }, cfg).state as FillState;
    expect(fixed.mark).toBeNull();
    expect(fixed.placed).toEqual([null, null, null, 0, null, 1]);       // the 9 went back to the tray
    const win = logic.reduce(fixed, { type: 'check' }, cfg);
    expect(types(win)).toEqual(['sir/arcs', 'sir/start', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/cross']);
    expect(win.state.status).toBe('won');
  });
  it('a tile moves from one stone to another', () => {
    const s = run(cfg, [{ type: 'place', tile: 0, at: 5 }, { type: 'place', tile: 0, at: 3 }]);
    expect((s as FillState).placed).toEqual([null, null, null, 0, null, null]);
  });
  it('nothing happens once the level is won', () => {
    const s = run(cfg, logic.solve(cfg).script);
    expect(s.status).toBe('won');
    for (const a of [{ type: 'place', tile: 2, at: 3 }, { type: 'clear', at: 3 }, { type: 'check' }] as PathAction[])
      expect(logic.reduce(s, a, cfg)).toEqual({ state: s, events: [] });
  });
});

describe('fill mode with a decoy', () => {
  const cfg = fill({ stones: [3, 6, 9, 12, 15, 18], hidden: [], decoys: [{ at: 3, shows: 13 }], tray: [12, 16], show: 'numerals', checking: 'on-request' });
  it('„Sari!” finds the decoy: the wrong-stone voice and the mark', () => {
    const r = logic.reduce(logic.init(cfg), { type: 'check' }, cfg);
    expect(r.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ voice: 'sir.wrong-stone' });
    expect((r.state as FillState).mark).toBe(3);
  });
  it('the decoy is cleared (it sinks, no show) and then refilled', () => {
    const r = logic.reduce(logic.init(cfg), { type: 'clear', at: 3 }, cfg);
    expect(r.events).toEqual([{ type: 'sir/clear', at: 3, tile: null }]);
    expect((r.state as FillState).decoys).toEqual([]);
    const s = run(cfg, [{ type: 'clear', at: 3 }, { type: 'place', tile: 0, at: 3 }, { type: 'check' }]);
    expect(s.status).toBe('won');
  });
  it('a tile placed straight onto the decoy replaces it', () => {
    const s = run(cfg, [{ type: 'place', tile: 1, at: 3 }]) as FillState;
    expect(s.decoys).toEqual([]);
    expect(s.placed[3]).toBe(1);
    expect(logic.describe(s, cfg, 'ro')).toContain('9, 16, 15');
  });
});

describe('jump mode', () => {
  const cfg = jump();
  it('a jump that lands on the carrot is found once; the second distinct one wins', () => {
    const r = logic.reduce(logic.init(cfg), { type: 'jump', size: 3 }, cfg);
    expect(types(r)).toEqual(['sir/start', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/hop', 'sir/solution-found', 'feedback/partial', 'sir/return']);
    expect(r.events.filter((e) => e.type === 'sir/hop').map((e) => (e as { value: number }).value)).toEqual([3, 6, 9, 12]);
    expect((r.state as JumpState).found).toEqual([3]);
    expect(r.counts).toEqual({ runs: 1 });
    const again = logic.reduce(r.state, { type: 'jump', size: 3 }, cfg);
    expect(types(again).slice(-2)).toEqual(['feedback/notice', 'sir/return']);
    expect((again.state as JumpState).found).toEqual([3]);
    const win = logic.reduce(again.state, { type: 'jump', size: 4 }, cfg);
    expect(types(win).slice(-2)).toEqual(['sir/solution-found', 'sir/cross']);
    expect(win.state.status).toBe('won');
  });
  it('an overshoot stops on the last stone, asks for another jump, and keeps what was found', () => {
    const s = run(cfg, [{ type: 'jump', size: 2 }]);
    const r = logic.reduce(s, { type: 'jump', size: 5 }, cfg);
    expect(types(r)).toEqual(['sir/start', 'sir/hop', 'sir/hop', 'sir/overshoot', 'feedback/retry', 'sir/return']);
    expect(r.events.find((e) => e.type === 'sir/overshoot')).toMatchObject({ at: 10, next: 15 });
    expect((r.state as JumpState).found).toEqual([2]);
    expect((r.state as JumpState).last).toEqual({ size: 5, landed: [5, 10], outcome: 'overshoot' });
    expect(r.state.status).toBe('playing');
  });
  it('with one solution the first exact jump crosses at once; unknown sizes are ignored', () => {
    const c = jump({ to: 10, target: 10, jumps: [2, 3], distinctSolutions: 1 });
    expect(logic.reduce(logic.init(c), { type: 'jump', size: 7 }, c).events).toEqual([]);
    const r = logic.reduce(logic.init(c), { type: 'jump', size: 2 }, c);
    expect(types(r).at(-1)).toBe('sir/cross');
    expect(r.state.status).toBe('won');
    expect(logic.reduce(logic.init(c), { type: 'place', tile: 0, at: 0 }, c).events).toEqual([]);
  });
});

describe('describe', () => {
  it('names the row, the marked stone, and the jumps, in both languages with ș and ț', () => {
    const c = fill({ checking: 'on-request', show: 'numerals' });
    const s: PathState = { mode: 'fill', placed: [null, null, 2, null, null], decoys: [], mark: 2, status: 'playing' };
    expect(logic.describe(s, c, 'ro')).toBe('Pietrele de la mal până la morcov: 1, 2, 7, 4, gol. Piatra 3 nu se potrivește.');
    expect(logic.describe(s, c, 'en')).toBe('The stones from the bank to the carrot: 1, 2, 7, 4, empty. Stone 3 does not fit.');
    const j = jump();
    const js = run(j, [{ type: 'jump', size: 5 }]);
    expect(logic.describe(js, j, 'ro')).toBe('Țup este la 0, morcovul este la 12. Alege o săritură. Din 5 în 5, Țup a sărit pe 5, 10. Următoarea săritură trece de morcov. Sărituri găsite: 0 din 2.');
    expect(logic.describe(js, j, 'en')).toContain('Jumping by 5, Țup landed on 5, 10.');
    for (const text of [logic.describe(s, c, 'ro'), logic.describe(js, j, 'ro')]) expect(text).not.toMatch(/[şţŞŢ]/);
  });
});
