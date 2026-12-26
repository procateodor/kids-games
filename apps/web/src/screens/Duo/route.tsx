import { Navigate } from 'react-router';
import { openCloset } from '@/avatar/useCloset';
import { gamePath, type GameMeta } from '@/games/registry';
import { Duo } from './Duo';
import { anyMade } from './kids';
import { ruleOf } from './turns';

/** The page of a game played by two; a game that does not fit yet leads to its own page. */
export async function duoRoute(game: GameMeta) {
  const rule = ruleOf(game.id);
  if (!rule) return { Component: () => <Navigate to={gamePath(game.slug)} replace /> };
  // (the children who have made a character play as it: the drawings come with the page, or, should they not come, friends play)
  const [module] = await Promise.all([game.load(), anyMade() && openCloset().catch(() => null)]);
  return { Component: () => <Duo game={game} module={module} rule={rule} /> };
}
