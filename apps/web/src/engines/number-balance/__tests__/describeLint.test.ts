import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic, { expression, sign } from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { messages } from '../logic/messages';
import { configSchema, type BalanceConfig, type Item } from '../schema';
import type { BalanceAction, BalanceState } from '../logic/types';
import type { LevelEnvelope } from '@/engine-kit/types';

const dir = join(import.meta.dirname, '../../../../../../content/levels/balanta-lui-martinel');
const raw = (id: string) => JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
const cfgOf = (id: string): BalanceConfig => configSchema.parse(raw(id).config);
const run = (cfg: BalanceConfig, actions: BalanceAction[], from?: BalanceState) => {
  let s = from ?? logic.init(cfg);
  for (const a of actions) s = logic.reduce(s, a, cfg).state;
  return s;
};
const place = (itemId: string, to: 'left' | 'right' | 'tray'): BalanceAction => ({ type: 'place', itemId, to });
const it_ = (id: string, kind: Item['kind'], value: number, at: Item['at'], locked: boolean): Item => ({ id, kind, value, at, locked });
const base = (items: Item[], over: Partial<BalanceConfig['rules']> = {}, display: Partial<BalanceConfig['display']> = {}, solutions = 1): BalanceConfig => ({
  theme: 'orchard', unit: 'apple', items,
  rules: { weighing: 'live', dropTargets: ['right'], freeItemsOnPans: null, ...over },
  display: { equation: 'none', pips: true, ...display },
  goal: { type: 'balance', distinctSolutions: solutions },
});
const env = (grades: string[]) => ({ grades }) as unknown as LevelEnvelope;

describe('number-balance lint (doc 07 §3)', () => {
  it('every shipped level is clean', () => {
    for (let n = 1; n <= 15; n++) {
      const id = `bal-${String(n).padStart(2, '0')}`;
      expect([id, lint(cfgOf(id), raw(id) as LevelEnvelope)]).toEqual([id, []]);
    }
  });
  it('names each broken item rule', () => {
    const p = lint(base([
      it_('A', 'unit', 2, 'left', true),
      it_('A', 'unit', 1, 'tray', true),
      it_('B', 'block', 3, 'left', false),
      it_('M', 'mystery', 12, 'left', false),
    ]));
    expect(p).toEqual(expect.arrayContaining([
      'duplicate item ids', 'A: a unit whose value is not 1', 'A: a locked item in the tray',
      'B: a free item on a pan that is not a drop target', 'M: mystery rules',
    ]));
    expect(lint(base([it_('M', 'mystery', 3, 'left', true), it_('T', 'unit', 1, 'tray', false)], { weighing: 'on-request' }))).toContain('M: mystery rules');
  });
  it('names pan, solution and tray problems', () => {
    expect(lint(base([it_('T', 'unit', 1, 'tray', false), it_('U', 'unit', 1, 'tray', false)]))).toContain('left: not a drop target and empty');
    const crowded = Array.from({ length: 13 }, (_, k) => it_(`L${k}`, 'block', 9, 'left', true));
    expect(lint(base([...crowded, it_('T', 'unit', 1, 'tray', false)]))).toContain('left: the starting pan does not fit');
    expect(lint(base([it_('L', 'block', 2, 'left', true), it_('T', 'unit', 1, 'tray', false), it_('U', 'unit', 1, 'tray', false)], {}, {}, 2)))
      .toContain('several solutions need an exact rule and on-request weighing');
    const many = Array.from({ length: 11 }, (_, k) => it_(`T${k}`, 'unit', 1, 'tray', false));
    expect(lint(base([it_('L', 'unit', 1, 'left', true), ...many]))).toContain('too many tray items (11)');
    expect(lint(base([it_('L', 'unit', 1, 'left', true), ...many.slice(0, 10)], { weighing: 'on-request' }))).toContain('too many tray items (10)');
  });
  it('limits the ribbon to five terms and checks it against the grades', () => {
    const blocks = Array.from({ length: 6 }, (_, k) => it_(`L${k}`, k % 2 ? 'block' : 'unit', k % 2 ? 2 : 1, 'left', true));
    const wide = base([...blocks.slice(0, 1), it_('L1', 'block', 2, 'left', true), it_('L2', 'unit', 1, 'left', true), it_('L3', 'block', 2, 'left', true), it_('L4', 'unit', 1, 'left', true), it_('L5', 'block', 2, 'left', true), it_('T', 'block', 9, 'tray', false)], {}, { equation: 'equals' });
    expect(lint(wide).some((x) => x.startsWith('the ribbon has'))).toBe(true);
    const ok = base([it_('L', 'block', 2, 'left', true), it_('T', 'block', 2, 'tray', false)], {}, { equation: 'compare' });
    expect(lint(ok, env(['clasa-1']))).toEqual([]);
    expect(lint(ok, env(['clasa-pregatitoare', 'clasa-1']))).toContain('„compare” ribbon on a preschool or clasa pregătitoare level');
    expect(lint({ ...ok, display: { equation: 'equals', pips: true } }, env(['prescolar-3-5', 'prescolar-5-6']))).toContain('a ribbon on an all-preschool level');
  });
  it('flags a level with fewer solutions than it asks for', () => {
    const cfg = base([it_('L', 'block', 2, 'left', true), it_('T', 'block', 2, 'tray', false), it_('U', 'block', 5, 'tray', false)], { weighing: 'on-request', freeItemsOnPans: { exact: 1 } }, {}, 2);
    expect(lint(cfg)).toEqual(['fewer solutions (1) than distinctSolutions']);
  });
});

describe('number-balance describe (doc 07 §4.4)', () => {
  it('live: an empty pan, apples, and which side is heavier, in both languages', () => {
    const cfg = cfgOf('bal-01');
    const s0 = logic.init(cfg);
    expect(describeState(s0, cfg, 'ro')).toBe('Pe talerul din stânga: 1 măr, în total 1. Talerul din dreapta este gol. Talerul din stânga e mai greu.');
    expect(describeState(s0, cfg, 'en')).toBe('On the left pan: 1 apple, 1 in total. The right pan is empty. The left pan is heavier.');
    const two = { ...s0, placement: { ...s0.placement, TA1: 'right' as const, TA2: 'right' as const }, order: { left: ['LA1'], right: ['TA1', 'TA2'] } };
    expect(describeState(two, cfg, 'en')).toContain('On the right pan: apples: 2, 2 in total. The right pan is heavier.');
    expect(describeState(two, cfg, 'ro')).toContain('Pe talerul din dreapta: mere: 2, în total 2. Talerul din dreapta e mai greu.');
    const won = run(cfg, [place('TA1', 'right')]);
    expect(describeState(won, cfg, 'en')).toMatch(/The scale is level\.$/);
    expect(describeState(won, cfg, 'ro')).toMatch(/Balanța stă dreaptă\.$/);
  });
  it('a sack hides its side’s total until the level is won', () => {
    const cfg = cfgOf('bal-14');
    const s0 = logic.init(cfg);
    expect(describeState(s0, cfg, 'en')).toContain('On the left pan: a sack with an unknown number.');
    expect(describeState(s0, cfg, 'ro')).toContain('Pe talerul din stânga: un sac cu număr necunoscut.');
    const won = run(cfg, ['TA1', 'TA2', 'TA3', 'TA4', 'TA5', 'TA6'].map((id) => place(id, 'right')));
    expect(won.status).toBe('won');
    expect(describeState(won, cfg, 'en')).toContain('On the left pan: a sack with an unknown number, 6 in total.');
  });
  it('on request: the scale waits until weighed, then reports the weighing', () => {
    const cfg = cfgOf('bal-09');
    const s = run(cfg, [place('T5', 'right')]);
    expect(describeState(s, cfg, 'en')).toBe('On the left pan: block 4 and block 2, 6 in total. On the right pan: block 5, 5 in total. The scale is waiting. Press Weigh.');
    expect(describeState(s, cfg, 'ro')).toMatch(/cub 4 și cub 2.*Balanța așteaptă\. Apasă pe Cântărește\.$/);
    const weighed = run(cfg, [{ type: 'weigh' }], s);
    expect(describeState(weighed, cfg, 'en')).toMatch(/The left pan is heavier\.$/);
  });
  it('message tables have the same keys', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.ro).sort());
  });
});

describe('number-balance ribbon and audio', () => {
  it('a won sack shows its number; a single exact target pads placeholders', () => {
    const cfg = cfgOf('bal-14');
    expect(expression('left', logic.init(cfg), cfg)).toEqual([{ kind: 'unknown', itemId: 'M1' }]);
    const won = run(cfg, ['TA1', 'TA2', 'TA3', 'TA4', 'TA5', 'TA6'].map((id) => place(id, 'right')));
    expect(expression('left', won, cfg)).toEqual([{ kind: 'number', value: 6 }]);
    expect(sign(won, cfg)).toBe('=');
    expect(sign(logic.init(cfg), cfg)).toBe('>');
    const cmp = cfgOf('bal-15');
    expect(expression('right', logic.init(cmp), cmp)).toEqual([{ kind: 'number', value: 5 }, { kind: 'placeholder' }, { kind: 'placeholder' }]);
    expect(sign(logic.init(cmp), cmp)).toBe('pending');
  });
  it('compare ribbon uses < and >; equals uses tilts', () => {
    const cfg = base([it_('L', 'block', 2, 'left', true), it_('T', 'block', 5, 'tray', false)], {}, { equation: 'compare' });
    const s = run(cfg, [place('T', 'right')]);
    expect(sign(s, cfg)).toBe('<');
    const eq = { ...cfg, display: { equation: 'equals' as const, pips: true } };
    expect(sign(s, eq)).toBe('tilt-right');
    expect(sign(logic.init(eq), eq)).toBe('tilt-left');
    const empty = base([it_('T', 'block', 5, 'tray', false), it_('U', 'block', 5, 'tray', false)], { dropTargets: ['left', 'right'] });
    expect(sign(logic.init(empty), empty)).toBe('pending');
  });
  it('the weigh sound is listed only when weighing is on request', () => {
    expect(logic.audio(cfgOf('bal-01')).sfx).not.toContain('weigh');
    expect(logic.audio(cfgOf('bal-09')).sfx).toContain('weigh');
    expect(logic.audio(cfgOf('bal-09')).voice).toContain('bal.weigh.empty');
  });
});
