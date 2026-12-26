import { act, fireEvent, render, screen } from '@testing-library/react';
import type * as Gamification from '@/platform/gamification';
import { GAMES } from '../registry';
import type { ResultWonProps } from './Overlays';
import type { GameOutcome } from './types';

/*
 * The card of a level won is handed the very rules the start panel showed, and which of them the run kept, in every
 * game of the registry: the bot wins the first level, and what the card gets is read here.
 */
const cards: ResultWonProps[] = [];
let app: typeof Gamification;
let games: typeof GAMES;

vi.setConfig({ testTimeout: 60_000 });
beforeAll(async () => {
  // (the tests' setup has already asked for the real card, so everything is loaded anew with this one in its place)
  vi.resetModules();
  vi.doMock('./Results', () => ({ Won: (p: ResultWonProps) => { cards.push(p); return null; }, Endless: () => null }));
  ({ GAMES: games } = await import('../registry'));
  app = await import('@/platform/gamification');
  const { EMPTY_SAVE } = await import('../arena/engine/save');
  await (await import('./Overlays')).resultsAsked;
  // (these fetch their bot when it is asked to play)
  await Promise.all([import('../arena/engine/bot'), import('../splash/engine/bot'), import('../heroes/engine/bot'), import('../snap/engine/bot'), import('../words/engine/bot')]);
  // (and Snap! the pictures of its level too)
  const [packs, snap, { LEVELS }] = await Promise.all([import('../snap/render/packs'), import('../snap/engine/game'), import('../snap/engine/levels')]);
  await packs.fetchArt({ ...snap.configFromLevel(LEVELS[0]!), cloth: false });
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  // (the start panel has its rules from the first win of all on)
  act(() => { app.useGamificationStore.setState((st) => ({ data: { ...st.data, stats: { ...st.data.stats, wins: 1 } } })); });
  act(() => { app.useGamificationStore.getState().saveGame('turnirul', { ...EMPTY_SAVE, made: true }); });
});
afterEach(() => { vi.useRealTimers(); });
afterAll(() => { vi.doUnmock('./Results'); });

test.each(GAMES.map((g) => g.id))('%s: the card has the start panel’s rules, and what the run reported', async (id) => {
  const { Game, levels } = await games.find((g) => g.id === id)!.load();
  const onFinish = vi.fn<(o: GameOutcome) => void>();
  const game = <Game mode="adventure" levelId={levels[0]!.id} locale="ro" autopilot onExit={() => {}} onFinish={onFinish} />;
  if (id === 'istetii' || id === 'cuvintel') {
    // (its questions, or its words, are fetched before anything shows)
    const first = render(game);
    await screen.findByRole('button', { name: 'Start' });
    first.unmount();
  }
  vi.useFakeTimers();
  render(game);
  for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); });
  const rules = [...screen.getByText('Stele').nextElementSibling!.querySelectorAll('li')].map((li) => li.textContent);
  expect(rules).toHaveLength(3);
  cards.length = 0;
  fireEvent.click(screen.getByText('Start'));
  for (let i = 0; i < 2000 && !cards.length; i++) act(() => { vi.advanceTimersByTime(250); });
  const card = cards.at(-1)!;
  expect(card.rules).toEqual(rules);
  const report = onFinish.mock.calls[0]![0];
  expect(card.kept).toHaveLength(2);
  expect([card.kept, card.stars]).toEqual([report.kept, report.stars]);
  // what the app keeps has none of it
  act(() => { app.useGamificationStore.getState().recordOutcome({ foodEaten: 0, maxLength: 0, powerUpsUsed: 0, ...report, gameId: id, stars: 2 }); });
  expect(JSON.stringify(app.useGamificationStore.getState().data)).not.toContain('kept');
});
