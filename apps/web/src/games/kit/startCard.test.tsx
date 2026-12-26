import { act, render, screen } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { EMPTY_SAVE } from '../arena/engine/save';
import { GAMES } from '../registry';
import { KnowsSteering } from './help';

/*
 * What a level's start card says, in every game, once a child knows the game: a page of sixty words is not read, and on a
 * small phone it scrolled (D-269). A new game is in it by being in the registry.
 */

/** The words of a card, for the eye (what an eye does not see and what is written on keys left out). */
const WORDS = 75;

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  act(() => { useGamificationStore.getState().saveGame('turnirul', { ...EMPTY_SAVE, made: true }); });
});

test.each(GAMES.map((g) => [g.id, g] as const))('%s: the card can be taken in, and leaves how to steer to the pause card', async (_, meta) => {
  const { Game, levels } = await meta.load();
  render(<KnowsSteering.Provider value><Game mode="adventure" levelId={levels[4]!.id} locale="ro" onExit={() => {}} onFinish={() => {}} seed={3} /></KnowsSteering.Provider>);
  await screen.findByRole('button', { name: 'Start' }, { timeout: 5000 });
  const card = document.querySelector('[role="dialog"]')!;
  const steering = card.querySelector('[data-steering-known]');
  expect(steering).toHaveClass('sr-only');
  expect(steering!.textContent).not.toBe('');
  const seen: string[] = [];
  const all = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  while (all.nextNode()) if (!all.currentNode.parentElement!.closest('.sr-only, .low\\:sr-only, .max-sm\\:sr-only, button')) seen.push(all.currentNode.textContent!);
  expect(seen.join(' ').split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length, seen.join(' ')).toBeLessThanOrEqual(WORDS);
});
