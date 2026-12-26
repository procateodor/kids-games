import { act, fireEvent, render, screen } from '@testing-library/react';
import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '../../kit/sound';
import { CareGame } from './CareGame';
import { CareSound } from './sound';

/** What the engine tells at its next steps, in place of a run of its own. */
const { told } = vi.hoisted(() => ({ told: [] as object[][] }));
vi.mock('../engine/game', async (real) => ({ ...(await real<object>()), tick: () => told.shift() ?? [] }));

type Any = Record<string, (...a: unknown[]) => void>;
const own = CareSound.prototype as unknown as Any, shared = GameSound.prototype as unknown as Any;
const cues = (p: object) => Object.getOwnPropertyNames(p).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|cue|setStill)$/.test(n));

/** Every event, and the cue it asks for. */
const ROWS: [events: object[], ...heard: unknown[][]][] = [
  [[{ type: 'arrive', who: 'tup', party: false, index: 0, spots: 3, what: null }], ['arrive', expect.any(Number)]],
  [[{ type: 'tool', tool: 'towel', auto: false }], ['pick', 'towel']],
  [[{ type: 'work', tool: 'shower' }], ['work', 'shower']],
  [[{ type: 'stage', i: 0, x: 0, y: 0, kind: 'mud', to: 1, done: false, points: 1, combo: 2 }], ['stage', 2, expect.any(Boolean)]],
  [[{ type: 'stage', i: 0, x: 0, y: 0, kind: 'mud', to: 3, done: true, points: 1, combo: 4 }], ['clean', 4]],
  [[{ type: 'reveal', count: 2 }], ['reveal']],
  [[{ type: 'nope', tool: 'sponge', need: 'towel' }], ['nope', expect.any(String)]],
  [[{ type: 'elsewhere', tool: 'sponge' }], ['here']],
  [[{ type: 'under', x: 0, y: 0 }], ['reveal']],
  [[{ type: 'crumbs', count: 2 }], ['reveal']],
  [[{ type: 'ask', who: 'mimi', food: 'berry' }], ['ask', 'mimi']],
  [[{ type: 'fed', i: 0, food: 'acorn', points: 1, next: null }], ['munch', 'acorn', 0.34]],
  [[{ type: 'refuse', i: 0, food: 'acorn', want: 'berry' }], ['nope', expect.any(String)]],
  [[{ type: 'friend', who: 'oac', bonus: 0, last: true }], ['friend', 'oac', 0]],
  [[{ type: 'friend', who: 'oac', bonus: 0, last: false }], ['friend', 'oac', expect.any(Number)]],
  [[{ type: 'pop', x: 0, y: 0, points: 1, gem: true }], ['pop', true]],
  [[{ type: 'sunset' }], ['sunset']],
  [[{ type: 'won' }], ['win']],
];

test('each event asks for its own cue', () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  const heard: unknown[][] = [];
  for (const p of [shared, own]) for (const n of cues(p)) vi.spyOn(p, n).mockImplementation((...a) => { heard.push([n, ...a]); });
  render(<CareGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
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
  const sound = new CareSound(() => 1) as unknown as Any, tone = vi.fn();
  const play = (name: string, o: Record<string, unknown> = {}) => {
    expect(name in SOUNDS || name in CUES, name).toBe(true);
    for (const v of Object.values(o)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(Number(o.delay ?? 0)).toBeGreaterThanOrEqual(0);
  };
  const tune = (name: string, _: unknown, o?: Record<string, unknown>) => play(name, o);
  Object.assign(sound, { tone, play, tune, cue: (_: string, write: (b: object) => void, o?: Record<string, unknown>) => { play('knock', o); write({ play, tune }); } });
  for (const n of cues(own)) sound[n]!(...(({ arrive: [0.7], stage: [3, true], clean: [12], work: ['brush'], friend: ['mimi', 1.2], pop: [true] } as Record<string, unknown[]>)[n] ?? []));
  expect(tone).not.toHaveBeenCalled();
});

test('a long rub steps back so the ear rests, and is whole again after a pause', () => {
  let now = 9000;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
  const sound = new CareSound(() => 1), strong: number[] = [];
  Object.assign(sound, { cue: (_: string, __: unknown, o: { strong: number }) => { strong.push(o.strong); } });
  for (let i = 0; i < 24; i++) { sound.work('sponge'); now += 100; }
  expect(new Set(strong.slice(0, 16))).toEqual(new Set([strong[0]]));
  for (let i = 17; i < 21; i++) expect(strong[i]).toBeLessThan(strong[i - 1]!);
  expect(strong[23]).toBeCloseTo(-0.3);
  now += 400; sound.work('sponge');
  expect(strong[24]).toBe(strong[0]);
  clock.mockRestore(); sound.dispose();
});
