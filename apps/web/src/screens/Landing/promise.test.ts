import en from '@poiana/i18n/locales/en/shell.json';
import ro from '@poiana/i18n/locales/ro/shell.json';
import { act } from '@testing-library/react';
import { emptyData, selectHearts, useGamificationStore } from '@/platform/gamification';

/* What the first page promises a parent („Un nivel pierdut nu ia nicio stea, iar inimile revin singure”), held to what the app does. */

it('says it of a lost level alone: what is on the device can still be cleared, so nothing is promised for ever', () => {
  expect(ro.welcome.calm).toMatch(/^Un nivel pierdut nu ia nicio stea, iar inimile revin singure\. Fără reclame/);
  expect(en.welcome.calm).toMatch(/^A lost level takes no stars away, and hearts come back by themselves\. No ads/);
  for (const words of [ro.welcome.calm, en.welcome.calm]) expect(words).not.toMatch(/nimic nu se pierde|nothing is lost|never|niciodată/i);
});

it('a level lost again and again takes hearts alone, and they come back by themselves', () => {
  const won = { stars: 2 as const, bestScore: 50, completed: true, plays: 1 };
  const before = { ...emptyData(), gems: 40, games: { sarpele: { levels: { 'u1-1': won }, endlessBest: {} } } };
  act(() => useGamificationStore.setState({ data: before }));
  act(() => {
    for (const levelId of ['u1-1', 'u1-1', 'u1-2', 'u1-2', 'u1-2']) {
      useGamificationStore.getState().recordOutcome({ gameId: 'sarpele', mode: 'adventure', levelId, won: false, stars: 0, score: 0, durationMs: 1000, xp: 0, foodEaten: 0, maxLength: 0, powerUpsUsed: 0 });
    }
  });
  const { data } = useGamificationStore.getState();
  expect(data.games.sarpele!.levels['u1-1']).toMatchObject({ stars: 2, completed: true, bestScore: 50 });
  expect(data.gems).toBeGreaterThanOrEqual(40);
  const now = selectHearts(data, Date.now());
  expect(now.hearts).toBeLessThan(now.max);
  expect(selectHearts(data, Date.now() + 24 * 3_600_000).hearts).toBe(now.max);
  act(() => useGamificationStore.getState().reset());
});
