import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { TidyGame } from './TidyGame';
import { TidySound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = TidySound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'lift', id: 0 }], ['lift', expect.any(Boolean)]],
  [[{ type: 'down', id: 0 }], ['down', 0.18, expect.any(Boolean)]],
  [[{ type: 'sorted', id: 0, bin: 0, points: 5, streak: 2, golden: true, full: false }], ['right', 2, true, expect.any(String), 0.29, false]],
  [[{ type: 'wrong', id: 0, bin: 0, full: false, hint: false }], ['wrong', 0.1]],
  [[{ type: 'lap', id: 0 }], ['lap']],
  [[{ type: 'signs', round: 0, fresh: true }], ['flip']],
  [[{ type: 'deal', round: 0, shelf: true }], ['deal', true]],
  [[{ type: 'round', round: 0, clean: true, bonus: 5, last: true }]],
  [[{ type: 'won' }], ['win', 0.29]],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<TidyGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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
  const sound = new TidySound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ right: [12, true, 'pots', 0.3, true], shelve: [4, 'jars'], deal: [true] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
