import { QUESTS_PATH, gamePath, playEndlessPath, playLevelPath } from '@/games/paths';
import { GAMES, type GameMeta } from '@/games/registry';
import { gameRecord, selectEndlessBest, type GamificationData } from '@/platform/gamification';
import { hubProgress, sentPace, statusOf } from '@/screens/Games/progress';
import { questGame } from '@/screens/Games/questGame';
import { DIFFICULTIES } from '@/games/kit/types';
import { playNextPath } from '@/screens/Play/next';
import { UNIT, type MedalView } from './steps';

/** Where a medal's key leads, and to which game; the album has none. */
export interface Way { to: string; game?: GameMeta }

/** The first level of a game that still has a star to give. */
function starsLeft(data: GamificationData, game: GameMeta): string | null {
  const { levels } = gameRecord(data, game.id);
  for (let n = 0; n < game.levelCount; n++) {
    const id = `u${Math.floor(n / UNIT) + 1}-${(n % UNIT) + 1}`;
    if (levels[id]?.completed && levels[id].stars < 3) return playLevelPath(game.slug, id);
  }
  return null;
}

/** The run that brings a medal nearer: on the game's own path, or for a feat in the game played last that has it to give. */
export function wayTo(m: MedalView, data: GamificationData, played: Readonly<Record<string, number>>): Way | null {
  if (!m.next) return null;
  if (m.game) return { game: m.game, to: m.next.count === 'play' ? gamePath(m.game.slug) : m.next.count === 'stars' ? starsLeft(data, m.game) ?? gamePath(m.game.slug) : playNextPath(m.game.slug) };
  const last = (fits: (g: GameMeta) => boolean) => GAMES.filter(fits).reduce<GameMeta | null>((a, g) => (!a || (played[g.id] ?? 0) > (played[a.id] ?? 0) ? g : a), null);
  const status = (g: GameMeta) => statusOf(hubProgress(data, g));
  const page = (g: GameMeta | null): Way | null => g && { game: g, to: gamePath(g.slug) };
  switch (m.feat) {
    case 'levels': {
      const g = last((x) => status(x) === 'progress');
      return g ? { game: g, to: playNextPath(g.slug) } : page(last((x) => status(x) === 'new'));
    }
    case 'perfect': {
      const g = last((x) => !!starsLeft(data, x));
      return g ? { game: g, to: starsLeft(data, g)! } : page(last((x) => status(x) !== 'done'));
    }
    case 'games': return page(GAMES.find((g) => status(g) === 'new' && g.facets.ages.includes('3-6')) ?? GAMES.find((g) => status(g) === 'new') ?? null);
    case 'endless': {
      const g = last((x) => x.facets.modes.includes('endless') && DIFFICULTIES.every((d) => selectEndlessBest(data, x.id, d) === 0));
      return g && { game: g, to: playEndlessPath(g.slug, 'calm') };
    }
    case 'food': case 'powerUps': case 'combo': {
      const g = questGame(m.feat, played);
      return g && { game: g, to: playEndlessPath(g.slug, sentPace(data, g.id)) };
    }
    case 'stickers': return { to: `${QUESTS_PATH}#album` };
    // (days in a row are not something to ask for)
    default: return null;
  }
}
