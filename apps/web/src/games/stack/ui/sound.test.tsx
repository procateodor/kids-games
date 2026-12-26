import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { StackGame } from './StackGame';
import { StackSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = StackSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

const LAND = { type: 'land', floor: 4, x: 5, w: 3, cut: 0, perfect: false, streak: 0, points: 10, kind: 'plain', left: 2 };
/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'drop' }], ['let']],
  [[{ ...LAND, cut: 0 }], ['land', false, 4]],
  [[{ ...LAND, cut: 0.4 }], ['land', true, 4]],
  [[{ ...LAND, perfect: true, streak: 3, grew: true }], ['perfect', 3], ['grow']],
  [[{ ...LAND, star: true }], ['land', false, 4], ['star']],
  [[{ ...LAND, magnet: true }], ['land', false, 4], ['power', 'magnet']],
  [[{ ...LAND, kind: 'gift' }], ['land', false, 4], ['gift']],
  [[{ ...LAND, fresh: true }], ['land', false, 4], ['plank']],
  [[{ type: 'miss', x: 0, side: 1, left: 2, spare: false }], ['miss', expect.any(Number)]],
  [[{ type: 'caught', x: 0 }], ['caught']],
  [[{ type: 'topple', count: 4, dir: 1, left: 1, spare: false }], ['topple', 4, expect.any(Number)]],
  [[{ type: 'marker', floor: 5 }], ['marker']],
  [[{ type: 'milestone', floor: 10, bonus: 5 }], ['landing']],
  [[{ type: 'feast' }], ['feast']],
  [[{ ...LAND, kind: 'gift' }, { type: 'milestone', floor: 10, bonus: 5 }], ['land', false, 4], ['landing']],
  [[{ ...LAND, kind: 'gift' }, { type: 'milestone', floor: 20, bonus: 5 }, { type: 'feast' }], ['land', false, 4], ['feast']],
  [[{ type: 'gust', dir: 1, blowing: true }], ['gust', true]],
  [[{ type: 'won' }], ['win']],
  [[{ type: 'lost', cause: 'slips' }], ['lose']],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<StackGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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
  const sound = new StackSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ land: [true, 7], perfect: [12], topple: [9, 0.4], gust: [true], miss: [0.5] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
