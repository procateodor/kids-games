import { describe, expect, it } from 'vitest';
import { GAMES } from '@/games/registry';
import { dayKey, emptyData, type GamificationData } from '@/platform/gamification';
import { hubProgress } from './progress';
import { todayOf } from './today';

const NOW = new Date(2026, 11, 23, 16).getTime();
const DAY = 86_400_000;
const entriesOf = (d: GamificationData, last: Record<string, number> = {}) =>
  GAMES.map((game, index) => ({ game, index, progress: hubProgress(d, game), title: game.title.ro, lastPlayed: last[game.id] ?? 0 }));
const played = (games: Record<string, number>, o: Partial<{ xpToday: number; daysAgo: number; hearts: number }> = {}) => {
  const d = emptyData();
  for (const [id, n] of Object.entries(games)) {
    d.games[id] = { levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${1 + Math.floor(i / 8)}-${1 + (i % 8)}`, { stars: 2 as const, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} };
  }
  d.xp.byDay = { [dayKey(NOW - (o.daysAgo ?? 1) * DAY)]: 30, ...(o.xpToday ? { [dayKey(NOW)]: o.xpToday } : {}) };
  if (o.hearts !== undefined) d.hearts = { count: o.hearts, regenFrom: NOW };
  return d;
};
const today = (d: GamificationData, last?: Record<string, number>) => {
  const t = todayOf(d, entriesOf(d, last), NOW);
  return { mood: t.mood, game: t.entry.game.id, mode: t.mode, level: t.level };
};

describe('the hub’s first card', () => {
  it('a first visit: the first game, its first level', () => {
    expect(today(emptyData())).toEqual({ mood: 'first', game: 'sarpele', mode: 'level', level: 1 });
  });

  it('a child who tried and has not won yet is not welcomed as new, and goes on with the game they tried', () => {
    const d = emptyData();
    d.stats.runs = 1;
    d.games.autostrada = { levels: { 'u1-1': { stars: 0, bestScore: 10, completed: false, plays: 1 } }, endlessBest: {} };
    expect(today(d, { autostrada: 5 })).toEqual({ mood: 'again', game: 'autostrada', mode: 'level', level: 1 });
    // the same beside a game under way: the one played last
    const both = played({ sarpele: 3 });
    both.games.autostrada = d.games.autostrada;
    expect(today(both, { sarpele: 3, autostrada: 5 })).toMatchObject({ mood: 'again', game: 'autostrada' });
    expect(today(both, { sarpele: 6, autostrada: 5 })).toMatchObject({ mood: 'go', game: 'sarpele', level: 4 });
  });

  it('a child who only loses meets a game that cannot be lost, until the first win of all', () => {
    const d = emptyData();
    const lost = (help: number) => { d.games.sarpele = { levels: { 'u1-1': { stars: 0, bestScore: 10, completed: false, plays: help, lost: true, help } }, endlessBest: {} }; d.stats.runs = help; };
    lost(2);
    expect(today(d, { sarpele: 5 })).toMatchObject({ mood: 'again', game: 'sarpele' });
    lost(3);
    expect(today(d, { sarpele: 5 })).toEqual({ mood: 'new', game: 'baia', mode: 'level', level: 1 });
    // (another gentle one, once the child has gone to it)
    expect(today(d, { sarpele: 5, catesunt: 6 })).toMatchObject({ game: 'catesunt' });
    // (once one is won it goes on: the lost level waits in the list, D-263)
    d.stats.wins = 1;
    d.games.baia = { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
    expect(today(d, { sarpele: 9, baia: 6 })).toEqual({ mood: 'go', game: 'baia', mode: 'level', level: 2 });
  });

  it('goes on where the child left off, in the game played last', () => {
    const d = played({ sarpele: 3, perechile: 5 });
    expect(today(d, { sarpele: 1, perechile: 2 })).toEqual({ mood: 'go', game: 'perechile', mode: 'level', level: 6 });
    expect(today(d, { sarpele: 3, perechile: 2 })).toMatchObject({ game: 'sarpele', level: 4 });
  });

  /** A child who has won five levels of a game and lost the sixth three times over. */
  const beaten = (id: string, more: Record<string, number> = {}, hearts?: number) => {
    const d = played({ [id]: 5, ...more }, hearts === undefined ? {} : { hearts });
    d.games[id]!.levels['u1-6'] = { stars: 0, bestScore: 1, completed: false, plays: 3, lost: true, help: 3 };
    return d;
  };

  it('a level lost three times over waits while another game goes on; two losses are none too many', () => {
    const d = beaten('perechile', { sarpele: 3 });
    expect(today(d, { sarpele: 1, perechile: 2 })).toEqual({ mood: 'go', game: 'sarpele', mode: 'level', level: 4 });
    d.games.perechile!.levels['u1-6']!.help = 2;
    expect(today(d, { sarpele: 1, perechile: 2 })).toMatchObject({ game: 'perechile', level: 6 });
  });

  it('with no other game under way, one not tried yet for the same ages: for the small ones it cannot be lost', () => {
    const next = (id: string) => { const d = beaten(id); return GAMES.find((g) => g.id === today(d, { [id]: 2 }).game)!; };
    for (const g of GAMES.filter((x) => !x.gentle)) {
      const other = next(g.id);
      expect(other.id, g.id).not.toBe(g.id);
      expect(other.facets.ages.some((a) => g.facets.ages.includes(a)), g.id).toBe(true);
      if (g.facets.ages.includes('3-6')) expect(other.gentle, g.id).toBe(true);
    }
    expect(today(beaten('sarpele'), { sarpele: 2 }).mood).toBe('new');
    // (everything tried: the level is there all the same)
    const all = beaten('sarpele', Object.fromEntries(GAMES.filter((g) => g.id !== 'sarpele').map((g) => [g.id, g.levelCount])));
    expect(today(all, { sarpele: 2 })).toMatchObject({ game: 'sarpele', level: 6 });
  });

  it('with no hearts either, the game that needs none and is under way comes before an endless run of the one that beat them', () => {
    expect(today(beaten('sarpele', { bucatele: 1 }, 0), { sarpele: 9, bucatele: 1 })).toEqual({ mood: 'go', game: 'bucatele', mode: 'level', level: 2 });
  });

  it('welcomes a child back after some days, not after a weekend’s gap of a day', () => {
    expect(today(played({ sarpele: 3 }, { daysAgo: 10 })).mood).toBe('back');
    expect(today(played({ sarpele: 3 }, { daysAgo: 2 })).mood).toBe('go');
  });

  it('with no hearts, whoever has won before is offered a kind game too, as whoever has not (D-274); an endless run once those are done', () => {
    const t = today(played({ sarpele: 3 }, { hearts: 0 }));
    expect(GAMES.find((g) => g.id === t.game)).toMatchObject({ gentle: true });
    expect(t).toMatchObject({ mood: 'new', mode: 'level', level: 1 });
    const all = Object.fromEntries(GAMES.filter((g) => g.gentle).map((g) => [g.id, hubProgress(emptyData(), g).total]));
    expect(today(played({ sarpele: 3, ...all }, { hearts: 0 }), { sarpele: 9 })).toMatchObject({ mood: 'rest', game: 'sarpele', mode: 'endless' });
  });

  it('with no hearts, a child who plays the games of the older ones is not sent to the little ones’', () => {
    expect(today(played({ sarpele: 3, bolidul: 2 }, { hearts: 0 }), { sarpele: 9, bolidul: 8 })).toMatchObject({ mood: 'rest', game: 'sarpele', mode: 'endless' });
  });

  it('with no hearts it never offers a level that needs one (the way back from its rest screen led here again)', () => {
    // Isteții and Turnirul are made of levels only, and a level there costs a heart
    for (const id of ['istetii', 'turnirul']) {
      const kind = Object.fromEntries(GAMES.filter((g) => g.gentle).map((g) => [g.id, hubProgress(emptyData(), g).total]));
      const t = today(played({ [id]: 3, perechile: 2, ...kind }, { hearts: 0 }), { [id]: 9, perechile: 1 });
      expect(t).toMatchObject({ mood: 'rest', game: 'perechile', mode: 'endless' });
      const one = today(played({ [id]: 3 }, { hearts: 0 }), { [id]: 9 });
      expect(one.mode === 'endless' || GAMES.find((g) => g.id === one.game)!.gentle).toBe(true);
      expect(today(played({ [id]: 3 }), { [id]: 9 })).toMatchObject({ game: id, mode: 'level' });
    }
    // a gentle game's levels open all the same, so a small child goes on with it
    expect(today(played({ baia: 3 }, { hearts: 0 }), { baia: 9 })).toMatchObject({ mood: 'go', game: 'baia', mode: 'level', level: 4 });
  });

  it('the hub knows the gentle games as their modules do', async () => {
    for (const g of GAMES) expect([g.id, !!g.gentle]).toEqual([g.id, !!(await g.load()).gentle]);
  }, 60_000);

  it('the day’s goal reached is said, and the next level is still there', () => {
    expect(today(played({ sarpele: 3 }, { xpToday: 25 }))).toEqual({ mood: 'done', game: 'sarpele', mode: 'level', level: 4 });
  });

  it('a finished game gives way to a new one; with every game finished, a record is there to pass', () => {
    expect(today(played({ sarpele: 24 }))).toMatchObject({ mood: 'new', game: 'autostrada', level: 1 });
    const d = played(Object.fromEntries(GAMES.map((g) => [g.id, g.levelCount])));
    expect(today(d)).toMatchObject({ mood: 'go', mode: 'endless' });
  });
});
