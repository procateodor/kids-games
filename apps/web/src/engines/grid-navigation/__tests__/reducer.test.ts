import type { NavConfig } from '../schema';
import { init, reduce, evaluate } from '../logic/reducer';
import type { Command, NavState } from '../logic/types';

const R: Command = { dir: 'right', times: 1 };
const ALL: Command[] = ['up', 'down', 'left', 'right'].map((dir) => ({ dir, times: 1 }) as Command);
const direct = (map: string[], palette: Command[] = ALL): NavConfig =>
  ({ theme: 'meadow-morning', map, control: { mode: 'direct', palette, slots: null, speakDirections: true }, rules: { collectAllBeforeGoal: false } });
const program = (map: string[], slots: number, palette: Command[] = ALL, collectAll = false): NavConfig =>
  ({ theme: 'forest-edge', map, control: { mode: 'program', palette, slots, speakDirections: false }, rules: { collectAllBeforeGoal: collectAll } });
const types = (events: { type: string }[]) => events.map((e) => e.type);
const play = (cfg: NavConfig, actions: Parameters<typeof reduce>[1][]) => {
  let s = init(cfg);
  let last: ReturnType<typeof reduce> = { state: s, events: [] };
  for (const a of actions) { last = reduce(s, a, cfg); s = last.state; }
  return last;
};
const append = (c: Command) => ({ type: 'append' as const, command: c });

describe('grid-navigation reducer (doc 06 §4.7)', () => {
  it('1. direct: two moves right on S.G hop, then arrive; solved', () => {
    const cfg = direct(['S.G']);
    const first = reduce(init(cfg), { type: 'move', command: R }, cfg);
    expect(types(first.events)).toEqual(['nav/hop']);
    const second = reduce(first.state, { type: 'move', command: R }, cfg);
    expect(types(second.events)).toEqual(['nav/hop', 'nav/arrive']);
    expect(evaluate(second.state).solved).toBe(true);
  });
  it('2. direct: a move into a rock is a bump; same state reference', () => {
    const cfg = direct(['S#G']);
    const s = init(cfg);
    const r = reduce(s, { type: 'move', command: R }, cfg);
    expect(r.events).toEqual([{ type: 'nav/bump', at: { col: 0, row: 0 }, dir: 'right', into: 'rock' }]);
    expect(r.state).toBe(s);
    expect(r.counts).toEqual({ moves: 1 });
  });
  it('3. direct: off the board is an edge bump', () => {
    const cfg = direct(['S.G']);
    expect(reduce(init(cfg), { type: 'move', command: { dir: 'up', times: 1 } }, cfg).events[0]).toMatchObject({ type: 'nav/bump', into: 'edge' });
  });
  it('4. direct: a command not in the palette does nothing', () => {
    const cfg = direct(['S.G'], [R]);
    const s = init(cfg);
    const r = reduce(s, { type: 'move', command: { dir: 'left', times: 1 } }, cfg);
    expect(r.events).toEqual([]);
    expect(r.state).toBe(s);
  });
  it('5. program: append beyond the slots is a track-full notice', () => {
    const cfg = program(['S..G'], 1);
    const r = play(cfg, [append(R), append(R)]);
    expect(r.events).toEqual([{ type: 'feedback/notice', reason: 'track-full', voice: 'nav.track-full' }]);
    expect(r.state.program).toHaveLength(1);
  });
  it('6. program: a winning run emits exactly these events', () => {
    const cfg = program(['S..G'], 3);
    const r = play(cfg, [append(R), append(R), append(R), { type: 'run' }]);
    expect(types(r.events)).toEqual(['nav/run-start', 'nav/step-start', 'nav/hop', 'nav/step-end', 'nav/step-start', 'nav/hop', 'nav/step-end',
      'nav/step-start', 'nav/hop', 'nav/arrive', 'nav/run-end']);
    expect(r.counts).toEqual({ runs: 1, moves: 3 });
    expect(evaluate(r.state).solved).toBe(true);
    expect(r.state.lastRun).toEqual({ outcome: 'won', failedIndex: null });
  });
  it('6b. program: reaching the goal early is still a win; the commands that never ran are marked', () => {
    const cfg = program(['S.G'], 4);
    const s0 = play(cfg, [append(R), append(R), append(R), append({ dir: 'down', times: 1 })]).state;
    const r = reduce(s0, { type: 'run' }, cfg);
    expect(r.state.status).toBe('won');
    expect(r.state.lastRun).toEqual({ outcome: 'won', failedIndex: null, unusedFrom: 2 });
    expect(r.events.find((e) => e.type === 'nav/run-end')).toMatchObject({ outcome: 'won', unusedFrom: 2 });
    expect(r.events.some((e) => e.type === 'feedback/retry')).toBe(false);
    expect(r.counts).toEqual({ runs: 1, moves: 2 });
    // the reducer stays pure: the starting state is untouched
    expect(s0.lastRun).toBeNull();
  });
  it('7. program: a bump at command 2 stops the run, returns Țup and keeps the program', () => {
    const cfg = program(['S.#G'], 3);
    const r = play(cfg, [append(R), append(R), append(R), { type: 'run' }]);
    expect(r.events.find((e) => e.type === 'nav/run-end')).toMatchObject({ outcome: 'bumped', failedIndex: 1 });
    expect(types(r.events).slice(-2)).toEqual(['feedback/retry', 'nav/return']);
    expect(r.state.actor).toMatchObject({ col: 0, row: 0 });
    expect(r.state.program).toHaveLength(3);
    expect(r.state.lastRun).toEqual({ outcome: 'bumped', failedIndex: 1 });
  });
  it('8. program: a run that ends short is a retry with nav.not-there', () => {
    const cfg = program(['S..G'], 3);
    const r = play(cfg, [append(R), { type: 'run' }]);
    expect(r.events.find((e) => e.type === 'feedback/retry')).toEqual({ type: 'feedback/retry', reason: 'short', voice: 'nav.not-there' });
  });
  it('9. collect rule: the burrow stays closed until every carrot is collected', () => {
    const cfg = program(['SH.C'], 4, ALL, true);
    const closed = play(cfg, [append(R), { type: 'run' }]);
    expect(closed.events.find((e) => e.type === 'nav/burrow-closed')).toEqual({ type: 'nav/burrow-closed', missing: 1 });
    const cfg2 = program(['SC.H'], 3, ALL, true);
    const won = play(cfg2, [append(R), append(R), append(R), { type: 'run' }]);
    expect(evaluate(won.state).solved).toBe(true);
  });
  it('10. a failed run after collecting resets the carrots', () => {
    const cfg = program(['SC#H'], 2, ALL, true);
    const r = play(cfg, [append(R), append(R), { type: 'run' }]);
    expect(types(r.events)).toContain('nav/reset-collectibles');
    expect(r.state.collected).toEqual([false]);
  });
  it('11. a multi-hop command bumps mid-way and fails at its own index', () => {
    const cfg = program(['S..#G'], 1, [{ dir: 'right', times: 3 }]);
    const r = play(cfg, [append({ dir: 'right', times: 3 }), { type: 'run' }]);
    expect(types(r.events).filter((t) => t === 'nav/hop')).toHaveLength(2);
    expect(r.events.find((e) => e.type === 'nav/bump')).toMatchObject({ into: 'rock' });
    expect(r.events.find((e) => e.type === 'nav/run-end')).toMatchObject({ failedIndex: 0 });
  });
  it('12. commands left after arrival are ignored', () => {
    const cfg = program(['S.G.'], 4);
    const r = play(cfg, [append(R), append(R), append(R), append(R), { type: 'run' }]);
    expect(evaluate(r.state).solved).toBe(true);
    expect(types(r.events).filter((t) => t === 'nav/hop')).toHaveLength(2);
  });
  it('15. insert beyond the end lands right after the last block', () => {
    const cfg = program(['S....G'], 5);
    const r = play(cfg, [append(R), append(R), { type: 'insert', command: { dir: 'up', times: 1 }, index: 5 }]);
    expect(r.events[0]).toMatchObject({ type: 'nav/program-changed', change: 'add', index: 2 });
    expect(r.state.program[2]).toEqual({ dir: 'up', times: 1 });
  });
  it('16. events marked show carry one; program-changed and reset-collectibles show the returned state', () => {
    const cfg = program(['SC#H'], 3, ALL, true);
    const add = play(cfg, [append(R)]);
    expect((add.events[0] as { show?: NavState }).show).toBe(add.state);
    const r = play(cfg, [append(R), append(R), { type: 'run' }]);
    const shows = r.events.filter((e) => 'show' in e).map((e) => e.type);
    expect(shows).toEqual(['nav/collect', 'nav/run-end', 'nav/reset-collectibles']);
    expect((r.events.at(-1) as { show?: NavState }).show).toBe(r.state);
  });
  it('17. removeAt clears lastRun; out of range does nothing', () => {
    const cfg = program(['S.#G'], 3);
    const failed = play(cfg, [append(R), append(R), { type: 'run' }]);
    expect(failed.state.lastRun).not.toBeNull();
    const removed = reduce(failed.state, { type: 'removeAt', index: 0 }, cfg);
    expect(removed.state.lastRun).toBeNull();
    const none = reduce(removed.state, { type: 'removeAt', index: 7 }, cfg);
    expect(none.events).toEqual([]);
    expect(none.state).toBe(removed.state);
  });
  it('an empty plan run is a notice without a count', () => {
    const cfg = program(['S.G'], 2);
    expect(reduce(init(cfg), { type: 'run' }, cfg)).toEqual({ state: init(cfg), events: [{ type: 'feedback/notice', reason: 'empty-program' }] });
  });
  it('faces left at start when the goal is to the left', () => {
    expect(init(direct(['G.S'])).actor.facing).toBe('left');
  });
});
