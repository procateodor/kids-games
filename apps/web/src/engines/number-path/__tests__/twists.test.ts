import logic, { spokenNumbers } from '../logic';
import { blockedBy, dirOf, gapLabels, jumpLabel, landings, ruleBreak, solutionsOf } from '../logic/path';
import { configSchema, type JumpTask, type PathConfig } from '../schema';
import type { FillState, JumpState, PathAction } from '../logic/types';
import type { LevelEnvelope } from '@/engine-kit/types';

/* The D-120 twists: the sleepy frog, jumping back down the line, growing and doubling rows, and a second decoy. */
const env = (o: Partial<LevelEnvelope> = {}) => ({ ageBand: '7-10', grades: ['clasa-2'], ...o }) as LevelEnvelope;
const jump = (task: Record<string, unknown>): PathConfig => configSchema.parse({
  theme: 'sunset', task: { mode: 'jump', from: 0, to: 12, target: 12, jumps: [2, 3, 4], distinctSolutions: 1, ...task },
});
const fill = (task: Record<string, unknown>): PathConfig => configSchema.parse({
  theme: 'meadow-morning',
  task: { mode: 'fill', stones: [1, 2, 4, 7, 11], rule: 'growing', hidden: [3, 4], decoys: [], tray: [7, 11, 10], show: 'numerals', arcs: 'after-fill', checking: 'on-request', ...task },
});
const types = (r: { events: Array<{ type: string }> }) => r.events.map((e) => e.type);
const run = (cfg: PathConfig, actions: PathAction[]) => actions.reduce((s, a) => logic.reduce(s, a, cfg).state, logic.init(cfg));
const lintHas = (cfg: PathConfig, re: RegExp, level = env()) => expect(logic.lint(cfg, level).some((p) => re.test(p))).toBe(true);
const task = (cfg: PathConfig) => cfg.task as JumpTask;

describe('the sleepy frog (jump mode)', () => {
  const cfg = jump({ frog: 6 });
  it('a jump through the frog stops on the stone before it; the frog wakes; Țup hops home; nothing is lost', () => {
    const r = logic.reduce(logic.init(cfg), { type: 'jump', size: 2 }, cfg);
    expect(types(r)).toEqual(['sir/start', 'sir/hop', 'sir/hop', 'sir/frog', 'feedback/retry', 'sir/return']);
    expect(r.events.find((e) => e.type === 'sir/frog')).toMatchObject({ at: 6, from: 4 });
    expect(r.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ reason: 'frog', voice: 'sir.frog' });
    expect((r.state as JumpState).last).toEqual({ size: 2, landed: [2, 4], outcome: 'frog' });
    expect(r.state.status).toBe('playing');
    expect(r.counts).toEqual({ runs: 1 });
  });
  it('a first hop onto the frog stops on the bank', () => {
    const c = jump({ frog: 3, jumps: [3, 4] });
    const r = logic.reduce(logic.init(c), { type: 'jump', size: 3 }, c);
    expect(r.events.find((e) => e.type === 'sir/frog')).toMatchObject({ at: 3, from: 0 });
    expect(logic.describe(r.state, c, 'ro')).toContain('Din 3 în 3, Țup a sărit pe 0.');
  });
  it('the jump that skips the frog wins; the solver and the facts know it', () => {
    expect(landings(task(cfg), 4)).toEqual({ landed: [4, 8, 12], reached: true, next: 16, frog: false });
    expect(solutionsOf(task(cfg))).toEqual([4]);
    expect(blockedBy(task(cfg))).toEqual([2, 3]);
    const solved = logic.solve(cfg);
    expect(solved.facts).toEqual({ solutions: [4], hops: { 2: 2, 3: 1, 4: 3 } });
    expect(run(cfg, solved.script).status).toBe('won');
  });
  it('describe names the frog, and says it woke', () => {
    const s0 = logic.init(cfg);
    expect(logic.describe(s0, cfg, 'ro')).toBe('Țup este la 0, morcovul este la 12. Alege o săritură. O broască doarme pe piatra 6.');
    expect(logic.describe(s0, cfg, 'en')).toBe('Țup is at 0, the carrot is at 12. Choose a jump. A sleepy frog sits on stone 6.');
    const s = run(cfg, [{ type: 'jump', size: 3 }]);
    expect(logic.describe(s, cfg, 'ro')).toContain('Broasca de pe 6 s-a trezit, așa că Țup s-a oprit înainte.');
    expect(logic.describe(s, cfg, 'en')).toContain('The frog on 6 woke up, so Țup stopped just before it.');
  });
  it('audio asks for the frog line only when there is a frog', () => {
    expect(logic.audio(cfg).voice).toContain('sir.frog');
    expect(logic.audio(jump({})).voice).not.toContain('sir.frog');
  });
  it('lint: the frog sits between Țup and the carrot and blocks a jump that would reach it', () => {
    expect(logic.lint(cfg, env())).toEqual([]);
    lintHas(jump({ frog: 12 }), /not between/);
    lintHas(jump({ frog: 0 }), /not between/);
    lintHas(jump({ frog: 5 }), /blocks no jump/);
    lintHas(jump({ frog: 6, jumps: [2, 3] }), /fewer solutions/);
  });
});

describe('jumping back (a line that counts down)', () => {
  const cfg = jump({ from: 20, to: 0, target: 0, jumps: [3, 4, 5], distinctSolutions: 2 });
  it('Țup jumps down from 20 and must land exactly on 0', () => {
    expect(dirOf(task(cfg))).toBe(-1);
    expect(landings(task(cfg), 4)).toEqual({ landed: [16, 12, 8, 4, 0], reached: true, next: -4, frog: false });
    expect(landings(task(cfg), 3)).toMatchObject({ landed: [17, 14, 11, 8, 5, 2], reached: false, next: -1 });
    const r = logic.reduce(logic.init(cfg), { type: 'jump', size: 3 }, cfg);
    expect(r.events.find((e) => e.type === 'sir/overshoot')).toMatchObject({ at: 2, next: -1 });
    expect(logic.describe(r.state, cfg, 'ro')).toContain('Înapoi din 3 în 3, Țup a sărit pe 17, 14, 11, 8, 5, 2.');
    expect(logic.describe(r.state, cfg, 'en')).toContain('Jumping back by 3, Țup landed on');
    const s = run(cfg, logic.solve(cfg).script);
    expect(s.status).toBe('won');
    expect(logic.solve(cfg).facts).toEqual({ solutions: [4, 5], hops: { 3: 6, 4: 5, 5: 4 } });
  });
  it('a target in the middle of a down line, with a frog on the way', () => {
    const c = jump({ from: 30, to: 10, target: 18, jumps: [2, 3, 4], frog: 24 });
    expect(logic.lint(c, env())).toEqual([]);
    expect(solutionsOf(task(c))).toEqual([4]);
    expect(blockedBy(task(c))).toEqual([2, 3]);
  });
  it('the buttons and chips say „−3”; an up line „+3”', () => {
    expect(jumpLabel(task(cfg), 3)).toBe('−3');
    expect(jumpLabel(task(jump({})), 3)).toBe('+3');
  });
  it('spoken numbers are the landings going down', () => {
    expect(spokenNumbers(cfg)).toEqual([0, 2, 4, 5, 8, 10, 11, 12, 14, 15, 16, 17]);
  });
  it('lint: the target lies between from and to in the line’s direction; the range and the span use both ends', () => {
    expect(logic.lint(cfg, env())).toEqual([]);
    lintHas(jump({ from: 20, to: 0, target: 24, jumps: [2, 4] }), /from < target ≤ to/);
    lintHas(jump({ from: 40, to: 10, target: 10, jumps: [10, 15] }), /longer than 20/);
    lintHas(jump({ from: 40, to: 20, target: 20, jumps: [5, 10] }), /above 31/, env({ grades: ['clasa-pregatitoare'] }));
    lintHas(jump({ from: 12, to: 0, target: 0, jumps: [3, 13] }), /longer than the whole line/);
  });
});

describe('growing and doubling rows (fill mode)', () => {
  it('ruleBreak checks each rule', () => {
    expect(ruleBreak([1, 2, 4, 7, 11], 'growing')).toBeNull();
    expect(ruleBreak([1, 2, 4, 8], 'growing')).toMatch(/not a growing row/);
    expect(ruleBreak([5, 5, 6], 'growing')).toMatch(/not a growing row/);
    expect(ruleBreak([3, 6, 12, 24], 'double')).toBeNull();
    expect(ruleBreak([0, 0, 0], 'double')).toMatch(/not a doubling row/);
    expect(ruleBreak([3, 6, 9], 'double')).toMatch(/not a doubling row/);
    expect(ruleBreak([2, 4, 6], 'step')).toBeNull();
  });
  it('the arcs carry each gap: the growing steps, or „×2”; a plain row its step', () => {
    const g = fill({});
    expect(gapLabels(g.task as never)).toEqual(['+1', '+2', '+3', '+4']);
    const d = fill({ stones: [3, 6, 12, 24, 48], rule: 'double', hidden: [4], tray: [48, 36] });
    expect(gapLabels(d.task as never)).toEqual(['×2', '×2', '×2', '×2']);
    const down = fill({ stones: [9, 6, 3], rule: undefined, hidden: [2], tray: [3] });
    expect(gapLabels(down.task as never)).toEqual(['−3', '−3']);
  });
  it('the solver solves a growing row; the facts name the rule instead of a step', () => {
    const cfg = fill({});
    const solved = logic.solve(cfg);
    expect(solved.facts).toEqual({ rule: 'growing', answers: [7, 11] });
    const s = run(cfg, solved.script);
    expect(s.status).toBe('won');
    expect(logic.describe(s, cfg, 'ro')).toBe('Țup a trecut pârâul pe pietrele 1, 2, 4, 7, 11. Fiecare săritură este cu unu mai mare.');
    const d = fill({ stones: [3, 6, 12, 24, 48], rule: 'double', hidden: [4], tray: [48, 36] });
    const sd = run(d, logic.solve(d).script);
    expect(logic.describe(sd, d, 'en')).toBe('Țup crossed the brook on the stones 3, 6, 12, 24, 48. Each stone is double the one before.');
  });
  it('a wrong guess on a growing row (the plain step) is marked like any wrong stone', () => {
    const cfg = fill({});
    const s = run(cfg, [{ type: 'place', tile: 2, at: 3 }, { type: 'place', tile: 1, at: 4 }]);
    const r = logic.reduce(s, { type: 'check' }, cfg);
    expect((r.state as FillState).mark).toBe(3);
  });
  it('lint: the row follows its rule; growing and doubling rows are for ages 7–10', () => {
    expect(logic.lint(fill({}), env())).toEqual([]);
    lintHas(fill({ stones: [1, 2, 4, 8, 16] }), /not a growing row/);
    lintHas(fill({ stones: [1, 2, 4, 7, 11], rule: 'double' }), /not a doubling row/);
    lintHas(fill({ stones: [1, 2, 4, 7], hidden: [3], tray: [7], checking: 'live' }), /for ages 7–10/, env({ ageBand: '3-6', grades: ['prescolar-5-6'] }));
  });
});

describe('two decoys', () => {
  const cfg = fill({ stones: [5, 10, 15, 20, 25, 30], rule: undefined, hidden: [5], decoys: [{ at: 2, shows: 14 }, { at: 3, shows: 25 }], tray: [15, 20, 30, 35] });
  it('„Sari!” stops at the first decoy; with both fixed and the gap filled the row wins', () => {
    expect(logic.lint(cfg, env())).toEqual([]);
    const s1 = run(cfg, [{ type: 'place', tile: 2, at: 5 }]);
    const r = logic.reduce(s1, { type: 'check' }, cfg);
    expect((r.state as FillState).mark).toBe(2);
    expect(r.events.find((e) => e.type === 'feedback/retry')).toMatchObject({ voice: 'sir.wrong-stone' });
    const s2 = run(cfg, [{ type: 'place', tile: 2, at: 5 }, { type: 'place', tile: 0, at: 2 }]);
    expect((logic.reduce(s2, { type: 'check' }, cfg).state as FillState).mark).toBe(3);
    expect(run(cfg, logic.solve(cfg).script).status).toBe('won');
    expect(logic.solve(cfg).facts).toEqual({ step: 5, answers: [15, 20, 30] });
  });
  it('lint: two decoys cannot share a stone', () => {
    lintHas(fill({ stones: [5, 10, 15, 20], rule: undefined, hidden: [], decoys: [{ at: 2, shows: 14 }, { at: 2, shows: 16 }], tray: [15] }), /two on one stone/);
  });
});
