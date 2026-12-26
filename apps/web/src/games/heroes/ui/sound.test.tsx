import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { HeroesGame } from './HeroesGame';
import { HeroesSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = HeroesSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'go' }], ['go']],
  [[{ type: 'move', from: 0, to: 1, x: 0, y: 0, tx: 0, ty: 0, fam: 0, role: 'toss' }], ['move', 'toss']],
  [[{ type: 'ready', slot: 0, hero: 'tup' }], ['ready']],
  [[{ type: 'special', slot: 0, hero: 'tup', x: 0, y: 0, fam: 0, weak: false }], ['special', 'cheer']],
  [[{ type: 'special', slot: 0, hero: 'tup', x: 0, y: 0, fam: 0, weak: true }], ['weak']],
  [[{ type: 'tell', boss: -1, grump: 'mof', id: 1, pattern: 0, great: false, x: 0, y: 0 }], ['tell']],
  [[{ type: 'hush', boss: -1, grump: 'mof', x: 0, y: 0 }], ['hush']],
  [[{ type: 'caught', slot: 0, hero: 'tup', x: 0, y: 0, how: 'stop' }], ['caught']],
  [[{ type: 'gone', id: 1, x: 0, y: 0, grump: 'mof', boss: -1, fam: 0, points: 5 }], ['giggle', false]],
  [[{ type: 'rest', slot: 0, hero: 'tup', x: 0, y: 0 }], ['yawn']],
  [[{ type: 'wake', slot: 0, hero: 'tup', x: 0, y: 0 }], ['up']],
  [[{ type: 'floor', floor: 1, rest: false }], ['floor']],
  [[{ type: 'clear' }], ['win']],
  [[{ type: 'lost', cause: 'time' }], ['lose']],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<HeroesGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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
  const sound = new HeroesSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ move: ['toss'], special: ['trick'], giggle: [true], toggle: [true] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
