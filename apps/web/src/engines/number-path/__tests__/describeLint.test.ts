import logic from '../logic';
import { configSchema, type PathConfig } from '../schema';
import type { LevelEnvelope } from '@/engine-kit/types';

const env = (o: Partial<LevelEnvelope> = {}) => ({ ageBand: '7-10', grades: ['clasa-1'], ...o }) as LevelEnvelope;
const fill = (task: Record<string, unknown>): PathConfig => configSchema.parse({
  theme: 'meadow-morning',
  task: { mode: 'fill', stones: [2, 4, 6, 8], hidden: [3], decoys: [], tray: [8, 9], show: 'numerals', arcs: 'none', checking: 'on-request', ...task },
});
const jump = (task: Record<string, unknown>): PathConfig => configSchema.parse({
  theme: 'sunset', task: { mode: 'jump', from: 0, to: 10, target: 10, jumps: [2, 3], distinctSolutions: 1, ...task },
});
const has = (cfg: PathConfig, re: RegExp, level = env()) => expect(logic.lint(cfg, level).some((p) => re.test(p))).toBe(true);

describe('number-path lint: one broken fixture per rule', () => {
  it('a good fixture is clean', () => { expect(logic.lint(fill({}), env())).toEqual([]); expect(logic.lint(jump({}), env())).toEqual([]); });
  it('stones must be arithmetic with a non-zero step', () => {
    has(fill({ stones: [2, 4, 7, 8], tray: [8] }), /not an arithmetic row/);
    has(fill({ stones: [3, 3, 3, 3], tray: [3] }), /step is 0/);
  });
  it('the tray holds every missing number, as a multiset', () => {
    has(fill({ tray: [9] }), /does not hold every missing number/);
    has(fill({ stones: [2, 2, 2], hidden: [1, 2], tray: [2] }), /does not hold|step is 0/);
  });
  it('a decoy shows a wrong number and needs on-request checking', () => {
    has(fill({ hidden: [], decoys: [{ at: 1, shows: 4 }], tray: [4] }), /shows the right number/);
    has(fill({ hidden: [], decoys: [{ at: 1, shows: 5 }], tray: [4], checking: 'live' }), /decoys need on-request/, env({ ageBand: '3-6', grades: ['prescolar-5-6'] }));
  });
  it('stones exist, hidden stones are unique, something is missing', () => {
    has(fill({ hidden: [7] }), /stone 7 does not exist/);
    has(fill({ hidden: [3, 3], tray: [8, 8] }), /duplicate stones/);
    has(fill({ hidden: [] }), /nothing to fill/);
  });
  it('dots only up to ten', () => has(fill({ stones: [8, 9, 10, 11], tray: [11], show: 'dots' }), /dots only up to 10/));
  it('the range follows the most advanced grade', () => {
    has(fill({ stones: [9, 10, 11, 12], tray: [12] }), /above 10/, env({ ageBand: '3-6', grades: ['prescolar-5-6'], }));
    has(fill({ stones: [30, 31, 32, 33], tray: [33] }), /above 31/, env({ grades: ['clasa-pregatitoare'] }));
    has(fill({ stones: [100, 200, 300, 400], tray: [400] }), /above 100/);
    expect(logic.lint(fill({ stones: [100, 200, 300, 400], tray: [400] }), env({ grades: ['clasa-2'] }))).toEqual([]);
  });
  it('ages 3–6 check live with two visible stones before the first gap; ages 7–10 on request', () => {
    const young = env({ ageBand: '3-6', grades: ['prescolar-5-6'] });
    has(fill({ stones: [1, 2, 3, 4], hidden: [1], tray: [2] }), /checking is live/, young);
    has(fill({ stones: [1, 2, 3, 4], hidden: [1], tray: [2], checking: 'live' }), /two neighbouring visible stones/, young);
    has(fill({ checking: 'live' }), /checking is live/);
  });
  it('jump mode: the line, the jumps, the hops and the solutions', () => {
    has(jump({ target: 12 }), /from < target ≤ to/);
    has(jump({ to: 30, target: 30, jumps: [10, 15] }), /longer than 20/);
    has(jump({ jumps: [2, 2] }), /duplicate jump sizes/);
    has(jump({ jumps: [1, 2] }), /more than 8 hops/);
    has(jump({ jumps: [3, 4] }), /fewer solutions/);
    has(jump({ jumps: [2, 3], distinctSolutions: 2 }), /fewer solutions/);
    has(jump({}), /for ages 7–10/, env({ ageBand: '3-6', grades: ['prescolar-5-6'] }));
    has(jump({ to: 40, target: 40, from: 20, jumps: [5, 10] }), /above 31/, env({ grades: ['clasa-pregatitoare'] }));
  });
});

describe('describe in both languages', () => {
  it('jump mode before, after a found jump, and after the win', () => {
    const cfg = jump({});
    const s0 = logic.init(cfg);
    expect(logic.describe(s0, cfg, 'ro')).toBe('Țup este la 0, morcovul este la 10. Alege o săritură.');
    expect(logic.describe(s0, cfg, 'en')).toBe('Țup is at 0, the carrot is at 10. Choose a jump.');
    const won = logic.reduce(s0, { type: 'jump', size: 2 }, cfg).state;
    expect(logic.describe(won, cfg, 'ro')).toBe('Țup a ajuns la morcov sărind din 2 în 2.');
    expect(logic.describe(won, cfg, 'en')).toBe('Țup reached the carrot jumping by 2.');
  });
  it('fill mode before and after the crossing', () => {
    const cfg = fill({});
    expect(logic.describe(logic.init(cfg), cfg, 'ro')).toBe('Pietrele de la mal până la morcov: 2, 4, 6, gol.');
    let s = logic.init(cfg);
    for (const a of logic.solve(cfg).script) s = logic.reduce(s, a, cfg).state;
    expect(logic.describe(s, cfg, 'ro')).toBe('Țup a trecut pârâul pe pietrele 2, 4, 6, 8.');
    expect(logic.describe(s, cfg, 'en')).toBe('Țup crossed the brook on the stones 2, 4, 6, 8.');
  });
});
