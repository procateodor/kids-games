import { LARGER_XP_FROM, LONG_RING_FROM, QUESTS_PER_DAY } from './constants';
import { intBetween, rng } from './random';
import { daysBetween } from './time';
import type { GamificationData, Outcome } from './types';

export type QuestKind = 'xp' | 'perfectLevels' | 'wins' | 'food' | 'powerUps' | 'playMs' | 'combo' | 'length'
  /** (D-255) Different games played, stars got, levels finished for the first time, levels won before won again, and something changed on the child's character. */
  | 'games' | 'stars' | 'newLevels' | 'replay' | 'dress';

export interface QuestDef {
  id: string;
  kind: QuestKind;
  /** In the kind's unit (XP, levels, food, power-ups, milliseconds, combo, length). */
  target: number;
  /** The chest's gems are drawn from this range, the same for everyone on the same day. */
  chest: readonly [number, number];
}

/** The pool the day's quests come from; one quest per kind a day. */
export const QUEST_POOL: readonly QuestDef[] = [
  { id: 'xp-30', kind: 'xp', target: 30, chest: [10, 20] },
  { id: 'xp-50', kind: 'xp', target: 50, chest: [15, 30] },
  { id: 'xp-80', kind: 'xp', target: 80, chest: [15, 30] },
  { id: 'perfect-2', kind: 'perfectLevels', target: 2, chest: [15, 30] },
  { id: 'wins-3', kind: 'wins', target: 3, chest: [10, 20] },
  { id: 'food-50', kind: 'food', target: 50, chest: [10, 25] },
  { id: 'food-100', kind: 'food', target: 100, chest: [20, 35] },
  { id: 'powerups-3', kind: 'powerUps', target: 3, chest: [10, 20] },
  { id: 'play-10', kind: 'playMs', target: 10 * 60_000, chest: [10, 20] },
  { id: 'combo-5', kind: 'combo', target: 5, chest: [10, 25] },
  { id: 'length-25', kind: 'length', target: 25, chest: [10, 25] },
  { id: 'games-2', kind: 'games', target: 2, chest: [10, 20] },
  { id: 'games-3', kind: 'games', target: 3, chest: [15, 30] },
  { id: 'stars-5', kind: 'stars', target: 5, chest: [10, 20] },
  { id: 'stars-8', kind: 'stars', target: 8, chest: [15, 30] },
  { id: 'new-1', kind: 'newLevels', target: 1, chest: [10, 20] },
  { id: 'new-2', kind: 'newLevels', target: 2, chest: [15, 30] },
  { id: 'replay-1', kind: 'replay', target: 1, chest: [10, 20] },
  { id: 'dress-1', kind: 'dress', target: 1, chest: [10, 20] },
];

/** Kinds whose progress is the best single run rather than a sum (the day's games are counted as they stand). */
const BEST_OF: ReadonlySet<QuestKind> = new Set(['combo', 'length', 'games']);

/**
 * The kinds in a ring: a day takes the next three, so no kind comes back the day after („Mâine vin misiuni noi”: drawn
 * freely, two days in three had one of yesterday's quests, and one kind stayed up to eight days). The kinds any game
 * answers alternate with those that need a certain game, so every day has one for a child of the gentlest games; minutes,
 * the longest of them, stand by the combo, which those games know too.
 */
const SHORT_RING: readonly QuestKind[] = ['xp', 'length', 'wins', 'food', 'playMs', 'combo', 'perfectLevels', 'powerUps'];

/**
 * The ring since D-255, of thirteen kinds: a kind comes back every fourth or fifth day (every third before). Any three
 * that follow one another hold at most one that needs a certain game (length, food, power-ups, combo), so a day always
 * has two for a child of any game and any age.
 */
const RING: readonly QuestKind[] = ['games', 'length', 'stars', 'xp', 'food', 'replay', 'wins', 'powerUps', 'dress', 'playMs', 'combo', 'newLevels', 'perfectLevels'];
/** Where the ring begins on its first day: at kinds the day before did not have. */
const RING_START = 10;

/** The day's quests: the same three all day on every device. */
export function dailyQuests(day: string): QuestDef[] {
  const long = day >= LONG_RING_FROM;
  const ring = long ? RING : SHORT_RING;
  const n = daysBetween(long ? LONG_RING_FROM : '2026-01-01', day) || 0;
  const start = n * QUESTS_PER_DAY + (long ? RING_START : 0);
  const random = rng(`quests:${day}`);
  return Array.from({ length: QUESTS_PER_DAY }, (_, i) => {
    const kind = ring[(((start + i) % ring.length) + ring.length) % ring.length];
    const sizes = QUEST_POOL.filter((q) => q.kind === kind && q.id !== (day < LARGER_XP_FROM ? 'xp-80' : 'xp-50'));
    return sizes[Math.floor(random() * sizes.length)]!;
  });
}

/**
 * The quests a record has for its day. The larger XP quest changed its size once (`LARGER_XP_FROM`), and a copy of the app
 * from before may have begun such a day with the old one: whichever of the two the record holds stays that day's, until
 * its chest is opened or the day is over, so no child gets both and none loses what they had begun.
 */
export function questsOf(q: Quests): QuestDef[] {
  const goes = (id: string, target: number): readonly boolean[] => [q.claimed.includes(id), (q.progress[id] ?? 0) >= target, (q.progress[id] ?? 0) > 0];
  return dailyQuests(q.day).map((d) => {
    if (d.id !== 'xp-80') return d;
    const old = QUEST_POOL.find((x) => x.id === 'xp-50')!;
    const [now, before] = [goes(d.id, d.target), goes(old.id, old.target)];
    // (opened counts before done, and done before begun; alike, today's)
    const by = [0, 1, 2].find((i) => now[i] || before[i]);
    return by !== undefined && before[by] && !now[by] ? old : d;
  });
}

export const chestGems = (day: string, q: QuestDef): number => intBetween(rng(`chest:${day}:${q.id}`), q.chest[0], q.chest[1]);

/** The gems still in the chests of finished quests nobody opened: a new day adds them by itself (D-216). */
export const unopenedGems = (q: Quests): number =>
  questsOf(q).reduce((n, d) => (q.claimed.includes(d.id) || (q.progress[d.id] ?? 0) < d.target ? n : n + chestGems(q.day, d)), 0);

/**
 * How much an outcome (with its total XP, bonuses included) adds to a kind. `won`: whether its level had been won before
 * the run; `games`: the day's different games, this one's among them.
 */
export function contribution(kind: QuestKind, o: Outcome, xp: number, won = false, games: readonly string[] = []): number {
  const finished = o.mode === 'adventure' && o.won;
  switch (kind) {
    case 'xp': return xp;
    case 'perfectLevels': return finished && o.stars === 3 ? 1 : 0;
    case 'wins': return finished ? 1 : 0;
    case 'food': return o.mode === 'endless' ? o.foodEaten : 0;
    case 'powerUps': return o.powerUpsUsed;
    case 'playMs': return o.durationMs;
    case 'combo': return o.maxCombo ?? 0;
    case 'length': return o.maxLength;
    case 'games': return games.length;
    case 'stars': return finished ? o.stars : 0;
    case 'newLevels': return finished && !won ? 1 : 0;
    case 'replay': return finished && won ? 1 : 0;
    // (done on the character's page: `noteDressed`)
    case 'dress': return 0;
  }
}

type Quests = GamificationData['quests'];

/** The quests' record for `day` (a new day starts empty). */
export const questsFor = (q: Quests, day: string): Quests => (q.day === day ? q : { day, progress: {}, claimed: [] });

/** `won`: whether the run's level had been won before it. */
export function progressQuests(q: Quests, o: Outcome, xp: number, won = false): { quests: Quests; changes: { id: string; from: number; to: number; target: number; completed: boolean }[] } {
  const progress = { ...q.progress };
  const changes = [];
  const games = [...new Set([...(q.games ?? []), o.gameId])];
  for (const def of questsOf(q)) {
    const from = progress[def.id] ?? 0;
    const add = contribution(def.kind, o, xp, won, games);
    const to = Math.min(def.target, BEST_OF.has(def.kind) ? Math.max(from, add) : from + add);
    if (to === from) continue;
    progress[def.id] = to;
    changes.push({ id: def.id, from, to, target: def.target, completed: from < def.target && to >= def.target });
  }
  return { quests: { ...q, progress, games }, changes };
}

/** Something was changed on the child's character: the day's quest that asks for it is done. */
export function noteDressed(q: Quests): Quests {
  const def = questsOf(q).find((d) => d.kind === 'dress');
  return !def || (q.progress[def.id] ?? 0) >= def.target ? q : { ...q, progress: { ...q.progress, [def.id]: def.target } };
}

export interface QuestView extends QuestDef {
  progress: number;
  done: boolean;
  claimed: boolean;
}

export const questViews = (q: Quests): QuestView[] =>
  questsOf(q).map((d) => {
    const progress = q.progress[d.id] ?? 0;
    return { ...d, progress, done: progress >= d.target, claimed: q.claimed.includes(d.id) };
  });
