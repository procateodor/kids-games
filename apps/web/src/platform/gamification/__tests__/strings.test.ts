import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS } from '../achievements';
import { LEAGUE_TIERS, RIVALS } from '../league';
import { QUEST_POOL } from '../quests';
import { gamificationStrings, roDe } from '../strings';

const { ro, en } = gamificationStrings;

describe('gamification strings', () => {
  it('Romanian counts take „de” from 20', () => {
    expect([1, 19, 20, 50, 100, 101, 119, 120].map(roDe)).toEqual(['1', '19', '20 de', '50 de', '100 de', '101', '119', '120 de']);
    expect(ro.quest.food(50)).toBe('Mănâncă 50 de gustări în modul fără sfârșit');
    expect(ro.quest.playMs(10 * 60_000)).toBe('Joacă 10 minute');
    expect(en.quest.playMs(10 * 60_000)).toBe('Play for 10 minutes');
  });

  it('every quest, achievement, tier and rival has a non-empty name in both languages', () => {
    for (const s of [ro, en]) {
      for (const q of QUEST_POOL) expect(s.quest[q.kind](q.target).length).toBeGreaterThan(3);
      for (const a of ACHIEVEMENTS) for (const t of a.tiers) expect(s.achievement[a.id].goal(t)).toMatch(/\d|primul|first|un nivel|a level/);
      for (const t of LEAGUE_TIERS) expect(s.leagueName(t)).toContain(s.league[t]);
      for (const r of RIVALS) expect(s.rival[r.id].trim()).not.toBe('');
    }
  });

  it('Romanian uses comma-below diacritics, never cedillas', () => {
    const all = JSON.stringify(ro.rival) + Object.values(ro.league).join() + ro.leagueName('pearl');
    expect(all).not.toMatch(/[şţŞŢ]/);
    expect(all).toMatch(/[șțăâî]/);
    expect(ro.rival['vulpita-fulger']).toBe('Vulpița Fulger');
    expect(ro.leagueName('pearl')).toBe('Liga de Perlă');
  });

  it('rival names are distinct in each language', () => {
    expect(new Set(Object.values(ro.rival)).size).toBe(RIVALS.length);
    expect(new Set(Object.values(en.rival)).size).toBe(RIVALS.length);
  });
});

it('what a feat asks for has its thousands apart, as its count has (D-268)', () => {
  expect(gamificationStrings.ro.achievement.food.goal(20_000)).toBe('Mănâncă 20.000 de gustări');
  expect(gamificationStrings.en.achievement.food.goal(20_000)).toBe('Eat 20,000 snacks');
  expect(gamificationStrings.ro.achievement.food.goal(300)).toBe('Mănâncă 300 de gustări');
});
