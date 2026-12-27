import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { BEES, COL, JAR, ROW, SWEEP } from '../engine/types';
import { laterComes } from '../come';
import { MatchGame } from './MatchGame';
import { MatchSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = MatchSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'swap' }], ['swap']],
  [[{ type: 'nope', a: 0, b: 1 }], ['nope']],
  [[{ type: 'clear', at: 0, points: 30, cascade: 1, count: 4 }], ['pick', 1, 4]],
  [[{ type: 'made', i: 0, special: 1 }], ['made']],
  [[{ type: 'blast', i: 0, fx: ROW, size: 0, turn: 0, at: 6, n: 0 }], ['line', 0.1, false, false]],
  [[{ type: 'blast', i: 0, fx: COL, size: 1, turn: 0, at: 12, n: 0 }], ['line', 0.2, true, true]],
  [[{ type: 'blast', i: 0, fx: JAR, size: 3, turn: 0, at: 6, n: 0 }], ['burst', 0.1, 3]],
  [[{ type: 'blast', i: 0, fx: BEES, size: 3, turn: 0, at: 6, n: 3 }], ['bees', 0.1, 3]],
  [[{ type: 'blast', i: 0, fx: SWEEP, size: 0, turn: 0, at: 6, n: 9 }], ['hive', 0.1, false]],
  [[{ type: 'blast', i: 0, fx: SWEEP, size: 0, turn: 0, at: 6, n: 40 }], ['hive', 0.1, true]],
  // (up to three are heard each; more are one wave from the second on, with one landing)
  [[6, 12, 20].map((at) => ({ type: 'blast', i: 0, fx: ROW, size: 0, turn: 0, at, n: 0 })), ['line', 0.1, false, false], ['line', 0.2, false, false], ['line', 20 / 60, false, false]],
  [[6, 30, 36, 42, 48].map((at) => ({ type: 'blast', i: 0, fx: at > 6 ? JAR : SWEEP, size: 1, turn: 0, at, n: 9 })), ['hive', 0.1, false], ['wave', 0.5, 0.3]],
  [[{ type: 'pair', i: 0, one: 1, two: 3 }], ['pair']],
  [[{ type: 'leaf', n: 1 }], ['leaf']],
  [[{ type: 'crate', i: 0 }], ['crate']],
  [[{ type: 'gold', i: 0 }], ['gold']],
  [[{ type: 'ladder', i: 0 }], ['ladder']],
  [[{ type: 'climb', a: 0, b: 1 }], ['climb']],
  [[{ type: 'feast' }], ['feast']],
  [[{ type: 'land' }], ['land']],
  [[{ type: 'goal', index: 0 }], ['goal']],
  [[{ type: 'moves', n: 1 }], ['moveBack']],
  [[{ type: 'low', left: 5 }]],
  [[{ type: 'low', left: 1 }], ['low', 1]],
  [[{ type: 'hint', helper: false }], ['hint']],
  [[{ type: 'shuffle' }], ['shuffle']],
  [[{ type: 'stage', stage: 1, what: 'leaves' }], ['stage']],
  [[{ type: 'chance' }], ['more']],
  [[{ type: 'bonus', left: 4, points: 10 }], ['bonus', 4]],
  [[{ type: 'won' }], ['win']],
  [[{ type: 'lost', cause: 'moves' }], ['lose']],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<MatchGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  // (each number of the countdown is a timer of its own, set once the last has shown)
  for (let i = 0; i < 10; i++) act(() => { vi.advanceTimersByTime(400); });
  for (const [events, ...want] of ROWS) {
    heard.length = 0;
    told.push(events);
    act(() => { vi.advanceTimersByTime(60); });
    expect(heard, JSON.stringify(events)).toEqual(want);
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('every cue is written with the band’s own things, none of them a bare tone, none before its time', async () => {
  const { tunes } = await laterComes;
  const sound = new MatchSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => {
    play('knock', o);
    // (each says something of its own: one that comes with the later file too)
    const things = vi.fn();
    write({ play: (...a: Parameters<typeof play>) => { things(); play(...a); }, tune: (...a: Parameters<typeof tune>) => { things(); tune(...a); } });
    expect(things).toHaveBeenCalled();
  } });
  expect(Object.keys(tunes).every((n) => n in own)).toBe(true);
  for (const n of cues(own)) sound[n]!(...(({ pick: [4, 5], bonus: [3], low: [1] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
