import { act } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { newsOf } from './news';

beforeEach(() => { act(() => { useGamificationStore.getState().reset(); }); });
/** The app's own record: so many levels finished with these stars. */
const have = (gameId: string, levels: Record<string, 1 | 2 | 3>) => act(() => {
  const s = useGamificationStore.getState();
  const won = Object.fromEntries(Object.entries(levels).map(([id, stars]) => [id, { stars, bestScore: 10, completed: true, plays: 1 }]));
  useGamificationStore.setState({ data: { ...s.data, games: { ...s.data.games, [gameId]: { levels: won, endlessBest: {} } } } });
});
const first = (n: number) => have('istetii', Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, 3 as const])));

describe('what a round won has to tell', () => {
  test('how many stars the next cards are away', () => {
    expect(newsOf('u1-1', 3, 'ro')).toEqual({ line: 'Încă 21 de stele până la cartonașele „Tablă de școală”.' });
    first(7);
    expect(newsOf('u1-8', 2, 'ro')?.line).toBe('Încă o stea până la cartonașele „Tablă de școală”.');
  });

  test('the cards its stars open, called out and shown, and only the once', () => {
    first(7);
    expect(newsOf('u1-8', 3, 'ro')).toMatchObject({ call: 'Cartonașe noi: Tablă de școală!', tile: { label: 'Nou' } });
    // a level won again adds only the stars it did not have
    expect(newsOf('u1-7', 3, 'ro')?.call).toBeUndefined();
    first(8);
    expect(newsOf('u1-8', 3, 'en')).toEqual({ line: '48 more stars to the “Clear Sky” cards.' });
  });
});
