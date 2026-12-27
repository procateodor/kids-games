import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { WordsGame } from './WordsGame';
import { WordsSound } from './sound';
import { fetchTable } from './table';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = WordsSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'pick', id: 0, n: 2 }], ['letter', 2]],
  [[{ type: 'back', n: 1 }], ['back', 1]],
  [[{ type: 'far', id: 0 }], ['far']],
  [[{ type: 'found', word: 'arc', ids: [], slot: 0, points: 3, gold: false }], ['found', 3]],
  [[{ type: 'land', cell: 0, n: 1, last: false }], ['land', 1]],
  [[{ type: 'whole', slot: 0, word: 'arc', free: false }], ['whole']],
  [[{ type: 'jar', word: 'arc', ids: [], points: 3 }], ['jar', 3, 0.5]],
  [[{ type: 'tell', slot: 0, first: '' }], ['point']],
  [[{ type: 'nearer', by: 1 }], ['nearer']],
  [[{ type: 'feast' }], ['feast']],
  [[{ type: 'again', word: 'arc', ids: [], slot: 0 }], ['again']],
  [[{ type: 'no', ids: [], cost: false }], ['no']],
  [[{ type: 'golden', id: 0, n: 5 }], ['golden', 5 * 0.083 + 0.63]],
  [[{ type: 'pop', id: 0, n: 2, of: 5, ch: 'a', gold: false, x: 0, y: 0 }], ['pop', 2]],
  [[{ type: 'hit', id: 0, force: 5 }, { type: 'hit', id: 1, force: 9 }], ['hit', 9, expect.any(Number)]],
  [[{ type: 'hit', id: 0, force: 1 }]],
  [[{ type: 'joker', id: 0 }], ['joker']],
  [[{ type: 'became', id: 0, ch: 'a' }], ['became']],
  [[{ type: 'wish', word: 'arc' }], ['wish']],
  [[{ type: 'wish', word: null }]],
  [[{ type: 'granted', word: 'arc', letters: 3 }], ['granted']],
  [[{ type: 'shuffle' }], ['shuffle']],
  [[{ type: 'point', ids: [], slot: -1, asked: false }], ['point']],
  [[{ type: 'last' }], ['last']],
  [[{ type: 'won' }], ['win']],
  [[{ type: 'lost' }], ['lose']],
];

test('each event asks for its own cue', async () => {
  await fetchTable('ro');
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<WordsGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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

test('the reader hears where the golden stone comes from, in the word’s own line (another so soon would not be read)', async () => {
  await fetchTable('ro');
  vi.useFakeTimers();
  render(<WordsGame mode="endless" difficulty="classic" locale="ro" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  for (let i = 0; i < 10; i++) act(() => { vi.advanceTimersByTime(400); });
  const long = { type: 'found', word: 'carte', ids: [], slot: -1, points: 100, gold: false };
  for (const more of [[], [{ type: 'golden', id: 0, n: 5 }]]) {
    told.push([long, ...more]);
    act(() => { vi.advanceTimersByTime(60); });
    expect(screen.queryAllByText(/CARTE! 100 de puncte.*piatră aurie/)).toHaveLength(more.length);
  }
  vi.useRealTimers();
});

test('every cue is written with the band’s own things, none of them a bare tone, none before its time', () => {
  const sound = new WordsSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ letter: [3], back: [2], found: [4], land: [2], pop: [3], hit: [8, 1e6], jar: [7, 0.5, true], whole: [0.4] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});
