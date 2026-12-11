import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic from '../logic';
import { angleFor, restAngle, expression, sign, fits } from '../logic';
import { configSchema, type BalanceConfig } from '../schema';
import type { BalanceAction, BalanceState } from '../logic/types';

const dir = join(import.meta.dirname, '../../../../../../content/levels/balanta-lui-martinel');
const cfgOf = (id: string): BalanceConfig => configSchema.parse(JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')).config);
const run = (cfg: BalanceConfig, actions: BalanceAction[], from?: BalanceState) => {
  let s = from ?? logic.init(cfg);
  let last = { state: s, events: [] as { type: string }[], counts: undefined as unknown };
  for (const a of actions) { last = logic.reduce(s, a, cfg) as typeof last; s = last.state; }
  return last;
};
const types = (e: { type: string }[]) => e.map((x) => x.type);
const place = (itemId: string, to: 'left' | 'right' | 'tray'): BalanceAction => ({ type: 'place', itemId, to });

describe('number-balance reducer (doc 07 §4.6)', () => {
  it('1. live: an apple on the right in bal-01 balances and wins', () => {
    const cfg = cfgOf('bal-01');
    const r = run(cfg, [place('TA1', 'right')]);
    expect(r.events).toEqual([
      expect.objectContaining({ type: 'bal/move', itemId: 'TA1', from: 'tray', to: 'right' }),
      { type: 'bal/tilt', from: -1, to: 0, left: 1, right: 1, flipped: false },
      { type: 'bal/balanced', total: 1 },
    ]);
    expect(logic.evaluate(r.state, cfg).solved).toBe(true);
  });
  it('2. live: four apples against four win; an overshot pan is fixed by returning one', () => {
    const base = cfgOf('bal-02');
    const cfg: BalanceConfig = { ...base, items: [...base.items, { id: 'LA4', kind: 'unit', value: 1, at: 'left', locked: true }] };
    const three = run(cfg, ['TA1', 'TA2', 'TA3'].map((id) => place(id, 'right')));
    expect(three.events.find((e) => e.type === 'bal/tilt')).toMatchObject({ from: -2, to: -1 });
    expect(logic.evaluate(three.state, cfg).solved).toBe(false);
    expect(logic.evaluate(run(cfg, [place('TA4', 'right')], three.state).state, cfg).solved).toBe(true);
    // An overshoot (five on the right): taking one back tilts from +1 to 0 and wins.
    const over: BalanceState = { ...logic.init(cfg),
      placement: { ...logic.init(cfg).placement, TA1: 'right', TA2: 'right', TA3: 'right', TA4: 'right', TA5: 'right' },
      order: { left: ['LA1', 'LA2', 'LA3', 'LA4'], right: ['TA1', 'TA2', 'TA3', 'TA4', 'TA5'] } };
    const back = logic.reduce(over, place('TA5', 'tray'), cfg);
    expect(back.events.find((e) => e.type === 'bal/tilt')).toMatchObject({ from: 1, to: 0 });
    expect(logic.evaluate(back.state, cfg).solved).toBe(true);
  });
  it('3. flipped only when the heavier side changes', () => {
    const cfg: BalanceConfig = { ...cfgOf('bal-06'), rules: { ...cfgOf('bal-06').rules, freeItemsOnPans: null } };
    const a = run(cfg, [place('T5', 'right')]);                    // -4 → +1
    expect(a.events.find((e) => e.type === 'bal/tilt')).toMatchObject({ from: -4, to: 1, flipped: true });
    const b = run(cfg, [place('T4', 'right')]);                    // -4 → 0
    expect(b.events.find((e) => e.type === 'bal/tilt')).toMatchObject({ flipped: false });
  });
  it('4. poke on a locked item wiggles; free items and place on locked do nothing', () => {
    const cfg = cfgOf('bal-05');
    const s = logic.init(cfg);
    expect(logic.reduce(s, { type: 'poke', itemId: 'L3' }, cfg)).toEqual({ state: s, events: [{ type: 'bal/poke', itemId: 'L3' }] });
    expect(logic.reduce(s, { type: 'poke', itemId: 'TA1' }, cfg).events).toEqual([]);
    expect(logic.reduce(s, place('L3', 'tray'), cfg).events).toEqual([]);
  });
  it('5. a pan that is not a drop target refuses, same state', () => {
    const cfg = cfgOf('bal-05');
    const s = logic.init(cfg);
    const r = logic.reduce(s, place('TA1', 'left'), cfg);
    expect(r.events).toEqual([{ type: 'bal/rejected', itemId: 'TA1', to: 'left', reason: 'not-a-target' }]);
    expect(r.state).toBe(s);
  });
  it('6. the eleventh apple and a fourth block are refused as full', () => {
    expect(fits(Array.from({ length: 10 }, () => ({ kind: 'unit' as const })))).toBe(true);
    expect(fits(Array.from({ length: 11 }, () => ({ kind: 'unit' as const })))).toBe(false);
    expect(fits(Array.from({ length: 3 }, () => ({ kind: 'block' as const })))).toBe(true);    // 3 × 96 + 16 = 304
    expect(fits(Array.from({ length: 4 }, () => ({ kind: 'block' as const })))).toBe(false);   // 4 × 96 + 24 = 408 > 404
    const base = cfgOf('bal-07');
    const items = [{ id: 'L20', kind: 'block' as const, value: 20, at: 'left' as const, locked: true }, ...base.items.filter((i) => !i.locked),
      { id: 'TA11', kind: 'unit' as const, value: 1, at: 'tray' as const, locked: false }];
    const cfg: BalanceConfig = { ...base, items };
    const r = run(cfg, Array.from({ length: 11 }, (_, i) => place(`TA${i + 1}`, 'right')));
    expect(r.events).toEqual([{ type: 'bal/rejected', itemId: 'TA11', to: 'right', reason: 'full' }]);
  });
  it('7. moving an item where it already is does nothing', () => {
    const cfg = cfgOf('bal-04');
    const s = logic.init(cfg);
    expect(logic.reduce(s, place('RA1', 'right'), cfg)).toEqual({ state: s, events: [] });
  });
  it('8. on-request bal-08: placing shows only moves; weighing 2 + 3 balances and wins without a hold', () => {
    const cfg = cfgOf('bal-08');
    const a = run(cfg, [place('T2', 'right')]);
    expect(types(a.events)).toEqual(['bal/move']);
    const b = run(cfg, [place('T2', 'right'), place('T3', 'right'), { type: 'weigh' }]);
    expect(types(b.events)).toEqual(['bal/release', 'bal/tilt', 'bal/balanced']);
    expect(b.events[1]).toMatchObject({ from: 0, to: 0 });
    expect(logic.evaluate(b.state, cfg).solved).toBe(true);
  });
  it('9. an unbalanced weighing: retry with the heavier side, then hold; placement kept, lastWeigh set and cleared', () => {
    const cfg = cfgOf('bal-08');
    const r = run(cfg, [place('T1', 'right'), place('T2', 'right'), { type: 'weigh' }]);
    expect(types(r.events)).toEqual(['bal/release', 'bal/tilt', 'feedback/retry', 'bal/hold']);
    expect(r.events[1]).toMatchObject({ from: 0, to: -2 });
    expect(r.events[2]).toMatchObject({ voice: 'bal.heavier.left' });
    expect(r.counts).toEqual({ runs: 1 });
    expect(r.state.placement.T1).toBe('right');
    expect(r.state.lastWeigh).toEqual({ d: -2 });
    expect(logic.reduce(r.state, place('T1', 'tray'), cfg).state.lastWeigh).toBeNull();
  });
  it('10. weighing nothing is a notice without a count; weighing on a live level does nothing', () => {
    expect(logic.reduce(logic.init(cfgOf('bal-08')), { type: 'weigh' }, cfgOf('bal-08'))).toEqual({
      state: logic.init(cfgOf('bal-08')), events: [{ type: 'feedback/notice', reason: 'nothing-to-weigh', voice: 'bal.weigh.empty' }] });
    expect(logic.reduce(logic.init(cfgOf('bal-01')), { type: 'weigh' }, cfgOf('bal-01')).events).toEqual([]);
  });
  it('11. exact rule: a level weighing with the wrong number of blocks is a retry, not a win', () => {
    const cfg: BalanceConfig = {
      theme: 'orchard', unit: 'apple',
      items: [{ id: 'L6', kind: 'block', value: 6, at: 'left', locked: true }, ...[1, 2, 3, 6].map((v) => ({ id: `T${v}`, kind: 'block' as const, value: v, at: 'tray' as const, locked: false }))],
      rules: { weighing: 'on-request', dropTargets: ['right'], freeItemsOnPans: { exact: 3 } },
      display: { equation: 'none', pips: false }, goal: { type: 'balance', distinctSolutions: 1 },
    };
    const wrong = run(cfg, [place('T6', 'right'), { type: 'weigh' }]);
    expect(types(wrong.events)).toEqual(['bal/release', 'bal/tilt', 'bal/balanced', 'feedback/retry', 'bal/hold']);
    expect(wrong.events[3]).toMatchObject({ reason: 'wrong-count' });
    const right = run(cfg, [place('T6', 'tray'), place('T1', 'right'), place('T2', 'right'), place('T3', 'right'), { type: 'weigh' }], wrong.state);
    expect(logic.evaluate(right.state, cfg).solved).toBe(true);
  });
  it('12. bal-11: three distinct pairs, a repeat is a notice; the last one wins without returning items', () => {
    const cfg = cfgOf('bal-11');
    const first = run(cfg, [place('T4', 'right'), place('T6', 'right'), { type: 'weigh' }]);
    expect(types(first.events)).toEqual(['bal/release', 'bal/tilt', 'bal/balanced', 'bal/solution-found', 'feedback/partial', 'bal/return-free', 'bal/hold']);
    expect(first.events[3]).toMatchObject({ index: 1, of: 3, label: '4 + 6' });
    expect(first.state.placement.T4).toBe('tray');
    const again = run(cfg, [place('T4', 'right'), place('T6', 'right'), { type: 'weigh' }], first.state);
    expect(types(again.events)).toEqual(['bal/release', 'bal/tilt', 'bal/balanced', 'feedback/notice', 'bal/hold']);
    expect(again.state.placement.T4).toBe('right');
    const two = run(cfg, [place('T4', 'tray'), place('T6', 'tray'), place('T3', 'right'), place('T7', 'right'), { type: 'weigh' }], again.state);
    const three = run(cfg, [place('T2', 'right'), place('T8', 'right'), { type: 'weigh' }], two.state);
    expect(types(three.events)).toEqual(['bal/release', 'bal/tilt', 'bal/balanced', 'bal/solution-found']);
    expect(logic.evaluate(three.state, cfg)).toEqual({ solved: true, progress: 1 });
  });
  it('13. mystery: six apples against the sack balance, then the sack is revealed', () => {
    const cfg = cfgOf('bal-14');
    const r = run(cfg, Array.from({ length: 6 }, (_, i) => place(`TA${i + 1}`, 'right')));
    expect(types(r.events).slice(-2)).toEqual(['bal/balanced', 'bal/reveal']);
    expect(r.events.at(-1)).toEqual({ type: 'bal/reveal', itemId: 'M1', value: 6 });
  });
  it('14. angleFor and restAngle', () => {
    expect(angleFor(0)).toBe(0);
    expect(angleFor(1)).toBeCloseTo(4.95, 1);
    expect(angleFor(-3)).toBeCloseTo(-10.48, 1);
    expect(angleFor(100)).toBeLessThanOrEqual(15);
    const cfg = cfgOf('bal-12');
    expect(restAngle(logic.init(cfg), cfg)).toBe(0);
  });
  it('15. expression and sign through bal-10', () => {
    const cfg = cfgOf('bal-10');
    const fmt = (s: BalanceState) => `${expression('left', s, cfg).map(t).join(' + ')} ${sign(s, cfg)} ${expression('right', s, cfg).map(t).join(' + ')}`;
    const t = (x: ReturnType<typeof expression>[number]) => (x.kind === 'number' ? String(x.value) : x.kind === 'unknown' ? '?' : '▢');
    let s = logic.init(cfg);
    expect(fmt(s)).toBe('3 + ▢ pending 8');
    s = run(cfg, [place('T4', 'left')], s).state;
    expect(fmt(s)).toBe('3 + 4 pending 8');
    s = run(cfg, [{ type: 'weigh' }], s).state;
    expect(fmt(s)).toBe('3 + 4 tilt-right 8');
    s = run(cfg, [place('T4', 'tray'), place('T5', 'left')], s).state;
    expect(fmt(s)).toBe('3 + 5 pending 8');
    s = run(cfg, [{ type: 'weigh' }], s).state;
    expect(fmt(s)).toBe('3 + 5 = 8');
  });
  it('16. events marked show carry one', () => {
    const cfg = cfgOf('bal-11');
    const r = run(cfg, [place('T4', 'right'), place('T6', 'right'), { type: 'weigh' }]);
    const shows = r.events.filter((e) => 'show' in e).map((e) => e.type);
    expect(shows).toEqual(['bal/tilt', 'bal/solution-found', 'bal/return-free']);
    const move = logic.reduce(logic.init(cfg), place('T1', 'right'), cfg);
    expect((move.events[0] as { show?: BalanceState }).show).toBe(move.state);
  });
  it.each(Array.from({ length: 15 }, (_, i) => `bal-${String(i + 1).padStart(2, '0')}`))('17. %s: solver facts equal verified; the script wins; lint is clean', (id) => {
    const level = JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
    const cfg = configSchema.parse(level.config);
    expect(logic.lint(cfg, level)).toEqual([]);
    const r = logic.solve(cfg);
    expect(r.facts).toEqual(level.verified);
    let s = logic.init(cfg);
    for (const a of r.script) s = logic.reduce(s, a, cfg).state;
    expect(logic.evaluate(s, cfg).solved).toBe(true);
  });
  it('describe speaks both languages', () => {
    const cfg = cfgOf('bal-10');
    const s = run(cfg, [place('T5', 'left'), { type: 'weigh' }]).state;
    expect(logic.describe(s, cfg, 'ro')).toBe('Pe talerul din stânga: cub 3 și cub 5, în total 8. Pe talerul din dreapta: cub 8, în total 8. Balanța stă dreaptă.');
    expect(logic.describe(logic.init(cfg), cfg, 'en')).toContain('The scale is waiting. Press Weigh.');
  });
});
