import { EMPTY_SAVE, applyRewards, type Save } from '../engine/save';
import { newsOf } from './news';

const won = (stage: number, more: Partial<Save> = {}, locale: 'ro' | 'en' = 'ro', stars = 3) => {
  const before: Save = { ...EMPTY_SAVE, cleared: stage - 1, stars: '3'.repeat(stage - 1), ...more };
  const after = applyRewards(before, { stage, won: true, stars, coins: 0 });
  return newsOf(before, after.save, after.won, locale);
};

describe('what a trail won has to tell', () => {
  test('gear and a friend are told, called out and shown', () => {
    expect(won(8)).toMatchObject({ call: 'Pălăria de soare!', line: 'Ai primit: Pălăria de soare.', tile: { label: 'Nou' } });
    expect(won(16)).toMatchObject({ call: 'Țup vine cu tine!', line: 'Țup vine cu tine de acum.' });
    expect(won(32, {}, 'en')).toMatchObject({ call: 'Mimi comes along!', tile: { label: 'New' } });
  });

  test('otherwise how far the next gift is; the camp once, as the drops come to enough', () => {
    expect(won(1)?.line).toBe('Încă 7 poteci și primești: Pălăria de soare.');
    expect(won(15)?.line).toBe('Încă o potecă și vine cu tine Țup.');
    expect(won(2, { coins: 30 })?.line).toBe('Ai destui stropi pentru ceva nou în tabără.');
    expect(won(3, { coins: 60 })?.line).toBe('Încă 5 poteci și primești: Pălăria de soare.');
    // a gift one trail away goes before the camp
    expect(won(7, { coins: 30 })?.line).toBe('Încă o potecă și primești: Pălăria de soare.');
  });

  test('past the last gift there is nothing left to promise', () => {
    expect(won(80, { coins: 5000 })).toBeNull();
    // a trail walked again tells of the road ahead, not of the trail
    const far: Save = { ...EMPTY_SAVE, cleared: 10, stars: '3'.repeat(10), coins: 500 };
    const again = applyRewards(far, { stage: 8, won: true, stars: 3, coins: 0 });
    expect(newsOf(far, again.save, again.won, 'ro')).toEqual({ line: 'Încă 2 poteci și primești: Tenișii iuți.' });
  });
});
