import { act, fireEvent, render, screen } from '@testing-library/react';
import { steer } from '../engine/game';
import type * as Engine from '../engine/game';
import { DuelTurn, type Duel, type Half } from '../../kit/duel';
import { HighwayGame } from './HighwayGame';

// what the board asks of the engine is read from the engine's own function
vi.mock('../engine/game', async (original) => {
  const real = await original<typeof Engine>();
  return { ...real, steer: vi.fn(real.steer) };
});

// jsdom has no 2D canvas: a stand-in for the picture says only where the car is, 150 px across a road of 40 px lanes
vi.mock('../render/renderer', () => ({
  HighwayRenderer: class {
    cell = 40;
    laneAt() { return 150; }
    nudge() {}
    setClear() {} setPalette() {} setConfig() {} resize() {} onEvents() {} draw() {} first() {}
    marks = { pass: () => false };
    meets() { return false; }
    ended() {}
  },
  roadTakesKeys: () => false,
}));

/** Time goes by in short steps, so that what each one changes on the screen is there for the next. */
const pass = (ms: number) => { for (let i = 0; i < ms; i += 50) act(() => { vi.advanceTimersByTime(50); }); };

/** A pad plugged in for one test: `down` presses keys of the standard layout (none: lets go), `pull` unplugs it. */
function plug() {
  let pad: { connected: boolean; axes: number[]; buttons: Array<{ pressed: boolean; value: number }> } | null = null;
  const down = (...keys: number[]) => { pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: keys.includes(i), value: keys.includes(i) ? 1 : 0 })) }; };
  down();
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  return {
    down,
    pull: () => { pad = null; window.dispatchEvent(new Event('gamepaddisconnected')); },
  };
}
afterEach(() => { Reflect.deleteProperty(navigator, 'getGamepads'); });
const [LEFT, RIGHT, START] = [14, 15, 9];

/** What was asked of the engine since the start. */
const asked = () => vi.mocked(steer).mock.calls.map((c) => c[1]);
const start = () => {
  render(<HighwayGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3200);
  vi.mocked(steer).mockClear();
};

beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

test('two thumbs that tap in turn, one down before the other is up, are two lanes', () => {
  start();
  const board = screen.getByRole('img', { name: /^The road/ }).parentElement!.querySelector('.touch-none')!;
  fireEvent.pointerDown(board, { pointerId: 1, clientX: 20 });
  fireEvent.pointerDown(board, { pointerId: 2, clientX: 300 });
  fireEvent.pointerUp(board, { pointerId: 1, clientX: 20 });
  fireEvent.pointerUp(board, { pointerId: 2, clientX: 300 });
  expect(asked()).toEqual([-1, 1]);
});

test('a flick is one lane however long, a finger that drags on slowly has two, and the way back needs no more than the first', () => {
  start();
  const board = screen.getByRole('img', { name: /^The road/ }).parentElement!.querySelector('.touch-none')!;
  const stroke = (ms: number, ...xs: number[]) => {
    vi.mocked(steer).mockClear();
    fireEvent.pointerDown(board, { pointerId: 1, clientX: xs[0] });
    for (const x of xs.slice(1)) { act(() => { vi.advanceTimersByTime(ms); }); fireEvent.pointerMove(board, { pointerId: 1, clientX: x }); }
    fireEvent.pointerUp(board, { pointerId: 1, clientX: xs.at(-1) });
    return asked();
  };
  expect(stroke(16, 100, 110, 120, 130, 140, 150, 160)).toEqual([1]);
  expect(stroke(16, 60, 100, 160, 220, 280)).toEqual([1]);
  expect(stroke(60, 100, 120, 140, 160, 180, 200)).toEqual([1, 1]);
  expect(stroke(16, 160, 140, 120, 140)).toEqual([-1, 1]);
});

test('a thumb that has rested on the road changes no lane as it lifts', () => {
  start();
  const board = screen.getByRole('img', { name: /^The road/ }).parentElement!.querySelector('.touch-none')!;
  fireEvent.pointerDown(board, { pointerId: 1, clientX: 300 });
  pass(900);
  fireEvent.pointerUp(board, { pointerId: 1, clientX: 301 });
  expect(asked()).toEqual([]);
});

test('a swipe that begins in the gap between the on-screen keys is one on the road', () => {
  const real = window.matchMedia;
  window.matchMedia = ((q: string) => ({ ...real(q), matches: q.includes('pointer: coarse') })) as typeof window.matchMedia;
  onTestFinished(() => { window.matchMedia = real; });
  start();
  const pad = document.querySelector('[data-touch-pad]')!;
  const board = document.querySelector('[data-board-box]')!;
  fireEvent.pointerDown(pad, { pointerId: 1, clientX: 100 });
  fireEvent.pointerMove(board, { pointerId: 1, clientX: 130 });
  expect(asked()).toEqual([1]);
});

test('a gamepad: the cross changes lane, one lane a push; start pauses', () => {
  const pad = plug();
  start();
  pad.down(RIGHT);
  pass(300);
  pad.down();
  pass(50);
  pad.down(LEFT);
  pass(50);
  expect(asked()).toEqual([1, -1]);
  pad.down(START);
  pass(50);
  expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
});

test('where two play at once: only this child’s keys, its place told after every step, and whoever runs into a car drives on', () => {
  const told: number[][] = [];
  const half = { side: 'left', friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (n: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null, mine: (e: KeyboardEvent) => e.code === 'KeyD', step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: (s: unknown) => s } as unknown as Half;
  let begin = () => {};
  const duel: Duel = { ready: (go) => { begin = go; }, how: null, bar: null, half };
  const onFinish = vi.fn();
  render(<DuelTurn.Provider value={duel}><HighwayGame mode="endless" difficulty="turbo" seed={5} boosts={['slow', 'shield']} locale="en" onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
  act(() => begin());
  pass(3200);
  vi.mocked(steer).mockClear();
  fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
  expect(asked()).toEqual([]);
  fireEvent.keyDown(window, { key: 'd', code: 'KeyD' });
  expect(asked()).toEqual([1]);
  pass(30_000);
  expect(onFinish).not.toHaveBeenCalled();
  expect(told.length).toBeGreaterThan(1500);
  // (how far along: as far as the run without slow-motion goes, though it was asked for)
  expect(told.at(-1)![0]! / told.length).toBeGreaterThan(0.1417);
});
