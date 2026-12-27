import { GAMES_PATH } from '@/games/paths';

/** The page of the games for two, and one of them played by two. */
export const DUO_PATH = `${GAMES_PATH}in-doi/`;
export const duoPath = (slug: string): string => `/joaca/${slug}/in-doi`;

/**
 * The games two can play: those with a run without end that the shared parts lead (turns.ts has a rule for each, and a
 * test holds the two together). Their ids alone, for the pages that only ask whether a game is one of them.
 */
const FOR_TWO = 'sarpele autostrada racheta dealuri bolidul norisor goana zidul cartitele culesul perechile livada cosurile peticele turnul bulele trosc'.split(' ');
export const fitsTwo = (game: string): boolean => FOR_TWO.includes(game);
/** Those of them both can play at the same time on a screen large enough (turns.ts, `both`; the same test holds them together). */
const BOTH = ['sarpele', 'goana', 'autostrada', 'bolidul', 'racheta', 'norisor', 'zidul', 'culesul', 'cartitele', 'turnul', 'dealuri', 'bulele', 'livada'];
export const playsAtOnce = (game: string): boolean => BOTH.includes(game);
/** What a card marked „Amândoi deodată” hands the page it opens: two who have never chosen otherwise find that way chosen. */
export const AT_ONCE = { atOnce: true } as const;
