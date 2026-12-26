import { GAMES, type GameMeta } from '@/games/registry';
import type { QuestKind } from '@/platform/gamification';

/**
 * The quests that not every game can answer, and games of the endless mode where a child meets what they ask for at
 * once („Fă un combo x5” never said where). The others (XP, levels, minutes) are done anywhere and name no game.
 */
export const QUEST_GAMES: Partial<Record<QuestKind, readonly string[]>> = {
  food: ['sarpele', 'culesul', 'goana', 'autostrada', 'trosc'],
  // (not the snake: its short run meets one power or none, these meet three and more)
  powerUps: ['culesul', 'autostrada', 'zidul', 'goana'],
  combo: ['sarpele', 'goana', 'autostrada', 'cartitele', 'trosc'],
  length: ['sarpele'],
};

/**
 * The game to do a quest in: of those that answer it, the one this child played last, else the first. „Joacă 2 jocuri
 * diferite” leads to a game for every age not played `today`, never met before if there is one, else the one left longest.
 */
export function questGame(kind: QuestKind, played: Readonly<Record<string, number>>, today: readonly string[] = []): GameMeta | null {
  if (kind === 'games') {
    const left = GAMES.filter((g) => !today.includes(g.id) && g.facets.ages.includes('3-6'));
    return left.length ? left.reduce((a, b) => ((played[b.id] ?? 0) < (played[a.id] ?? 0) ? b : a)) : null;
  }
  const ids = QUEST_GAMES[kind];
  if (!ids) return null;
  const id = ids.reduce((a, b) => ((played[b] ?? 0) > (played[a] ?? 0) ? b : a));
  return GAMES.find((g) => g.id === id) ?? null;
}

/** Endless games whose start panel sells no boosts (they have a shop of their own, with coins of their own; or, the words, nothing that a boost would make better). */
export const NO_BOOSTS: readonly string[] = ['stropii', 'eroii', 'cuvintel'];

/** The game whose boosts the gems' card leads to: the endless one this child played last, else the first. */
export function boostGame(played: Readonly<Record<string, number>>): GameMeta {
  return GAMES.filter((g) => g.facets.modes.includes('endless') && !NO_BOOSTS.includes(g.id)).reduce((a, b) => ((played[b.id] ?? 0) > (played[a.id] ?? 0) ? b : a));
}
