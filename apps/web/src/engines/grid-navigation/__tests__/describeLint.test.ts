import logic from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import { messages } from '../logic/messages';
import { init, reduce } from '../logic/reducer';
import type { NavConfig } from '../schema';
import type { Command } from '../logic/types';

const c = (dir: Command['dir'], times = 1): Command => ({ dir, times }) as Command;
const ALL = [c('up'), c('down'), c('left'), c('right')];
const direct = (map: string[], extra: Partial<NavConfig['control']> = {}): NavConfig =>
  ({ theme: 'meadow-morning', map, control: { mode: 'direct', palette: ALL, slots: null, speakDirections: true, ...extra }, rules: { collectAllBeforeGoal: false } }) as NavConfig;
const program = (map: string[], slots: number | null, collectAll = false, palette = ALL): NavConfig =>
  ({ theme: 'forest-edge', map, control: { mode: 'program', palette, slots, speakDirections: false }, rules: { collectAllBeforeGoal: collectAll } }) as NavConfig;

describe('grid-navigation lint (doc 06 §3)', () => {
  it('accepts a sound direct and a sound program level', () => {
    expect(lint(direct(['S.G']))).toEqual([]);
    expect(lint(program(['S..G'], 3))).toEqual([]);
  });
  it('names each broken rule', () => {
    expect(lint(direct(['S.G', '..']))).toContain('rows of different lengths');
    expect(lint(direct(['SSG']))).toContain('not exactly one S');
    expect(lint(direct(['S..']))).toContain('not exactly one of G/H');
    expect(lint(direct(['SGH']))).toContain('not exactly one of G/H');
    expect(lint(program(['S.G'], null))).toContain('slots null in program mode');
    expect(lint(direct(['S.G'], { slots: 3 }))).toContain('slots set in direct mode');
    expect(lint(direct(['S.G'], { palette: [c('right'), c('right')] }))).toContain('duplicate palette entries');
    expect(lint(program(['S.H'], 3, true))).toContain('collectAllBeforeGoal true with no C');
    expect(lint(direct(['S.G'], { palette: [c('right', 2)] }))).toContain('times > 1 in direct mode');
  });
  it('flags a program level with fewer slots than its shortest solution', () => {
    expect(lint(program(['S..G'], 2))).toEqual(['slots (2) < minimum commands (3)']);
    expect(lint(program(['S..G'], 1, false, [c('right'), c('right', 3)]))).toEqual([]);
  });
});

describe('grid-navigation describe (doc 06 §4.5)', () => {
  it('direct mode: actor and goal, counted from 1, in both languages', () => {
    const cfg = direct(['G.', '.S']);
    expect(describeState(init(cfg), cfg, 'ro')).toBe('Țup este pe rândul 2, coloana 2. Morcovul este pe rândul 1, coloana 1.');
    expect(describeState(init(cfg), cfg, 'en')).toBe('Țup is in row 2, column 2. The carrot is in row 1, column 1.');
  });
  it('program mode: empty plan, a plan with repeats, carrots and the stopped arrow', () => {
    const cfg = program(['S#C', '..H'], 4, true, [...ALL, c('right', 2)]);
    const s0 = init(cfg);
    expect(describeState(s0, cfg, 'en')).toBe('Țup is in row 1, column 1. The burrow is in row 2, column 3. Carrots to collect: 1. The plan is empty. It has 4 places.');
    expect(describeState(s0, cfg, 'ro')).toContain('Vizuina este pe rândul 2, coloana 3. Morcovi de adunat: 1. Planul este gol. Are 4 locuri.');
    let s = reduce(s0, { type: 'append', command: c('right', 2) }, cfg).state;
    s = reduce(s, { type: 'append', command: c('down') }, cfg).state;
    expect(describeState(s, cfg, 'en')).toContain('The plan uses 2 of 4 places: right times 2, down.');
    expect(describeState(s, cfg, 'ro')).toContain('Planul are 2 din 4 locuri ocupate: dreapta ori 2, jos.');
    const ran = reduce(s, { type: 'run' }, cfg).state;
    expect(ran.lastRun?.failedIndex).toBe(0);
    expect(describeState(ran, cfg, 'en')).toMatch(/Țup stopped at arrow 1\.$/);
    expect(describeState(ran, cfg, 'ro')).toMatch(/Țup s-a oprit la săgeata 1\.$/);
  });
  it('program mode with no slots counts zero places', () => {
    const cfg = program(['S.G'], null);
    expect(describeState(init(cfg), cfg, 'en')).toContain('It has 0 places.');
  });
  it('every message table has the same keys and directions', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.ro).sort());
    expect(Object.keys(messages.en.dir)).toEqual(Object.keys(messages.ro.dir));
  });
});

describe('grid-navigation audio manifest', () => {
  it('speaks the palette directions in direct mode or when asked, once each', () => {
    const a = logic.audio(direct(['S.G'], { palette: [c('right'), c('left')] }));
    expect(a.voice).toEqual(['nav.dir.right', 'nav.dir.left', 'nav.bump', 'nav.not-there', 'nav.burrow-closed', 'nav.track-full']);
    const spoken = logic.audio({ ...program(['S..G'], 3, false, [c('right'), c('right', 2)]), control: { mode: 'program', palette: [c('right'), c('right', 2)], slots: 3, speakDirections: true } } as NavConfig);
    expect(spoken.voice.filter((v) => v.startsWith('nav.dir.'))).toEqual(['nav.dir.right']);
  });
  it('does not speak directions in a silent program level', () => {
    expect(logic.audio(program(['S..G'], 3)).voice.some((v) => v.startsWith('nav.dir.'))).toBe(false);
    expect(logic.audio(program(['S..G'], 3)).sfx).toContain('run');
  });
  it('anchor pattern accepts the documented anchors only', () => {
    for (const a of ['actor', 'goal', 'collectible:2', 'cell:1,3', 'slot:0', 'command:right', 'command:up*3']) expect(logic.anchorPattern.test(a)).toBe(true);
    for (const a of ['command:right*5', 'cell:1', 'tray']) expect(logic.anchorPattern.test(a)).toBe(false);
  });
});
