import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { BlocksGame } from './BlocksGame';
import { BlocksSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), place: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = BlocksSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'plant', slot: 0, shape: 0, x: 0, y: 0, points: 1 }], ['plant', expect.any(Number)]],
  [[{ type: 'pick', rows: 1, cols: 1, beds: 2, cells: [], points: 9, chain: 1, weeds: 0, waves: [257] }], ['pick', 2, 1]],
  // (a sunflower turns: the patch's own bed is heard, then what is sown)
  [[{ type: 'pick', rows: 1, cols: 1, beds: 2, cells: [{ x: 0, y: 0, cell: 9 }], points: 9, chain: 1, weeds: 0, waves: [1, 257] }], ['pick', 1, 1], ['sow', 1, 0.17, 0.33, 0.64]],
  [[{ type: 'sun', x: 0, y: 0 }], ['grow', 0.3]],
  [[{ type: 'dew', x: 0, y: 0 }], ['dew', 0.4]],
  [[{ type: 'dewPicked', x: 0, y: 0 }], ['can', 0.32]],
  [[{ type: 'water', x: 0, y: 0, cells: [], points: 0, weeds: 0 }], ['water']],
  [[{ type: 'sweep', points: 50 }], ['sweep', 0.26]],
  [[{ type: 'deal' }], ['deal', 0.12]],
  [[{ type: 'rescue', kind: 'clearing', row: 0, cells: [], weeds: 0 }], ['rescue']],
  [[{ type: 'chainEnd' }]],
  [[{ type: 'win' }], ['win', 0.1]],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<BlocksGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  // (each number of the countdown is a timer of its own, set once the last has shown)
  for (let i = 0; i < 10; i++) act(() => { vi.advanceTimersByTime(400); });
  for (const [events, ...want] of ROWS) {
    // (a patch taken and planted by the keys: what came of it is told at the next step)
    for (const key of ['1', 'Enter']) fireEvent.keyDown(window, { key });
    heard.length = 0;
    told.push(events);
    act(() => { vi.advanceTimersByTime(60); });
    expect(heard, JSON.stringify(events)).toEqual(want);
  }
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('every cue is written with the band’s own things, none of them a bare tone, none before its time', () => {
  const sound = new BlocksSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ plant: [9], pick: [3, 4], deal: [0.4], sow: [3, 0.17, 0.33, 0.64] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
