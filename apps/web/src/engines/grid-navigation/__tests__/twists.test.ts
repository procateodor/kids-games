import logic from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { init, reduce, stepHog } from '../logic/reducer';
import { countTraps, solve } from '../logic/solver';
import type { NavConfig } from '../schema';
import type { Command, NavEvent, NavState } from '../logic/types';

/* D-120: puddles, the key and its gates, hedgehogs. */
const c = (dir: Command['dir'], times = 1): Command => ({ dir, times }) as Command;
const ALL = [c('up'), c('down'), c('left'), c('right')];
type Hogs = [number, number][][];
const direct = (map: string[], hogs?: Hogs, collectAll = false): NavConfig =>
  ({ theme: 'meadow-noon', map, control: { mode: 'direct', palette: ALL, slots: null, speakDirections: true }, rules: { collectAllBeforeGoal: collectAll },
    ...(hogs ? { hedgehogs: hogs.map((route) => ({ route })) } : {}) }) as NavConfig;
const program = (map: string[], slots: number, hogs?: Hogs, palette = ALL): NavConfig =>
  ({ ...direct(map, hogs), control: { mode: 'program', palette, slots, speakDirections: false } }) as NavConfig;
const types = (events: { type: string }[]) => events.map((e) => e.type);
const move = (cfg: NavConfig, s: NavState, dir: Command['dir']) => reduce(s, { type: 'move', command: c(dir) }, cfg);
const moves = (cfg: NavConfig, dirs: Command['dir'][]) => dirs.reduce((s, d) => move(cfg, s, d).state, init(cfg));
const runPlan = (cfg: NavConfig, cmds: Command[]) => {
  let s = init(cfg);
  for (const command of cmds) s = reduce(s, { type: 'append', command }, cfg).state;
  return reduce(s, { type: 'run' }, cfg);
};
const find = <T extends NavEvent['type']>(events: { type: string }[], type: T) => events.find((e) => e.type === type) as Extract<NavEvent, { type: T }> | undefined;

describe('D-120 puddles', () => {
  it('a hop onto a puddle slides on to the first dry tile', () => {
    const cfg = direct(['S.PP.G']);
    const s1 = move(cfg, init(cfg), 'right').state;
    const r = move(cfg, s1, 'right');
    expect(types(r.events)).toEqual(['nav/hop', 'nav/slide', 'nav/slide']);
    expect(r.events[2]).toEqual({ type: 'nav/slide', from: { col: 3, row: 0 }, to: { col: 4, row: 0 }, dir: 'right' });
    expect(r.state.actor).toMatchObject({ col: 4, row: 0, facing: 'right' });
    expect(types(move(cfg, r.state, 'right').events)).toEqual(['nav/hop', 'nav/arrive']);
  });
  it('a closed way stops the slide on the puddle, without a bump (rock, edge, locked gate, hedgehog)', () => {
    for (const map of [['SPP#', 'G...'], ['SPP', 'G..'], ['SPPD', 'G..K']]) {
      const r = move(direct(map), init(direct(map)), 'right');
      expect(types(r.events)).toEqual(['nav/hop', 'nav/slide']);
      expect(r.state.actor).toMatchObject({ col: 2, row: 0 });
    }
    const cfg = direct(['SPP..', 'G....'], [[[3, 0], [4, 0]]]);
    const r = move(cfg, init(cfg), 'right');
    expect(types(r.events)).toEqual(['nav/hop', 'nav/slide', 'nav/hogs']);
    expect(r.state.actor).toMatchObject({ col: 2, row: 0 });
  });
  it('a slide ends on a carrot, the key or the goal like a hop', () => {
    const carrot = direct(['SPC.H'], undefined, true);
    expect(types(move(carrot, init(carrot), 'right').events)).toEqual(['nav/hop', 'nav/slide', 'nav/collect']);
    const goal = direct(['SPG']);
    const won = move(goal, init(goal), 'right');
    expect(types(won.events)).toEqual(['nav/hop', 'nav/slide', 'nav/arrive']);
    expect(won.state.status).toBe('won');
  });
  it('up and down keep the facing; a vertical slide works the same', () => {
    const cfg = direct(['S', 'P', 'P', '.', 'G']);
    const r = move(cfg, init(cfg), 'down');
    expect(r.state.actor).toEqual({ col: 0, row: 3, facing: 'right' });
  });
});

describe('D-120 key and gates', () => {
  const cfg = direct(['SDG', 'K..']);
  it('init carries hasKey only on a map with a key', () => {
    expect(init(cfg).hasKey).toBe(false);
    expect('hasKey' in init(direct(['S.G']))).toBe(false);
    expect('hogs' in init(direct(['S.G']))).toBe(false);
  });
  it('a locked gate is a bump; the key opens every gate, once', () => {
    const s0 = init(cfg);
    expect(move(cfg, s0, 'right').events).toEqual([{ type: 'nav/bump', at: { col: 0, row: 0 }, dir: 'right', into: 'gate' }]);
    const k = move(cfg, s0, 'down');
    expect(types(k.events)).toEqual(['nav/hop', 'nav/key']);
    expect(find(k.events, 'nav/key')).toMatchObject({ at: { col: 0, row: 1 }, gates: [{ col: 1, row: 0 }] });
    expect((k.events[1] as { show?: NavState }).show).toBe(k.state);
    expect(k.state.hasKey).toBe(true);
    const back = moves(cfg, ['down', 'up', 'down']);
    expect(back.hasKey).toBe(true);
    expect(types(move(cfg, moves(cfg, ['down', 'up']), 'down').events)).toEqual(['nav/hop']);
    const s = moves(cfg, ['down', 'up', 'right']);
    expect(s.actor).toMatchObject({ col: 1, row: 0 });
    expect(move(cfg, s, 'right').state.status).toBe('won');
  });
  it('in a plan, the locked gate stops the run with its own line; the key goes back on its tile', () => {
    const p = program(['SDG', 'K..'], 4);
    const shut = runPlan(p, [c('right')]);
    expect(find(shut.events, 'nav/run-end')).toMatchObject({ outcome: 'bumped', failedIndex: 0 });
    expect(shut.events.find((e) => e.type === 'feedback/retry')).toEqual({ type: 'feedback/retry', reason: 'bumped', voice: 'nav.gate-closed' });
    const short = runPlan(p, [c('down'), c('right')]);
    expect(types(short.events)).toContain('nav/reset-collectibles');
    expect(short.state.hasKey).toBe(false);
    expect(runPlan(p, [c('down'), c('up'), c('right'), c('right')]).state.status).toBe('won');
  });
});

describe('D-120 hedgehogs', () => {
  const route: [number, number][] = [[1, 0], [2, 0], [3, 0]];
  it('stepHog walks on, turns at the ends, turns back before Țup, and waits when boxed in', () => {
    const far = { col: 9, row: 9 };
    expect(stepHog(route, { i: 0, d: 1 }, far)).toEqual({ i: 1, d: 1 });
    expect(stepHog(route, { i: 2, d: 1 }, far)).toEqual({ i: 1, d: -1 });
    expect(stepHog(route, { i: 0, d: -1 }, far)).toEqual({ i: 1, d: 1 });
    expect(stepHog(route, { i: 1, d: 1 }, { col: 3, row: 0 })).toEqual({ i: 0, d: -1 });
    expect(stepHog(route, { i: 1, d: -1 }, { col: 1, row: 0 })).toEqual({ i: 2, d: 1 });
    // at an end with Țup on its only neighbour: it stays (both ways closed)
    expect(stepHog(route, { i: 2, d: 1 }, { col: 2, row: 0 })).toEqual({ i: 2, d: 1 });
    expect(stepHog(route, { i: 0, d: 1 }, { col: 2, row: 0 })).toEqual({ i: 0, d: -1 });
  });
  it('each hop moves every hedgehog one cell, shown in a nav/hogs event', () => {
    const cfg = direct(['S...G', '.....'], [[[2, 1], [3, 1]], [[0, 1], [1, 1]]]);
    expect(init(cfg).hogs).toEqual([{ i: 0, d: 1 }, { i: 0, d: 1 }]);
    const r = move(cfg, init(cfg), 'right');
    expect(types(r.events)).toEqual(['nav/hop', 'nav/hogs']);
    expect(find(r.events, 'nav/hogs')!.moves).toEqual([
      { index: 0, from: { col: 2, row: 1 }, to: { col: 3, row: 1 } },
      { index: 1, from: { col: 0, row: 1 }, to: { col: 1, row: 1 } },
    ]);
    expect((r.events[1] as { show?: NavState }).show).toBe(r.state);
  });
  it('walking into a hedgehog is a gentle bump, and the hedgehog walks on (Țup waited)', () => {
    const cfg = direct(['S.G', '...'], [[[1, 0], [1, 1]]]);
    const r = move(cfg, init(cfg), 'right');
    expect(r.events[0]).toEqual({ type: 'nav/bump', at: { col: 0, row: 0 }, dir: 'right', into: 'hedgehog', hog: 0 });
    expect(r.state.hogs).toEqual([{ i: 1, d: 1 }]);
    expect(r.state.actor).toMatchObject({ col: 0, row: 0 });
    const s = moves(cfg, ['right', 'right', 'right']);
    expect(s.status).toBe('won');
  });
  it('no hedgehog step once Țup has arrived', () => {
    const cfg = direct(['SG', '..'], [[[0, 1], [1, 1]]]);
    expect(types(move(cfg, init(cfg), 'right').events)).toEqual(['nav/hop', 'nav/arrive']);
  });
  it('in a plan, a hedgehog in the way stops the run with its line; the hedgehogs go back to their first cells', () => {
    const p = program(['S.G', '...'], 3, [[[1, 0], [1, 1]]]);
    const r = runPlan(p, [c('right'), c('right')]);
    expect(find(r.events, 'nav/bump')).toMatchObject({ into: 'hedgehog', hog: 0 });
    expect(r.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ voice: 'nav.hedgehog' });
    expect(types(r.events).slice(-2)).toEqual(['nav/return', 'nav/reset-collectibles']);
    expect(r.state.hogs).toEqual([{ i: 0, d: 1 }]);
  });
});

describe('D-120 solver, traps and lint', () => {
  it('direct mode may use a bump as a wait for the hedgehog; the script wins', () => {
    const cfg = direct(['S.G', '#.#'], [[[1, 0], [1, 1]]]);
    const r = solve(cfg);
    expect(r.solvable).toBe(true);
    expect(r.facts).toMatchObject({ minCommands: 3, hops: 2 });
    let s = init(cfg);
    for (const a of r.script) s = reduce(s, a, cfg).state;
    expect(s.status).toBe('won');
  });
  it('program mode never counts a bump; the key and the hedgehogs are part of the state', () => {
    const cfg = program(['S.D.G', 'K....'], 8, [[[3, 1], [4, 1]]]);
    const r = solve(cfg);
    expect(r.facts).toMatchObject({ minCommands: 6 });
    let s = init(cfg);
    for (const a of r.script) s = reduce(s, a, cfg).state;
    expect(s.status).toBe('won');
  });
  it('countTraps finds a pocket a puddle slides into with no way back to the goal', () => {
    const trap = direct(['GS..', '#P##', '.PP.', '####']);
    expect(countTraps(trap)).toBeGreaterThan(0);
    expect(lint(trap)).toEqual(['a reachable state from which the goal is out of reach']);
    expect(countTraps(direct(['S.PP.G']))).toBe(0);
    expect(countTraps(direct(['S....', '.....', '....G']), 3)).toBe(1);
  });
  it('names the key and hedgehog rules', () => {
    expect(lint(direct(['SKKDG']))).toContain('more than one key');
    expect(lint(direct(['S.D.G']))).toContain('gate without a key');
    expect(lint(direct(['SK..G']))).toContain('key without a gate');
    expect(lint(direct(['S...G', '.....'], [[[0, 0], [1, 0]]]))).toContain('hedgehog 0: route cell 0,0 is not a grass tile');
    expect(lint(direct(['S...G', '.....'], [[[1, 1], [9, 4]]]))).toContain('hedgehog 0: route cell 9,4 is not a grass tile');
    expect(lint(direct(['S...G', '.....'], [[[1, 1], [3, 1]]]))).toContain('hedgehog 0: route is not a chain of neighbouring cells');
    expect(lint(direct(['S...G', '.....'], [[[1, 1], [2, 1], [1, 1]]]))).toContain('hedgehog 0: route visits 1,1 twice');
    expect(lint(direct(['S...G', '.....'], [[[1, 1], [2, 1]], [[2, 1], [3, 1]]]))).toContain('hedgehogs share the cell 2,1');
    expect(lint(direct(['S...G', '.....'], [[[1, 1], [2, 1]], [[3, 1], [3, 0]]]))).toEqual([]);
  });
});

describe('D-120 describe, audio and anchors', () => {
  it('speaks the puddles, the key (then the open gate) and each hedgehog, in both languages', () => {
    const cfg = direct(['SDGP', 'K...'], [[[2, 1], [3, 1]]]);
    const s0 = init(cfg);
    expect(describeState(s0, cfg, 'en')).toBe('Țup is in row 1, column 1. The carrot is in row 1, column 3. The puddles are slippery: Țup slides across them. '
      + 'The gate is locked. The key is in row 2, column 1. A hedgehog is in row 2, column 3.');
    expect(describeState(s0, cfg, 'ro')).toContain('Băltoacele sunt alunecoase: Țup alunecă peste ele. Poarta este încuiată. Cheia este pe rândul 2, coloana 1. Un arici este pe rândul 2, coloana 3.');
    const k = move(cfg, s0, 'down').state;
    expect(describeState(k, cfg, 'en')).toContain('Țup has the key. The gate is open. A hedgehog is in row 2, column 4.');
    expect(describeState(k, cfg, 'ro')).toContain('Țup are cheia. Poarta este deschisă.');
  });
  it('declares the twists’ lines only on levels that have them', () => {
    const base = ['nav.bump', 'nav.not-there', 'nav.burrow-closed', 'nav.track-full'];
    expect(logic.audio(program(['S.G'], 2)).voice).toEqual(base);
    expect(logic.audio(program(['SPDG', 'K...'], 4, [[[1, 1], [2, 1]]])).voice).toEqual([...base, 'nav.key', 'nav.gate-closed', 'nav.puddle', 'nav.hedgehog']);
  });
  it('the anchor pattern knows the key, the gates and the hedgehogs', () => {
    for (const a of ['key', 'gate:0', 'hedgehog:1']) expect(logic.anchorPattern.test(a)).toBe(true);
    for (const a of ['gate', 'hedgehog', 'keys']) expect(logic.anchorPattern.test(a)).toBe(false);
  });
  it('the schema accepts the new map letters and hedgehogs, and rejects a one-cell route', () => {
    expect(logic.configSchema.safeParse(direct(['SPKD.G'], [[[4, 0], [4, 0]]])).success).toBe(true);
    expect(logic.configSchema.safeParse(direct(['S.G'], [[[1, 0]]])).success).toBe(false);
  });
});
