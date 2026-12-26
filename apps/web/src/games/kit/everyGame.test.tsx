import { act, fireEvent, render, screen } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { EMPTY_SAVE } from '../arena/engine/save';
import { GAMES } from '../registry';

/*
 * The keys that pause, over every game of the registry (D-210): each game is played once from its start panel through a
 * pause and a new try, with the keys as a browser sends them. A new game is in it by being in the registry.
 */

/** The games where Space is not a key of play: there it pauses. */
const SPACE_PAUSES = ['sarpele', 'autostrada', 'racheta', 'dealuri', 'bolidul', 'culesul', 'stropii'];
/** The games where nothing moves until the player does: the phone may be turned under them. */
const WAIT = ['baia', 'camara', 'istetii', 'turnirul', 'eroii', 'catesunt', 'bucatele', 'trosc', 'cuvintel'];
/** What the browser tells once the phone is turned. */
const turned = new Set<(e: { matches: boolean }) => void>();

vi.setConfig({ testTimeout: 60_000 });
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  // (the Tournament asks for a champion first; here there is one)
  act(() => { useGamificationStore.getState().saveGame('turnirul', { ...EMPTY_SAVE, made: true }); });
  const real = window.matchMedia;
  window.matchMedia = ((q: string) => ({
    ...real(q),
    addEventListener: (_: string, cb: () => void) => { if (q.includes('orientation')) turned.add(cb); },
    removeEventListener: (_: string, cb: () => void) => { turned.delete(cb); },
  })) as unknown as typeof window.matchMedia;
});
afterEach(() => { vi.useRealTimers(); });

const pass = (ms: number) => { for (let i = 0; i < ms; i += 350) act(() => { vi.advanceTimersByTime(350); }); };
/** A key as a browser sends it: to what has the focus; Enter presses a focused button on the way down, Space on the way up, unless the game took the key. */
const press = (key: string, repeat = false) => {
  const at = document.activeElement ?? document.body;
  const free = fireEvent.keyDown(at, { key, repeat });
  if (free && at instanceof HTMLButtonElement && (key === 'Enter' || key === ' ')) fireEvent.click(at);
  fireEvent.keyUp(document.activeElement ?? document.body, { key });
};
// (by its text: asking a whole game for a role and a name takes longer than playing it)
const button = (text: string) => [...document.querySelectorAll('[role="dialog"] button')].find((b) => b.textContent === text);
const paused = () => button('Continuă') !== undefined;
const click = (text: string) => fireEvent.click(button(text)!);

test.each(GAMES.map((g) => [g.id, g] as const))('%s: Space plays (or pauses) on the first try, after a pause and on a new try; P pauses; a held key is one press; so does a turned phone, where things move', async (id, meta) => {
  const { Game, levels } = await meta.load();
  const game = <Game mode="adventure" levelId={levels[0]!.id} locale="ro" onExit={() => {}} onFinish={() => {}} seed={3} />;
  if (id === 'istetii' || id === 'cuvintel') {
    // its questions, or its words, are fetched before anything shows
    const first = render(game);
    await screen.findByRole('button', { name: 'Start' });
    first.unmount();
  }
  // (where words are typed P is a letter: Escape pauses there)
  const pause = id === 'cuvintel' ? 'Escape' : 'p';
  vi.useFakeTimers();
  render(game);
  const space = (when: string) => {
    pass(3500);
    press(' ');
    expect(paused(), `Space ${when}`).toBe(SPACE_PAUSES.includes(id));
    if (paused()) { click('Continuă'); pass(350); }
  };
  // (before a run it may be asked whose turn it is, and not once it has begun: platform/storage/follow.ts)
  const rest = () => document.querySelector('[data-game] [data-rest]:not([data-leaving])') !== null;
  expect(rest(), 'the start panel').toBe(true);
  click('Start');
  expect(rest(), 'begun').toBe(false);
  space('on the first try');
  press(pause);
  expect(paused(), 'P pauses').toBe(true);
  expect([rest(), button('De la capăt')!.hasAttribute('data-again')], 'paused').toEqual([false, true]);
  for (let i = 0; i < 3; i++) { press('Escape', true); expect(paused(), 'a held Escape').toBe(true); }
  click('Continuă');
  space('after a pause');
  press(pause);
  expect(paused(), 'P pauses after a pause').toBe(true);
  click('De la capăt');
  space('on a new try');
  act(() => { for (const cb of turned) cb({ matches: true }); });
  expect(paused(), 'the phone turned').toBe(!WAIT.includes(id));
});
