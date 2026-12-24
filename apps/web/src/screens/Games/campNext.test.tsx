import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GAMES } from '@/games/registry';
import { emptyData, useGamificationStore, type GameSave } from '@/platform/gamification';

/** A closed camp says what the path brings next (`newsOf`, as the card of a win does); what is inside only on a first look. */
const CAMPS: Array<[id: string, played: GameSave, next: RegExp]> = [
  ['turnirul', { v: 1, made: true, cleared: 4, stars: '3333', xp: 10, coins: 12 }, /^Încă 3 meciuri până la campionul ligii/],
  ['paznicii', { v: 1, cleared: 4, stars: '3333', drops: 5 }, /^Încă 55 de stropi până la o piesă nouă\.$/],
  ['eroii', { v: 1, stars: '2222', coins: 3 }, /^Încă 4 stele și alegi un erou nou\.$/],
  ['stropii', { v: 1, cleared: 4, stars: '3333', coins: 4 }, /^Încă 4 poteci și primești: /],
];

afterEach(() => act(() => useGamificationStore.getState().reset()));

describe.each(CAMPS)('%s', (id, played, next) => {
  it('names the next thing to come once the path is under way', async () => {
    HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const module = await GAMES.find((g) => g.id === id)!.load();
    const Camp = await module.camp!();
    const line = () => document.querySelector('[data-camp-next]')?.textContent;
    const { unmount } = render(<Camp locale="ro" />);
    expect(line()).toBeUndefined();
    unmount();
    act(() => useGamificationStore.setState({ data: { ...emptyData(), saves: { [id]: played } } }));
    render(<Camp locale="ro" />);
    expect(line()).toMatch(next);
  });
});
