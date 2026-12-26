import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { SnapGame } from './SnapGame';
import { SnapSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = SnapSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill|say)$/.test(n));

vi.mock('../render/packs', async (real) => ({ ...(await real<object>()), artHere: () => true }));
const KIND = expect.any(String);
// (what is heard now and then is fetched after the game)
beforeAll(async () => { await import('./rare'); });
/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'enter', index: 0 }], ['come']],
  [[{ type: 'eye', at: 0 }], ['eye']],
  [[{ type: 'picked', wished: true }], ['picked', true]],
  [[{ type: 'wave', wave: 2 }], ['table']],
  [[{ type: 'creak', level: 0.4 }], ['creak', KIND, 0.4]],
  [[{ type: 'warn', rule: 'plain' }], ['warn', KIND]],
  [[{ type: 'mark' }], ['mark']],
  [[{ type: 'light' }], ['light']],
  [[{ type: 'wear', n: 1, of: 3, side: 1 }], ['wear', 1, KIND]],
  [[{ type: 'notyet' }], ['notyet']],
  [[{ type: 'slip', kind: 'swing', left: 2, spoiled: false, spare: false }], ['slip', KIND, true]],
  [[{ type: 'snap', at: 0, clean: true, streak: 2, points: 9, bend: 1, pace: 1, side: 1, first: true }], ['snap', KIND, true, 2, undefined]],
  [[{ type: 'won' }], ['win']],
  [[{ type: 'lost', cause: 'slips' }], ['lose']],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<SnapGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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
  const sound = new SnapSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ creak: ['creanga', 1], snap: ['creanga', true, 3, true], rest: ['turture'], bite: [2], stick: [2, 'morcov'], wear: [2, 'nuia'], warn: ['creanga'], picked: [true], slip: ['creanga', false] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
