import logic from '../logic';
import type { ModAction, ModState } from '../logic/types';
import type { ModConfig } from '../schema';

const cfg = (o: Partial<ModConfig>): ModConfig => ({
  theme: 'orchard', sequence: ['circle-red', 'circle-white', 'circle-red', 'circle-white', 'circle-red', 'circle-white'],
  hidden: [5], decoys: [], tray: ['circle-white', 'circle-red'], rule: 'repeat', unitHint: 'none', checking: 'live', ...o,
});
const types = (s: { events: Array<{ type: string }> }) => s.events.map((e) => e.type);
const run = (c: ModConfig, actions: ModAction[], from?: ModState) => {
  let s = from ?? logic.init(c);
  for (const a of actions) s = logic.reduce(s, a, c).state;
  return s;
};

describe('bead-pattern reducer: live checking (ages 3–6)', () => {
  const c = cfg({});
  it('a right bead lands, and the last one ties the cord', () => {
    const step = logic.reduce(logic.init(c), { type: 'place', tile: 0, at: 5 }, c);
    expect(types(step)).toEqual(['mod/place', 'mod/wave', 'mod/tied']);
    expect(step.events[0]).toMatchObject({ ok: true, tile: 0, at: 5 });
    expect(step.state.status).toBe('won');
    expect(step.counts).toEqual({ moves: 1 });
    expect(logic.evaluate(step.state, c)).toEqual({ solved: true, progress: 1 });
  });
  it('a wrong bead lands, wobbles and floats back; the pattern pulses; nothing says „greșit”', () => {
    const s0 = logic.init(c);
    const step = logic.reduce(s0, { type: 'place', tile: 1, at: 5 }, c);
    expect(types(step)).toEqual(['mod/place', 'mod/slide-back', 'mod/rhythm', 'feedback/notice']);
    expect(step.events[0]).toMatchObject({ ok: false });
    expect(step.events[1]).toMatchObject({ wrong: true, tile: 1 });
    expect(step.events.at(-1)).toMatchObject({ voice: 'mod.not-yet' });
    expect(step.events.some((e) => e.type === 'feedback/retry')).toBe(false);
    expect(step.state.placed).toEqual(s0.placed);
    expect(step.counts).toEqual({ moves: 1 });
  });
  it('a right bead that is not the last is progress (resets the struggle count)', () => {
    const c2 = cfg({ sequence: [...c.sequence, 'circle-red', 'circle-white'], hidden: [6, 7], tray: ['circle-red', 'circle-white', 'circle-yellow'] });
    const step = logic.reduce(logic.init(c2), { type: 'place', tile: 0, at: 6 }, c2);
    expect(types(step)).toEqual(['mod/place', 'feedback/partial']);
    expect(step.events[1]).toMatchObject({ found: 1, of: 2 });
  });
  it('picture stories have no rhythm pulse', () => {
    const c3 = cfg({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [0, 1, 2], tray: ['pic-chick', 'pic-hen', 'pic-egg'], rule: 'given' });
    expect(types(logic.reduce(logic.init(c3), { type: 'place', tile: 0, at: 0 }, c3))).toEqual(['mod/place', 'mod/slide-back', 'feedback/notice']);
  });
  it('a picture story that shows its first picture: the given picture stays, the rest is placed', () => {
    const c5 = cfg({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [1, 2], tray: ['pic-hen', 'pic-chick'], rule: 'given' });
    const s0 = logic.init(c5);
    expect(logic.reduce(s0, { type: 'place', tile: 0, at: 0 }, c5).events).toEqual([]);   // the egg is given
    expect(logic.reduce(s0, { type: 'clear', at: 0 }, c5).events).toEqual([]);
    const won = run(c5, [{ type: 'place', tile: 1, at: 1 }, { type: 'place', tile: 0, at: 2 }]);
    expect(won.status).toBe('won');
    expect(logic.evaluate(s0, c5)).toEqual({ solved: false, progress: 0 });
  });
  it('picture stories say „not yet” about the picture, never about a bead (live and on request)', () => {
    const c3 = cfg({ sequence: ['pic-egg', 'pic-chick', 'pic-hen'], hidden: [0, 1, 2], tray: ['pic-chick', 'pic-hen', 'pic-egg'], rule: 'given' });
    expect(logic.reduce(logic.init(c3), { type: 'place', tile: 0, at: 0 }, c3).events.at(-1)).toMatchObject({ voice: 'mod.not-yet.picture' });
    const c4 = { ...c3, checking: 'on-request' as const };
    const full = run(c4, [{ type: 'place', tile: 0, at: 0 }, { type: 'place', tile: 1, at: 1 }, { type: 'place', tile: 2, at: 2 }]);
    expect(logic.reduce(full, { type: 'tie' }, c4).events.at(-1)).toMatchObject({ type: 'feedback/retry', voice: 'mod.not-yet.picture' });
    expect(logic.audio?.(c3).voice).toContain('mod.not-yet.picture');
    expect(logic.audio?.(c3).voice).not.toContain('mod.not-yet');
    expect(logic.audio?.(c).voice).toContain('mod.not-yet');
  });
  it('nothing happens once the cord is tied, for a given place, or for a tile already on the cord', () => {
    const won = run(c, [{ type: 'place', tile: 0, at: 5 }]);
    expect(logic.reduce(won, { type: 'clear', at: 5 }, c).events).toEqual([]);
    expect(logic.reduce(logic.init(c), { type: 'place', tile: 0, at: 2 }, c).events).toEqual([]);
    expect(logic.reduce(logic.init(c), { type: 'clear', at: 2 }, c).events).toEqual([]);
    expect(logic.reduce(logic.init(c), { type: 'tie' }, c).events).toEqual([]);
  });
});

describe('bead-pattern reducer: on-request checking (ages 7–10)', () => {
  // xY cB cB xY [cB] cB [xY] cB [cB]
  const c = cfg({
    sequence: ['star-yellow', 'circle-blue', 'circle-blue', 'star-yellow', 'circle-blue', 'circle-blue', 'star-yellow', 'circle-blue', 'circle-blue'],
    hidden: [4, 6, 8], tray: ['circle-blue', 'star-yellow', 'circle-blue', 'star-blue'], checking: 'on-request', unitHint: 'after',
  });
  it('placing says nothing about right or wrong', () => {
    const a = logic.reduce(logic.init(c), { type: 'place', tile: 3, at: 4 }, c);
    expect(types(a)).toEqual(['mod/place']);
    expect(a.events[0]).toMatchObject({ ok: null });
    expect(a.state.placed[4]).toBe(3);
  });
  it('„Leagă!” with empty places: the places pulse and a notice, no run', () => {
    const step = logic.reduce(run(c, [{ type: 'place', tile: 0, at: 4 }]), { type: 'tie' }, c);
    expect(types(step)).toEqual(['mod/empty', 'feedback/notice']);
    expect(step.events[0]).toMatchObject({ slots: [6, 8] });
    expect(step.counts).toBeUndefined();
  });
  it('a failed check runs to the first wrong place, marks it, draws the unit once and keeps everything', () => {
    const full = run(c, [{ type: 'place', tile: 3, at: 4 }, { type: 'place', tile: 1, at: 6 }, { type: 'place', tile: 0, at: 8 }]);
    const step = logic.reduce(full, { type: 'tie' }, c);
    expect(types(step)).toEqual(['mod/wave', 'mod/miss', 'mod/unit', 'feedback/retry']);
    expect(step.events[0]).toMatchObject({ to: 4, ok: false });
    expect(step.events[2]).toMatchObject({ from: 0, length: 3, say: false });
    expect(step.state).toMatchObject({ mark: 4, unit: true, placed: full.placed });
    expect(step.counts).toEqual({ runs: 1 });
    expect(types(logic.reduce(step.state, { type: 'tie' }, c))).toEqual(['mod/wave', 'mod/miss', 'feedback/retry']);
    // the next change clears the mark
    expect(logic.reduce(step.state, { type: 'clear', at: 4 }, c).state.mark).toBeNull();
  });
  it('a right cord ties; with unitHint „after” the unit is shown and named first', () => {
    const full = run(c, [{ type: 'place', tile: 0, at: 4 }, { type: 'place', tile: 1, at: 6 }, { type: 'place', tile: 2, at: 8 }]);
    const step = logic.reduce(full, { type: 'tie' }, c);
    expect(types(step)).toEqual(['mod/wave', 'mod/unit', 'mod/tied']);
    expect(step.events[1]).toMatchObject({ say: true, length: 3 });
    expect(step.state.status).toBe('won');
  });
  it('a placed bead goes back to the tray; a bead put on a full place sends the old one back', () => {
    const one = run(c, [{ type: 'place', tile: 3, at: 4 }]);
    expect(types(logic.reduce(one, { type: 'clear', at: 4 }, c))).toEqual(['mod/slide-back']);
    const swap = logic.reduce(one, { type: 'place', tile: 0, at: 4 }, c);
    expect(types(swap)).toEqual(['mod/slide-back', 'mod/place']);
    expect(swap.state.placed[4]).toBe(0);
    expect(logic.reduce(one, { type: 'place', tile: 3, at: 6 }, c).events).toEqual([]);
  });
});

describe('bead-pattern reducer: the wrong bead (decoys)', () => {
  // hR dB xY hR dB {xY shows dB} hR dB xY
  const c = cfg({
    sequence: ['heart-red', 'drop-blue', 'star-yellow', 'heart-red', 'drop-blue', 'star-yellow', 'heart-red', 'drop-blue', 'star-yellow'],
    hidden: [], decoys: [{ at: 5, shows: 'drop-blue' }], tray: ['star-yellow', 'heart-red'], checking: 'on-request',
  });
  it('tapping the decoy drops it; then the right bead fills its place', () => {
    const pop = logic.reduce(logic.init(c), { type: 'clear', at: 5 }, c);
    expect(types(pop)).toEqual(['mod/pop', 'feedback/notice', 'feedback/partial']);
    expect(pop.events[1]).toMatchObject({ voice: 'mod.wrong-found' });
    expect(pop.state.decoys).toEqual([]);
    const done = run(c, [{ type: 'place', tile: 0, at: 5 }, { type: 'tie' }], pop.state);
    expect(done.status).toBe('won');
  });
  it('a bead put straight onto the decoy drops it first', () => {
    expect(types(logic.reduce(logic.init(c), { type: 'place', tile: 0, at: 5 }, c))).toEqual(['mod/pop', 'mod/place']);
  });
  it('a given bead stays where it is (a move without success)', () => {
    const s = logic.reduce(logic.init(c), { type: 'clear', at: 0 }, c);
    expect(types(s)).toEqual(['mod/stays', 'feedback/notice']);
    expect(s.counts).toEqual({ moves: 1 });
  });
  it('the check stops at an unfound decoy', () => {
    expect(logic.reduce(logic.init(c), { type: 'tie' }, c).state.mark).toBe(5);
  });
});

describe('bead-pattern reducer: the unit', () => {
  it('„before” draws it from the start; „given” levels have none', () => {
    const before = cfg({ sequence: ['circle-green', 'square-violet', 'square-violet', 'circle-green', 'square-violet', 'square-violet'], hidden: [3, 4, 5],
      tray: ['circle-green', 'square-violet', 'square-violet'], unitHint: 'before', checking: 'on-request' });
    expect(logic.init(before).unit).toBe(true);
    const given = cfg({ rule: 'given', checking: 'on-request' });
    const full = run(given, [{ type: 'place', tile: 1, at: 5 }]);
    expect(types(logic.reduce(full, { type: 'tie' }, given))).toEqual(['mod/wave', 'mod/miss', 'feedback/retry']);
  });
});
