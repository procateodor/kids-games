import { describe, expect, it } from 'vitest';
import { GAMES } from '@/games/registry';
import { emptyData } from '@/platform/gamification';
import { hubProgress } from './progress';
import { threeFor } from './three';

const NOW = new Date(2027, 0, 4, 17).getTime();
const DAY = 86_400_000;
/** The hub's entries for a child who has played some games, each last so many days ago. */
const entries = (ago: Record<string, number>, now = NOW) => GAMES.map((game, index) => {
  const data = emptyData();
  if (game.id in ago) data.games[game.id] = { levels: { 'u1-1': { stars: 3, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
  return { game, index, progress: hubProgress(data, game), title: game.title.ro, lastPlayed: game.id in ago ? now - ago[game.id]! * DAY : 0 };
});
const ids = (three: ReturnType<typeof threeFor>) => three.map((t) => t.entry.game.id);
const byAge = (band: '3-6' | '7-10') => GAMES.filter((g) => g.facets.ages.length === 1 && g.facets.ages[0] === band).map((g) => g.id);

describe('three games for today', () => {
  it('two never tried, of two kinds, and an old friend not played for a while; never the one the first card opens, nor the last played', () => {
    const three = threeFor(entries({ sarpele: 0, perechile: 4, livada: 9, culesul: 6 }), NOW, 'sarpele');
    expect(three.map((t) => t.why)).toEqual(['new', 'new', 'friend']);
    expect(three[0]!.entry.game.facets.domains[0]).not.toBe(three[1]!.entry.game.facets.domains[0]);
    expect(['perechile', 'livada', 'culesul']).toContain(ids(three)[2]);
    expect(new Set([...ids(three), 'sarpele']).size).toBe(4);
  });

  it('the same all day, others the day after; two weeks show most of what there is', () => {
    const e = entries({ sarpele: 0, perechile: 4 });
    const day = (n: number, h = 0) => ids(threeFor(e, NOW + n * DAY + h * 3_600_000, 'sarpele'));
    expect(day(0, 5)).toEqual(day(0, -9));
    expect(day(1)).not.toEqual(day(0));
    expect(new Set(Array.from({ length: 14 }, (_, n) => day(n)).flat()).size).toBeGreaterThanOrEqual(12);
  });

  it('a small child is shown games for small children, an older one games for older ones', () => {
    const young = Object.fromEntries(byAge('3-6').slice(0, 2).map((id, i) => [id, i + 1]));
    const older = Object.fromEntries(byAge('7-10').slice(0, 2).map((id, i) => [id, i + 1]));
    for (let n = 0; n < 14; n++) {
      for (const [played, band] of [[young, '3-6'], [older, '7-10']] as const) {
        for (const t of threeFor(entries(played, NOW + n * DAY), NOW + n * DAY, '').filter((x) => x.why === 'new')) expect(t.entry.game.facets.ages, `day ${n}: ${t.entry.game.id}`).toContain(band);
      }
    }
  });

  it('with every game known, others come each day all the same, played or not, and all of them have their turn', () => {
    const all = Object.fromEntries(GAMES.map((g, i) => [g.id, i + 1]));
    const days = Array.from({ length: 14 }, (_, n) => ids(threeFor(entries(all), NOW + n * DAY, 'sarpele')));
    for (let n = 1; n < days.length; n++) expect(days[n]!.filter((id) => days[n - 1]!.includes(id)), `day ${n}`).toEqual([]);
    expect(new Set(days.flat()).size).toBeGreaterThanOrEqual(GAMES.length - 3);
  });

  it('with every game known, those with a level still to win come before the finished ones', () => {
    const done = GAMES.slice(0, 12).map((g) => g.id);
    const list = entries(Object.fromEntries(GAMES.map((g, i) => [g.id, i + 1]))).map((e) => (done.includes(e.game.id) ? { ...e, progress: { ...e.progress, done: e.progress.total } } : e));
    const seen = new Set(Array.from({ length: 14 }, (_, n) => ids(threeFor(list, NOW + n * DAY, ''))).flat());
    expect(done.filter((id) => seen.has(id))).toEqual([]);
    expect(seen.size).toBeGreaterThanOrEqual(GAMES.length - done.length - 1);
  });

  it('with every game known, three old friends; always three', () => {
    const all = Object.fromEntries(GAMES.map((g, i) => [g.id, i + 1]));
    expect(threeFor(entries(all), NOW, 'sarpele').map((t) => t.why)).toEqual(['friend', 'friend', 'friend']);
    expect(new Set(ids(threeFor(entries({}), NOW, 'sarpele'))).size).toBe(3);
  });
});
