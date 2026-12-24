import { EMPTY_SAVE, applyRewards, type Save } from '../engine/save';
import { newsOf } from './news';

const won = (stage: number, more: Partial<Save> = {}, locale: 'ro' | 'en' = 'ro') => {
  const before: Save = { ...EMPTY_SAVE, made: true, cleared: stage - 1, stars: '3'.repeat(stage - 1), ...more };
  const after = applyRewards(before, { stage, boss: stage % 8 === 0, won: true, stars: 3 });
  return { news: newsOf(before, after.save, after.won, locale), after };
};

describe('what a match won has to tell', () => {
  test('a league won brings its champion’s hat to the shop: told, called out and shown', () => {
    expect(won(8).news).toMatchObject({ call: 'Liga 1 câștigată!', line: 'Liga 1 câștigată! Nou în prăvălie: Bereta lui Măcăilă.', tile: { label: 'Nou' } });
    expect(won(96, {}, 'en').news).toMatchObject({ call: 'League 12 won!', tile: { label: 'New' } });
  });

  test('a new level tells of the points to place', () => {
    let seen = '';
    for (let xp = 0; xp < 400 && !seen; xp += 5) { const r = won(3, { xp }); if (r.after.won.levels) seen = r.news!.line; }
    expect(seen).toMatch(/^Campionul tău are nivelul \d+: \d+ (de )?puncte de pus în tabără\.$/);
  });

  test('otherwise how far the league’s champion is', () => {
    const line = (stage: number) => { for (let xp = 0; xp < 400; xp += 5) { const r = won(stage, { xp }); if (!r.after.won.levels) return r.news!.line; } return ''; };
    expect(line(1)).toBe('Încă 6 meciuri până la campionul ligii, Măcăilă.');
    expect(line(6)).toBe('Încă un meci până la campionul ligii, Măcăilă.');
    expect(line(7)).toBe('Urmează campionul ligii: Măcăilă!');
    expect(line(9)).toBe('Încă 6 meciuri până la campionul ligii, Făinuță.');
  });
});
