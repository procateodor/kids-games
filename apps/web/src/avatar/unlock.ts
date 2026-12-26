import { GAMES } from '@/games/registry';
import { fullPages, selectGameTotals, type GamificationData } from '@/platform/gamification';
import { DRAWERS, type DrawerId, type Need, type Piece, type Wardrobe } from './types';

/**
 * The pieces won by playing: how far the child is on the way to each, which are theirs, which are new. All of it is read
 * from the stars and the stickers already on record; nothing is counted anew, and the way is the same for everyone and always said. A
 * piece the page has told of, and one bought (`buy.ts`), stays the child's (`won`, store.ts), also when the progress on
 * the device is deleted.
 */

/** A piece's name in the store's list of those won. */
export const pieceKey = (drawer: DrawerId, id: string): string => `${drawer}/${id}`;

/** The stars won in all the games, as the child's collection counts them. */
export const starsInAll = (data: GamificationData): number => GAMES.reduce((n, g) => n + selectGameTotals(data, g.id).stars, 0);

/** How far the child is on the way to a piece: the stars there are, of those it asks for, and in which game (all of them without one); `gems`: it is bought, and both are gems; `pages`: both are full pages of the album. */
export interface Way { have: number; of: number; game?: string; gems?: true; pages?: true }

export function wayTo(need: Need, data: GamificationData): Way {
  if ('gems' in need) return { have: Math.min(need.gems, data.gems), of: need.gems, gems: true };
  if ('pages' in need) return { have: Math.min(need.pages, fullPages(data.stickers)), of: need.pages, pages: true };
  if (!('game' in need)) return { have: Math.min(need.stars, starsInAll(data)), of: need.stars };
  return { have: Math.min(need.stars, selectGameTotals(data, need.game).stars), of: need.stars, game: need.game };
}
/** Its stars are there. What is bought never arrives by itself. */
const arrived = (need: Need, data: GamificationData): boolean => { const { have, of, gems } = wayTo(need, data); return !gems && have >= of; };
/** A piece of a game this version does not have cannot be reached, so it is not shown. */
export const canCome = ({ need }: Piece): boolean => !need || !('game' in need) || GAMES.some((g) => g.id === need.game);

export interface Won { drawer: DrawerId; piece: Piece }

/** The pieces that are earned, drawer by drawer. */
const earned = (w: Wardrobe): Array<Won & { need: Need }> =>
  DRAWERS.flatMap((drawer) => w.drawers[drawer].flatMap((piece) => (piece.need ? [{ drawer, piece, need: piece.need }] : [])));

/** Whether a piece may be worn: free, won before, or its stars are there. */
export type Owns = (drawer: DrawerId, piece: Piece) => boolean;
export const ownedBy = (data: GamificationData, won: readonly string[]): Owns =>
  (drawer, piece) => !piece.need || won.includes(pieceKey(drawer, piece.id)) || arrived(piece.need, data);

/** The pieces won since the page last told of any. */
export const newlyWon = (w: Wardrobe, data: GamificationData, won: readonly string[]): Won[] =>
  earned(w).filter(({ drawer, piece, need }) => !won.includes(pieceKey(drawer, piece.id)) && arrived(need, data)).map(({ drawer, piece }) => ({ drawer, piece }));

/**
 * The piece nearest to being won: in a game the child already plays before one not tried yet, then the fewest stars
 * left (a page of the album counts as a dozen); of two alike, the first in the wardrobe. Never one for gems: that is a wish, not a way. Nothing when all are won.
 */
export function nextPiece(w: Wardrobe, data: GamificationData, won: readonly string[]): (Won & { way: Way }) | null {
  const owns = ownedBy(data, won);
  const ways = earned(w).filter(({ drawer, piece, need }) => !('gems' in need) && canCome(piece) && !owns(drawer, piece)).map(({ drawer, piece, need }) => ({ drawer, piece, way: wayTo(need, data) }));
  const known = ({ way }: { way: Way }) => (way.have > 0 ? 0 : 1);
  const left = ({ way }: { way: Way }) => (way.of - way.have) * (way.pages ? 12 : 1);
  return ways.sort((a, b) => known(a) - known(b) || left(a) - left(b))[0] ?? null;
}
