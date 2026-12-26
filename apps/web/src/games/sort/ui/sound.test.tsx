import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { SortGame } from './SortGame';
import { SortSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = SortSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'lift', basket: 0, things: [0] }], ['lift']],
  [[{ type: 'putBack', basket: 0 }], ['back']],
  [[{ type: 'move', from: 0, to: 1, kind: 0, things: [0, 1], back: [] }], ['drop', expect.any(Number), 2, expect.any(Number), expect.any(Number)]],
  [[{ type: 'wrong', basket: 0 }], ['wrong']],
  [[{ type: 'reveal', basket: 0, thing: 0 }], ['reveal']],
  [[{ type: 'done', basket: 0, kind: 0 }], ['done', 0.06]],
  [[{ type: 'done', basket: 0, kind: 0 }, { type: 'sorted' }], ['sorted', 0.06]],
  [[{ type: 'undo', from: 0, to: 1, things: [0] }], ['undo', 1, expect.any(Number), expect.any(Number)]],
  [[{ type: 'hint', from: 0, to: 1 }], ['hint']],
  [[{ type: 'noWay' }], ['stuck']],
  [[{ type: 'stuck' }], ['stuck', 0.15]],
  [[{ type: 'dead' }], ['stuck']],
  [[{ type: 'rescue', steps: 3, fromStart: false }], ['undo', 3, 0.26, expect.any(Number)]],
  [[{ type: 'next', puzzle: 2 }], ['next']],
  [[{ type: 'win' }], ['win', 0]],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<SortGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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
  const sound = new SortSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ drop: [4, 3, 0.2], done: [0.1], sorted: [0.1], undo: [9], stuck: [0.1] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
