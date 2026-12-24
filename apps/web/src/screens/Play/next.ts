import { playLevelPath } from '@/games/paths';

/**
 * „The next level”, as an address (`/joaca/<slug>/nivel/urmatorul`): the hub offers it without loading a game's level
 * list to name the level; the play screen, which has the list, goes on to the level itself.
 */
export const NEXT_LEVEL = 'urmatorul';
export const playNextPath = (slug: string) => playLevelPath(slug, NEXT_LEVEL);
