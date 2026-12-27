import { act, fireEvent, render, screen } from '@testing-library/react';
import { laterComes } from '../come';
import type * as Engine from '../engine/game';
import type { GameState } from '../engine/types';
import { BubblesGame } from './BubblesGame';

/** The long breath by the keys and in words (D-283): the real game, with two of them on the leaf from the start. */
const run: { s: GameState | null } = { s: null };
vi.mock('../engine/game', async (real) => {
  const engine = await real<typeof Engine>();
  return { ...engine, createGame: (...a: Parameters<typeof engine.createGame>) => { run.s = engine.createGame(...a); if (run.s.cfg.breathAt) run.s.breaths = 2; return run.s; } };
});
beforeAll(() => { HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext; });
afterEach(() => { vi.useRealTimers(); });
const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };

test('E takes it, E again joins the second, Space blows them; the board and the reader say so', () => {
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
  expect(screen.getByText(/^Două sufluri s-au unit într-unul mare/)).toBeInTheDocument();
  fireEvent.keyDown(window, { key: ' ' });
  wait(2000);
  expect(screen.getByText(/^Suflul lung a luat \d+/)).toBeInTheDocument();
  expect([run.s!.breaths, run.s!.loaded, run.s!.shotsLeft, run.s!.fired]).toEqual([0, 0, shots, 0]);
});

test('the start card shows it in pictures from the last level of unit 1 on, and in endless; not before', async () => {
  await act(async () => { await laterComes; });
  const card = async (props: Partial<Parameters<typeof BubblesGame>[0]>) => {
    const { unmount } = render(<BubblesGame mode="adventure" locale="en" onExit={() => {}} onFinish={() => {}} {...props} />);
    await act(async () => { await laterComes; });
    const there = screen.queryAllByRole('img', { name: /long breath|Oac takes it|they join/ }).length;
    unmount();
    return there;
  };
  expect(await card({ levelId: 'u1-7' })).toBe(0);
  expect(await card({ levelId: 'u1-8' })).toBe(3);
  expect(await card({ mode: 'endless', difficulty: 'calm' })).toBe(3);
});
