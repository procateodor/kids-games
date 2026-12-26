import { describe, expect, it } from 'vitest';
import { PAGE_STICKERS, emptyData, type GamificationData } from '@/platform/gamification';
import { testWardrobe as w } from '@/test/wardrobe';
import { canCome, newlyWon, nextPiece, ownedBy, pieceKey, starsInAll, wayTo } from './unlock';

/** A child with so many levels of three stars in each game. */
const child = (levels: Record<string, number>): GamificationData => ({
  ...emptyData(),
  games: Object.fromEntries(Object.entries(levels).map(([id, n]) => [id, {
    levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, { stars: 3 as const, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {},
  }])),
});
const hat = (id: string) => w.drawers.hat.find((p) => p.id === id)!;
const keys = (list: ReturnType<typeof newlyWon>) => list.map(({ drawer, piece }) => pieceKey(drawer, piece.id));

describe('the way to a piece', () => {
  it('counts the stars of its game, or of all of them, and never past what is asked', () => {
    const data = child({ racheta: 1, sarpele: 3 });
    expect(wayTo({ game: 'racheta', stars: 6 }, data)).toEqual({ have: 3, of: 6, game: 'racheta' });
    expect(wayTo({ stars: 20 }, data)).toEqual({ have: 12, of: 20 });
    expect(wayTo({ game: 'sarpele', stars: 6 }, data)).toEqual({ have: 6, of: 6, game: 'sarpele' });
    expect(starsInAll(data)).toBe(12);
  });

  it('counts nothing for a level begun and not finished, and is 0 in a game nobody has played', () => {
    const data = child({ racheta: 2 });
    data.games.racheta!.levels['u1-1']!.completed = false;
    expect(wayTo({ game: 'racheta', stars: 6 }, data).have).toBe(3);
    expect(wayTo({ game: 'a-game-of-tomorrow', stars: 6 }, data).have).toBe(0);
  });

  it('counts gems for what is bought, which never comes by itself, however many there are', () => {
    const rich = { ...emptyData(), gems: 500 };
    expect(wayTo({ gems: 60 }, { ...rich, gems: 25 })).toEqual({ have: 25, of: 60, gems: true });
    expect(newlyWon(w, rich, [])).toEqual([]);
    expect(ownedBy(rich, [])('glasses', w.drawers.glasses[2]!)).toBe(false);
    expect(ownedBy(emptyData(), ['glasses/threeD'])('glasses', w.drawers.glasses[2]!)).toBe(true);
  });

  it('counts the full pages of the album: all of a game’s stickers, and a page begun is none', () => {
    const page = (game: string, n = PAGE_STICKERS) => Array.from({ length: n }, (_, i) => `${game}/${i}`);
    const data = { ...emptyData(), stickers: [...page('sarpele'), ...page('racheta', 3)] };
    expect(wayTo({ pages: 3 }, data)).toEqual({ have: 1, of: 3, pages: true });
    expect(wayTo({ pages: 3 }, { ...data, stickers: [...data.stickers, 'racheta/3', ...page('zidul'), ...page('goana')] }).have).toBe(3);
  });

  it('is not there for a piece of a game this version does not have', () => {
    expect(['racheta', 'a-game-of-tomorrow'].map((game) => canCome({ id: 'x', name: { ro: 'x', en: 'x' }, need: { game, stars: 9 } }))).toEqual([true, false]);
  });
});

describe('whose a piece is', () => {
  it('free ones are everybody’s, the others come with their stars', () => {
    const [before, after] = [ownedBy(child({ racheta: 1 }), []), ownedBy(child({ racheta: 2 }), [])];
    expect(before('hat', hat('cap'))).toBe(true);
    expect([before('hat', hat('helmet')), after('hat', hat('helmet'))]).toEqual([false, true]);
  });

  it('one won stays won when the progress on the device is deleted', () => {
    const owns = ownedBy(emptyData(), ['hat/helmet']);
    expect([owns('hat', hat('helmet')), owns('hat', hat('crown'))]).toEqual([true, false]);
  });
});

describe('what is new', () => {
  it('is every piece won since the page last told of any, each once', () => {
    const data = child({ racheta: 2, baia: 2, sarpele: 3 });
    expect(keys(newlyWon(w, data, []))).toEqual(['hat/helmet', 'hat/crown', 'clothes/apron']);
    expect(keys(newlyWon(w, data, ['hat/helmet', 'clothes/apron']))).toEqual(['hat/crown']);
    expect(newlyWon(w, data, ['hat/helmet', 'hat/crown', 'clothes/apron'])).toEqual([]);
    expect(newlyWon(w, emptyData(), [])).toEqual([]);
  });
});

describe('the next piece to win', () => {
  const next = (levels: Record<string, number>, won: string[] = []) => { const n = nextPiece(w, child(levels), won); return n && [pieceKey(n.drawer, n.piece.id), n.way.of - n.way.have]; };

  it('is one of a game the child plays before one not tried, the nearest first', () => {
    expect(next({ baia: 1 })).toEqual(['clothes/apron', 3]);
    expect(next({ baia: 1, sarpele: 5 })).toEqual(['hat/crown', 2]);
  });

  it('is the first in the wardrobe before any play, and nothing when all are won', () => {
    expect(next({})).toEqual(['hat/helmet', 6]);
    expect(next({ racheta: 9, baia: 9, bolidul: 9, cartitele: 9 })).toBeNull();
    expect(next({}, ['hat/helmet', 'hat/crown', 'clothes/apron', 'back/jetpack', 'pal/mole'])).toBeNull();
  });
});
