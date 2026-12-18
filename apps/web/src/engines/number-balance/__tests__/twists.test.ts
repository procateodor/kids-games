import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic, { angleFor, expression, fits, goalSign, meets, restAngle, sign } from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { messages } from '../logic/messages';
import { configSchema, type BalanceConfig, type Item } from '../schema';
import type { BalanceAction, BalanceState } from '../logic/types';
import { layoutPan } from '../view/layoutPan';
import { ribbonText } from '../view/EquationRibbon';

/* The twists of D-120: heavier / lighter goals, two coloured sacks, the giant pumpkin; and the levels that use them. */

const dir = join(import.meta.dirname, '../../../../../../content/levels/balanta-lui-martinel');
const cfgOf = (id: string): BalanceConfig => configSchema.parse(JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8')).config);
const run = (cfg: BalanceConfig, actions: BalanceAction[], from?: BalanceState) => {
  let s = from ?? logic.init(cfg);
  let last = { state: s, events: [] as Array<{ type: string } & Record<string, unknown>> };
  for (const a of actions) { last = logic.reduce(s, a, cfg) as typeof last; s = last.state; }
  return last;
};
const types = (e: { type: string }[]) => e.map((x) => x.type);
const place = (itemId: string, to: 'left' | 'right' | 'tray'): BalanceAction => ({ type: 'place', itemId, to });
const it_ = (id: string, kind: Item['kind'], value: number, at: Item['at'], locked: boolean, tag?: Item['tag']): Item =>
  ({ id, kind, value, at, locked, ...(tag ? { tag } : {}) });
const base = (items: Item[], goal: Partial<BalanceConfig['goal']> = {}, over: Partial<BalanceConfig['rules']> = {}, display: Partial<BalanceConfig['display']> = {}): BalanceConfig => ({
  theme: 'orchard', unit: 'apple', items,
  rules: { weighing: 'live', dropTargets: ['right'], freeItemsOnPans: null, ...over },
  display: { equation: 'none', pips: false, ...display },
  goal: { type: 'balance', distinctSolutions: 1, ...goal },
});

describe('heavier and lighter goals (D-120)', () => {
  it('meets: balance needs equal and not empty; heavier / lighter compare the goal side with the other', () => {
    expect(meets({ type: 'balance', distinctSolutions: 1 }, 3, 3)).toBe(true);
    expect(meets({ type: 'balance', distinctSolutions: 1 }, 0, 0)).toBe(false);
    expect(meets({ type: 'heavier', side: 'right', distinctSolutions: 1 }, 3, 4)).toBe(true);
    expect(meets({ type: 'heavier', side: 'right', distinctSolutions: 1 }, 3, 3)).toBe(false);
    expect(meets({ type: 'heavier', side: 'left', distinctSolutions: 1 }, 5, 4)).toBe(true);
    expect(meets({ type: 'lighter', side: 'left', distinctSolutions: 1 }, 3, 4)).toBe(true);
    expect(meets({ type: 'lighter', side: 'left', distinctSolutions: 1 }, 4, 4)).toBe(false);
    expect(meets({ type: 'lighter', side: 'right', distinctSolutions: 1 }, 4, 0)).toBe(true);
  });

  it('live heavier (bal-16): level on the way is a gentle notice, one apple more wins with bal/compared', () => {
    const cfg = cfgOf('bal-16');
    const three = run(cfg, ['T1', 'T2', 'T3'].map((id) => place(id, 'right')));
    expect(three.events.at(-1)).toEqual({ type: 'feedback/notice', reason: 'level-not-goal', voice: 'bal.goal.equal' });
    expect(three.state.status).toBe('playing');
    const four = run(cfg, [place('T4', 'right')], three.state);
    expect(types(four.events)).toEqual(['bal/move', 'bal/tilt', 'bal/compared']);
    expect(four.events.at(-1)).toEqual({ type: 'bal/compared', heavier: 'right', left: 3, right: 4 });
    expect(logic.evaluate(four.state, cfg).solved).toBe(true);
    // a move that leaves the scale level (an apple off and on the other side cannot here) says nothing more
    const two = run(cfg, ['T1', 'T2'].map((id) => place(id, 'right')));
    expect(types(two.events)).toEqual(['bal/move', 'bal/tilt']);
  });

  it('live lighter (bal-18): taking apples off passes level, then the left pan rises and wins', () => {
    const cfg = cfgOf('bal-18');
    expect(logic.evaluate(logic.init(cfg), cfg).solved).toBe(false);
    const four = run(cfg, ['T1', 'T2', 'T3'].map((id) => place(id, 'tray')));
    expect(four.events.at(-1)).toMatchObject({ type: 'feedback/notice', reason: 'level-not-goal' });
    const three = run(cfg, [place('T4', 'tray')], four.state);
    expect(three.events.at(-1)).toEqual({ type: 'bal/compared', heavier: 'right', left: 3, right: 4 });
    expect(three.state.status).toBe('won');
  });

  it('on request (bal-21): level is a retry with its own line, too heavy says which side, lighter wins and the beam stays tilted', () => {
    const cfg = cfgOf('bal-21');
    const level = run(cfg, [place('T5', 'left'), { type: 'weigh' }]);
    expect(types(level.events)).toEqual(['bal/release', 'bal/tilt', 'feedback/retry', 'bal/hold']);
    expect(level.events[2]).toEqual({ type: 'feedback/retry', reason: 'level-not-goal', voice: 'bal.goal.equal' });
    const heavy = run(cfg, [place('T5', 'tray'), place('T6', 'left'), { type: 'weigh' }], level.state);
    expect(heavy.events[2]).toMatchObject({ reason: 'not-balanced', voice: 'bal.heavier.left' });
    expect(sign(heavy.state, cfg)).toBe('>');
    expect(restAngle(heavy.state, cfg)).toBe(0);
    const won = run(cfg, [place('T6', 'tray'), place('T4', 'left'), { type: 'weigh' }], heavy.state);
    expect(types(won.events)).toEqual(['bal/release', 'bal/tilt', 'bal/compared']);
    expect(won.state.status).toBe('won');
    expect(sign(won.state, cfg)).toBe('<');
    expect(restAngle(won.state, cfg)).toBeCloseTo(angleFor(1));
    expect(describeState(won.state, cfg, 'en')).toBe('On the left pan: block 7 and block 4, 11 in total. On the right pan: block 12, 12 in total. The right pan is heavier. Goal: make the left pan lighter.');
    expect(describeState(won.state, cfg, 'ro')).toMatch(/Scopul: talerul din stânga să fie mai ușor\.$/);
  });

  it('several ways to be lighter (bal-25): two found, a repeat is noticed', () => {
    const cfg = cfgOf('bal-25');
    const one = run(cfg, [place('T1', 'left'), { type: 'weigh' }]);
    expect(types(one.events)).toEqual(['bal/release', 'bal/tilt', 'bal/compared', 'bal/solution-found', 'feedback/partial', 'bal/return-free', 'bal/hold']);
    const again = run(cfg, [place('T1', 'left'), { type: 'weigh' }], one.state);
    expect(types(again.events)).toContain('feedback/notice');
    const two = run(cfg, [place('T1', 'tray'), place('T3', 'left'), { type: 'weigh' }], again.state);
    expect(logic.evaluate(two.state, cfg)).toEqual({ solved: true, progress: 1 });
  });

  it('a heavier goal on the left, and the wrong count on a met goal is a retry', () => {
    const cfg = base([it_('R', 'block', 4, 'right', true), it_('A', 'block', 3, 'tray', false), it_('B', 'block', 2, 'tray', false)],
      { type: 'heavier', side: 'left' }, { dropTargets: ['left'], freeItemsOnPans: { exact: 2 }, weighing: 'on-request' });
    const one = run(cfg, [place('A', 'left'), { type: 'weigh' }]);
    expect(types(one.events)).toEqual(['bal/release', 'bal/tilt', 'feedback/retry', 'bal/hold']);
    const wrong = { ...cfg, rules: { ...cfg.rules, freeItemsOnPans: { exact: 1 } } };
    const cnt = run(wrong, [place('A', 'left'), place('B', 'left'), { type: 'weigh' }]);
    expect(types(cnt.events)).toEqual(['bal/release', 'bal/tilt', 'bal/compared', 'feedback/retry', 'bal/hold']);
    expect(cnt.events[2]).toMatchObject({ heavier: 'left' });
    expect(logic.evaluate(run(cfg, [place('A', 'left'), place('B', 'left'), { type: 'weigh' }]).state, cfg).solved).toBe(true);
  });

  it('goalSign reads the goal left to right; balance has none', () => {
    const g = (type: 'heavier' | 'lighter', side: 'left' | 'right') => goalSign(base([], { type, side }));
    expect(g('heavier', 'right')).toBe('<');
    expect(g('heavier', 'left')).toBe('>');
    expect(g('lighter', 'right')).toBe('>');
    expect(g('lighter', 'left')).toBe('<');
    expect(goalSign(base([]))).toBeNull();
  });

  it('the goal line is listed only for heavier / lighter levels', () => {
    expect(logic.audio(cfgOf('bal-16')).voice).toContain('bal.goal.equal');
    expect(logic.audio(cfgOf('bal-01')).voice).not.toContain('bal.goal.equal');
  });

  it('describe says no goal for a heavier goal without a side (a lint error)', () => {
    const cfg = base([it_('L', 'unit', 1, 'left', true), it_('T', 'unit', 1, 'tray', false)], { type: 'heavier' });
    expect(describeState(logic.init(cfg), cfg, 'en')).not.toContain('Goal');
  });
});

describe('two coloured sacks (D-120)', () => {
  it('bal-26: two sacks on the left hide the total; eight apples win and both are revealed in order', () => {
    const cfg = cfgOf('bal-26');
    const s0 = logic.init(cfg);
    expect(expression('left', s0, cfg)).toEqual([{ kind: 'unknown', itemId: 'M1', tag: 'violet' }, { kind: 'unknown', itemId: 'M2', tag: 'green' }]);
    expect(describeState(s0, cfg, 'en')).toContain('On the left pan: a purple sack with an unknown number and a green sack with an unknown number.');
    expect(describeState(s0, cfg, 'ro')).toContain('un sac mov cu număr necunoscut și un sac verde cu număr necunoscut.');
    const won = run(cfg, Array.from({ length: 8 }, (_, i) => place(`T${i + 1}`, 'right')));
    expect(types(won.events).slice(-3)).toEqual(['bal/balanced', 'bal/reveal', 'bal/reveal']);
    expect(won.events.slice(-2)).toEqual([{ type: 'bal/reveal', itemId: 'M1', value: 5 }, { type: 'bal/reveal', itemId: 'M2', value: 3 }]);
    expect(expression('left', won.state, cfg)).toEqual([{ kind: 'number', value: 5 }, { kind: 'number', value: 3 }]);
  });

  it('the ribbon text names the colour of each sack’s „?”', () => {
    const cfg = cfgOf('bal-27');
    const s0 = logic.init(cfg);
    const words = { unknown: 'question mark', blank: 'blank', pending: 'waiting', tagWord: (t: 'violet' | 'green') => (t === 'violet' ? 'purple' : 'green') };
    expect(ribbonText(expression('left', s0, cfg), expression('right', s0, cfg), sign(s0, cfg), words)).toBe('question mark (purple) + question mark (green) > blank');   // both sacks on the left pan (D-121: tall locked items start on the heavier pan)
    expect(ribbonText(expression('left', s0, cfg), expression('right', s0, cfg), 'pending', { ...words, tagWord: undefined })).toBe('question mark + question mark waiting blank');
  });

  it('the colour words, in both languages', () => {
    expect([messages.ro.tagWord('violet'), messages.ro.tagWord('green'), messages.en.tagWord('violet'), messages.en.tagWord('green')]).toEqual(['mov', 'verde', 'purple', 'green']);
    expect(messages.en.goal('heavier', 'left')).toBe('Goal: make the left pan heavier.');
    expect(messages.ro.goal('heavier', 'right')).toBe('Scopul: talerul din dreapta să fie mai greu.');
  });

  it('lint: at most two sacks, in two colours; a colour tag only on a sack', () => {
    const apples = [it_('T', 'unit', 1, 'tray', false), it_('U', 'unit', 1, 'tray', false)];
    expect(lint(base([it_('M', 'mystery', 2, 'left', true), it_('N', 'mystery', 2, 'left', true), ...apples]))).toContain('two sacks need two different colour tags');
    expect(lint(base([it_('M', 'mystery', 2, 'left', true, 'violet'), it_('N', 'mystery', 2, 'left', true), ...apples]))).toContain('two sacks need two different colour tags');
    expect(lint(base([it_('M', 'mystery', 2, 'left', true, 'violet'), it_('N', 'mystery', 1, 'left', true, 'green'), ...apples, it_('V', 'unit', 1, 'tray', false)]))).toEqual([]);
    expect(lint(base([it_('M', 'mystery', 1, 'left', true, 'violet'), it_('N', 'mystery', 1, 'left', true, 'green'), it_('O', 'mystery', 1, 'right', true), ...apples]))).toContain('3 sacks (at most 2)');
    expect(lint(base([it_('L', 'block', 2, 'left', true, 'green'), ...apples]))).toContain('L: a colour tag on an item that is not a sack');
  });
});

describe('the giant pumpkin (D-120)', () => {
  it('takes 196 units: with two blocks it fits a pan, with three it does not', () => {
    expect(fits([{ kind: 'pumpkin' }, { kind: 'block' }, { kind: 'block' }])).toBe(true);
    expect(fits([{ kind: 'pumpkin' }, { kind: 'block' }, { kind: 'block' }, { kind: 'block' }])).toBe(false);
  });
  it('stands first on its pan, before sacks and blocks', () => {
    const l = layoutPan([it_('B', 'block', 3, 'left', true), it_('P', 'pumpkin', 12, 'left', true)]);
    expect(l.map((p) => p.kind)).toEqual(['pumpkin', 'block']);
    expect(l[0]).toMatchObject({ w: 196, h: 150 });
  });
  it('is a number in the ribbon and in describe; bal-20 balances with block four', () => {
    const cfg = cfgOf('bal-20');
    const s0 = logic.init(cfg);
    expect(expression('left', s0, cfg)).toEqual([{ kind: 'number', value: 10 }]);
    expect(describeState(s0, cfg, 'en')).toContain('On the left pan: a giant pumpkin of 10, 10 in total.');
    expect(describeState(s0, cfg, 'ro')).toContain('un dovleac uriaș de 10');
    const r = run(cfg, [place('T4', 'right')]);
    expect(types(r.events)).toEqual(['bal/move', 'bal/tilt', 'bal/balanced']);
  });
  it('lint: a pumpkin is locked and worth 10 to 20', () => {
    const tray = [it_('T', 'block', 9, 'tray', false), it_('U', 'block', 9, 'tray', false)];
    expect(lint(base([it_('P', 'pumpkin', 8, 'left', true), ...tray]))).toContain('P: pumpkin rules (locked, 10 to 20)');
    expect(lint(base([it_('P', 'pumpkin', 12, 'tray', false), it_('L', 'block', 2, 'left', true), ...tray]))).toContain('P: pumpkin rules (locked, 10 to 20)');
  });
  it('cannot be moved: a place action on it does nothing', () => {
    const cfg = cfgOf('bal-24');
    expect(logic.reduce(logic.init(cfg), place('P16', 'tray'), cfg).events).toEqual([]);
  });
});

describe('goal lint (D-120)', () => {
  const two = [it_('L', 'block', 3, 'left', true), it_('T', 'block', 2, 'tray', false), it_('U', 'block', 4, 'tray', false)];
  it('a side belongs to heavier / lighter goals only', () => {
    expect(lint(base(two, { side: 'left' }))).toContain('a side on a balance goal');
    expect(lint(base(two, { type: 'lighter' }))).toContain('a lighter goal without a side');
  });
  it('a heavier / lighter goal is never shown under an equals ribbon', () => {
    expect(lint(base(two, { type: 'heavier', side: 'right' }, {}, { equation: 'equals' }))).toContain('a heavier goal under an „equals” ribbon (use compare or none)');
    expect(lint(base(two, { type: 'heavier', side: 'right' }, {}, { equation: 'compare' }))).toEqual([]);
  });
  it('the starting state must not already meet the goal', () => {
    expect(lint(base(two, { type: 'heavier', side: 'left' }))).toContain('the starting state already meets the goal');
    expect(lint(base([it_('L', 'unit', 1, 'left', true), it_('R', 'unit', 1, 'right', false), it_('T', 'unit', 1, 'tray', false)]))).toContain('the starting state already meets the goal');
  });
});
