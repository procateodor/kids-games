import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { QuizGame, readyBank } from './QuizGame';
import { QuizSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = QuizSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'answered', right: true, option: 0, points: 10, streak: 1 }], ['right', 1]],
  [[{ type: 'answered', right: true, option: 0, points: 10, streak: 2 }], ['right', 2], ['streak']],
  [[{ type: 'answered', right: false, option: 0, points: 0, streak: 0 }], ['almost']],
  [[{ type: 'spared', option: 0, spark: true }], ['sparkUsed']],
  [[{ type: 'spared', option: 0 }], ['almost']],
  [[{ type: 'spark' }], ['spark']],
  [[{ type: 'golden' }], ['golden']],
  [[{ type: 'goldenAnswered', right: true, points: 10 }], ['known']],
  [[{ type: 'goldenAnswered', right: false, points: 0 }], ['almost']],
  [[{ type: 'half' }], ['lifeline']],
  [[{ type: 'asked' }], ['lifeline']],
  [[{ type: 'hint', option: 0 }], ['hint']],
  [[{ type: 'question', index: 0 }], ['turn']],
  [[{ type: 'review', missed: 1 }]],
  [[{ type: 'won', perfect: true }], ['won', true]],
  [[{ type: 'lost' }], ['again']],
];

test('each event asks for its own cue', async () => {
  await readyBank('ro');
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<QuizGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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

test('every cue is written with the band’s own things, none of them a bare tone, none before its time', () => {
  const sound = new QuizSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ right: [4], won: [true] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
