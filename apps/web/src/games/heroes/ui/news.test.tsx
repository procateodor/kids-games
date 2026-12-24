import { EMPTY_SAVE, applyRewards, type Save } from '../engine/save';
import { newsOf } from './news';

const won = (stage: number, stars = 3, more: Partial<Save> = {}, locale: 'ro' | 'en' = 'ro') => {
  const before: Save = { ...EMPTY_SAVE, stars: '3'.repeat(stage - 1), ...more };
  const after = applyRewards(before, { stage, won: true, stars, floors: 0, share: 1 });
  return newsOf(after.save, after.won, locale);
};

describe('what a stage won has to tell', () => {
  test('a friend who joins and a hero to choose are told and called out', () => {
    expect(won(8)).toMatchObject({ call: 'Zuzu vine în echipă!', tile: { label: 'Nou' } });
    expect(won(4)).toMatchObject({ call: 'Alegi un erou nou!', line: 'Tabăra îți oferă un erou la alegere!' });
    expect(won(4, 3, {}, 'en')).toMatchObject({ call: 'Choose a new hero!' });
  });

  test('otherwise the badges and whoever is nearer to joining', () => {
    expect(won(1)?.line).toBe('2 insigne pentru Țup. Încă 9 stele și alegi un erou nou.');
    expect(won(3, 2, { stars: '33' })?.line).toMatch(/^O insignă pentru .+\. Încă 4 stele și alegi un erou nou\.$/);
    // (few stars so far: the land's end is nearer)
    expect(won(7, 1, { stars: '111111' })?.line).toMatch(/Încă o etapă și vine Zuzu\.$/);
  });
});
