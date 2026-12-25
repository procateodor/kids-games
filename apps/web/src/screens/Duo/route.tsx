import { Navigate } from 'react-router';
import { useAvatar } from '@/avatar/store';
import { openCloset } from '@/avatar/useCloset';
import { gamePath, type GameMeta } from '@/games/registry';
import { Duo } from './Duo';
import { ruleOf } from './turns';

/** The page of a game played by two; a game that does not fit yet leads to its own page. */
export async function duoRoute(game: GameMeta) {
  const rule = ruleOf(game.id);
  if (!rule) return { Component: () => <Navigate to={gamePath(game.slug)} replace /> };
  // (a child who has made a character plays as it: its drawings come with the page, or, should they not come, a friend plays)
  const [module] = await Promise.all([game.load(), useAvatar.getState().look && openCloset().catch(() => null)]);
  return { Component: () => <Duo game={game} module={module} rule={rule} /> };
}
