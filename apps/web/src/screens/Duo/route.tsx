import { Navigate } from 'react-router';
import { gamePath, type GameMeta } from '@/games/registry';
import { Duo } from './Duo';
import { ruleOf } from './turns';

/** The page of a game played by two; a game that does not fit yet leads to its own page. */
export async function duoRoute(game: GameMeta) {
  const rule = ruleOf(game.id);
  if (!rule) return { Component: () => <Navigate to={gamePath(game.slug)} replace /> };
  const module = await game.load();
  return { Component: () => <Duo game={game} module={module} rule={rule} /> };
}
