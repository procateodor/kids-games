import { describe, expect, it } from 'vitest';
import { UNIT as ALBUM_UNIT } from '@/album/stickers';
import { GAMES } from '@/games/registry';
import { ACHIEVEMENTS, MATERIALS, emptyData, type GamificationData, type Material } from '@/platform/gamification';
import { UNIT, allMedals, featMedal, floorOf, gameMedal, levelSteps, nearest } from './steps';

const snake = GAMES.find((g) => g.id === 'sarpele')!;
const level = (stars: 1 | 2 | 3) => ({ stars, bestScore: 1, completed: true, plays: 1 });
const won = (n: number, stars: 1 | 2 | 3 = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, level(stars)]));
const playing = (levels: Record<string, ReturnType<typeof level>>, endlessBest = {}): GamificationData => ({ ...emptyData(), games: { sarpele: { levels, endlessBest } } });

/** What a record must hold for a feat to stand at `value`. */
const withValue: Record<string, (n: number) => Partial<GamificationData>> = {
  levels: (n) => ({ games: { a: { levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, level(1)])), endlessBest: {} } } }),
  perfect: (n) => ({ games: { a: { levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, level(3)])), endlessBest: {} } } }),
  games: (n) => ({ games: Object.fromEntries(GAMES.slice(0, n).map((g) => [g.id, { levels: { x: { stars: 0 as const, bestScore: 0, completed: false, plays: 1 } }, endlessBest: {} }])) }),
  endless: (n) => ({ games: Object.fromEntries(GAMES.slice(0, n).map((g) => [g.id, { levels: {}, endlessBest: { calm: 1 } }])) }),
  streak: (n) => ({ streak: { ...emptyData().streak, longest: n } }),
  xp: (n) => ({ xp: { total: n, byDay: {} } }),
  length: (n) => ({ stats: { ...emptyData().stats, bestLength: n } }),
  food: (n) => ({ stats: { ...emptyData().stats, foodTotal: n } }),
  powerUps: (n) => ({ stats: { ...emptyData().stats, powerUpsTotal: n } }),
  combo: (n) => ({ stats: { ...emptyData().stats, bestCombo: n } }),
  stickers: (n) => ({ stickers: Array.from({ length: n }, (_, i) => `a/${i}`) }),
};

describe('a game’s medal', () => {
  it('grows along the path: the first win, a unit, half, all, and every star', () => {
    const made = (d: GamificationData) => gameMedal(d, snake).made;
    expect(made(emptyData())).toBeNull();
    expect([1, 7, 8, 15, 16, 23, 24].map((n) => made(playing(won(n))))).toEqual(['leaf', 'leaf', 'wood', 'wood', 'silver', 'silver', 'gold']);
    expect(made(playing(won(24, 3)))).toBe('crystal');
    expect(gameMedal(playing(won(24, 2)), snake).next).toEqual({ made: 'crystal', have: 48, of: 72, count: 'stars' });
    expect(gameMedal(playing(won(24, 3)), snake).next).toBeNull();
    // (a run without end begins it too, for who plays nothing else)
    expect(made(playing({}, { calm: 12 }))).toBe('leaf');
    expect(gameMedal(playing({}, { calm: 12 }), snake).next).toEqual({ made: 'wood', have: 0, of: 8, count: 'levels' });
  });

  it('asks for whole units and for more each time, in every game', () => {
    expect(UNIT).toBe(ALBUM_UNIT);
    for (const g of GAMES) {
      const [first, wood, silver, gold] = levelSteps(g.levelCount);
      expect([first, wood, gold], g.id).toEqual([1, 8, g.levelCount]);
      expect(silver % 8, g.id).toBe(0);
      expect(wood < silver && silver < gold, g.id).toBe(true);
    }
  });
});

describe('the feats’ medals', () => {
  it('have names no game has', () => {
    const ids = [...GAMES.map((g) => g.id), ...ACHIEVEMENTS.map((a) => a.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('change at the threshold of a new material, and not at one between', () => {
    const levels = ACHIEVEMENTS.find((a) => a.id === 'levels')!;
    const at = (n: number) => { const m = featMedal({ ...emptyData(), ...withValue.levels!(n) }, levels); return [m.made, m.next?.of]; };
    expect([0, 1, 10, 25, 50, 199, 200, 400].map(at)).toEqual([[null, 1], ['leaf', 10], ['wood', 50], ['wood', 50], ['silver', 200], ['silver', 200], ['gold', 400], ['crystal', undefined]]);
  });

  it('no longer asked for stands only on the shelf of who had it', () => {
    const ids = (d: GamificationData) => allMedals(d).filter((m) => m.feat).map((m) => m.id);
    expect(ids(emptyData())).toHaveLength(9);
    const d = { ...emptyData(), achievements: { xp: 3 } };
    expect(ids(d)).toContain('xp');
    expect(allMedals(d).find((m) => m.id === 'xp')).toMatchObject({ made: 'gold', next: null });
  });
});

describe('a record from before there were medals', () => {
  // the badges of then: the first tier bronze, then silver, gold, and legendary from the fourth on
  const RANK: readonly Material[] = ['leaf', 'silver', 'gold', 'crystal'];
  const cases = ACHIEVEMENTS.flatMap((a) => a.tiers.filter((_, i) => a.id !== 'combo' || i < 4).map((of, i) => ({ a, tier: i + 1, of })));

  it.each(cases.map((c) => [c.a.id, c.tier, c] as const))('%s at tier %i keeps its rank, and goes on from there', (_, tier, { a, of }) => {
    for (const stored of [true, false]) {
      const d: GamificationData = { ...emptyData(), ...withValue[a.id]!(of), achievements: stored ? { [a.id]: tier } : {} };
      const m = featMedal(d, a, floorOf(d));
      expect(MATERIALS.indexOf(m.made!)).toBeGreaterThanOrEqual(MATERIALS.indexOf(RANK[Math.min(tier, 4) - 1]!));
      if (a.old || m.step === m.steps.length) expect(m.next).toBeNull();
      else {
        // the first step over it, and one not reached yet
        expect(m.next!.made).toBe(m.steps[m.step]);
        expect(m.next!.have).toBeLessThan(m.next!.of);
      }
    }
  });

  it('gets no floor where the medal stands as high by itself, and none at all when there was nothing', () => {
    expect(floorOf(emptyData())).toEqual({});
    expect(floorOf({ ...emptyData(), achievements: { food: 3, streak: 1, games: 4, levels: 1 } })).toEqual({});
    expect(floorOf({ ...emptyData(), achievements: { levels: 3, combo: 4 } })).toEqual({ levels: 'gold', combo: 'crystal' });
  });
});

describe('the medal to go for next', () => {
  it('is the nearest one, begun before untouched, and never the days in a row', () => {
    expect(nearest(allMedals(playing(won(7))))!.id).toBe('sarpele');
    const days = { ...emptyData(), streak: { ...emptyData().streak, longest: 29 } };
    expect(nearest(allMedals(days))!.id).not.toBe('streak');
    expect(nearest([])).toBeNull();
  });
});
