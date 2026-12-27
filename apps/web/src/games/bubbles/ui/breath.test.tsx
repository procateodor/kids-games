import { act, fireEvent, render, screen } from '@testing-library/react';
import { laterComes } from '../come';
import type * as Engine from '../engine/game';
import { BREATH } from '../engine/game';
import type { GameState } from '../engine/types';
import { BubblesRenderer } from '../render/renderer';
import { STRINGS } from '../strings';
import { BubblesGame } from './BubblesGame';

/** The long breath by the keys and in words (D-283): the real game, with two of them on the leaf from the start. */
const run: { s: GameState | null } = { s: null };
vi.mock('../engine/game', async (real) => {
  const engine = await real<typeof Engine>();
  return { ...engine, createGame: (...a: Parameters<typeof engine.createGame>) => { run.s = engine.createGame(...a); if (run.s.cfg.breathAt) run.s.breaths = 2; return run.s; } };
});
beforeEach(() => { HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext; });
afterEach(() => { vi.useRealTimers(); });
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };

test('E takes it, B (the key of the other games that keep something) joins the second, Space blows them; the board and the reader say so', () => {
  vi.useFakeTimers();
  render(<BubblesGame mode="adventure" levelId="u1-8" locale="ro" onExit={() => {}} onFinish={() => {}} />);
  expect(screen.getByRole('img', { name: /Sufluri lungi: 2, cu tasta E\./ })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  wait(4000);
  const shots = run.s!.shotsLeft;
  fireEvent.keyDown(window, { key: 'e' });
  wait(250);
  expect(run.s!.loaded).toBe(1);
  expect(screen.getByText(/^Suflul lung e gata: ar lua \d+ (de )?bule\. Țintește și suflă\.$/)).toBeInTheDocument();
  fireEvent.keyDown(window, { key: 'e' });
  wait(250);
  expect(run.s!.loaded).toBe(1);
  wait(250);
  fireEvent.keyDown(window, { key: 'b' });
  wait(250);
  expect(screen.getByText(/^Două sufluri s-au unit într-unul mare/)).toBeInTheDocument();
  fireEvent.keyDown(window, { key: ' ' });
  wait(2000);
  expect(screen.getByText(/^Suflul lung a luat \d+/)).toBeInTheDocument();
  expect([run.s!.breaths, run.s!.loaded, run.s!.shotsLeft, run.s!.fired]).toEqual([0, 0, shots, 0]);
});

test('the start card shows it in pictures from the last level of unit 1 on, and in endless; not before', async () => {
  await act(async () => { await laterComes; });
  let [lesson, first] = [false, ''];
  const card = async (props: Partial<Parameters<typeof BubblesGame>[0]>) => {
    const { unmount } = render(<BubblesGame mode="adventure" locale="en" onExit={() => {}} onFinish={() => {}} {...props} />);
    await act(async () => { await laterComes; });
    const all = screen.queryAllByRole('img', { name: /long breath|Oac takes it|they join/ });
    const there = all.length;
    lesson = !!all[0]?.closest('[data-lesson]');
    first = all[0]?.getAttribute('aria-label') ?? '';
    unmount();
    return there;
  };
  expect(await card({ levelId: 'u1-7' })).toBe(0);
  expect(await card({ levelId: 'u1-8' })).toBe(3);
  // (on the level that teaches it the short card shows them too, screens/Play/first.css)
  expect([lesson, first]).toEqual([true, '6 bubbles or more in one breath: a long breath on the leaf']);
  expect(await card({ levelId: 'u2-1' })).toBe(3);
  expect(lesson).toBe(false);
  expect(await card({ mode: 'endless', difficulty: 'turbo' })).toBe(3);
  expect([lesson, first]).toEqual([false, '12 bubbles or more in one breath: a long breath on the leaf']);
});

test('one and many are said right', () => {
  const { ro, en } = STRINGS;
  expect(ro.swept(3, 1)).toBe('Suflul lung a luat 3 bule și a mai căzut una!');
  expect(ro.swept(1, 2)).toBe('Suflul lung a luat o bulă și au mai căzut 2 bule!');
  expect(ro.swept(21, 20)).toBe('Suflul lung a luat 21 de bule și au mai căzut 20 de bule!');
  expect(en.swept(3, 1)).toBe('The long breath took 3 bubbles and 1 more fell!');
});

describe('a finger on the leaf', () => {
  /** The game with a picture that says where the leaf is (jsdom draws nothing): its lower left corner. */
  const start = () => {
    vi.useFakeTimers();
    vi.stubGlobal('Path2D', class {});
    vi.spyOn(BubblesRenderer.prototype, 'onLeaf').mockImplementation((x, y) => x < 100 && y > 400);
    vi.spyOn(BubblesRenderer.prototype, 'fieldPoint').mockImplementation((x, y) => ({ x: x / 40, y: y / 40 }));
    vi.spyOn(BubblesRenderer.prototype, 'draw').mockImplementation(() => {});
    HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => undefined, set: () => true })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const { container } = render(<BubblesGame mode="adventure" levelId="u1-8" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(4000);
    const pond = container.querySelector('[data-board-box]')!;
    return (type: 'pointerDown' | 'pointerMove' | 'pointerUp', clientX: number, clientY: number) => {
      fireEvent[type](pond, { pointerId: 1, pointerType: 'touch', clientX, clientY });
      act(() => { vi.advanceTimersByTime(60); });
    };
  };
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  test('that slides away takes the breath along and aims it; letting go blows it', () => {
    const touch = start();
    touch('pointerDown', 50, 450);
    expect(run.s!.loaded).toBe(1);
    touch('pointerMove', 160, 300);
    const { aim } = run.s!;
    touch('pointerMove', 260, 200);
    expect(run.s!.aim).not.toBe(aim);
    touch('pointerUp', 260, 200);
    expect(run.s!.shot.kind).toBe(BREATH);
    expect([run.s!.breaths, run.s!.fired]).toEqual([1, 0]);
  });

  test('that comes back to the leaf puts it down again and blows nothing; a tap only takes it up', () => {
    const touch = start();
    touch('pointerDown', 50, 450);
    touch('pointerMove', 160, 300);
    expect(run.s!.loaded).toBe(1);
    touch('pointerMove', 50, 450);
    touch('pointerUp', 50, 450);
    expect([run.s!.loaded, run.s!.breaths, run.s!.shot.on]).toEqual([0, 2, false]);
    wait(500);
    touch('pointerDown', 50, 450);
    touch('pointerUp', 50, 450);
    expect([run.s!.loaded, run.s!.shot.on]).toEqual([1, false]);
  });
});

test('a controller: B gives the other bubble, then takes a breath; pressed twice in a hurry it is one press', () => {
  vi.useFakeTimers();
  let down: number[] = [];
  const pad = { index: 0, connected: true, axes: [0, 0], get buttons() { return Array.from({ length: 16 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })); } };
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const pass = (ms: number) => { for (let t = 0; t < ms; t += 17) act(() => { vi.advanceTimersByTime(17); }); };
  const press = () => { down = [1]; pass(51); down = []; pass(51); };
  render(<BubblesGame mode="adventure" levelId="u1-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
  act(() => { window.dispatchEvent(new Event('gamepadconnected')); });
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(4000);
  const { cur, next } = run.s!;
  press(); press();
  expect([run.s!.cur, run.s!.next, run.s!.loaded]).toEqual([next, cur, 0]);
  pass(400);
  press(); press();
  expect(run.s!.loaded).toBe(1);
  pass(400);
  press();
  expect(run.s!.loaded).toBe(2);
  Reflect.deleteProperty(navigator, 'getGamepads');
});
