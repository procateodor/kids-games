import { QUESTS_PER_DAY } from './constants';
import { intBetween, rng } from './random';
import { daysBetween } from './time';
import type { GamificationData, Outcome } from './types';

export type QuestKind = 'xp' | 'perfectLevels' | 'wins' | 'food' | 'powerUps' | 'playMs' | 'combo' | 'length';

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
  { id: 'perfect-2', kind: 'perfectLevels', target: 2, chest: [15, 30] },
  { id: 'wins-3', kind: 'wins', target: 3, chest: [10, 20] },
  { id: 'food-50', kind: 'food', target: 50, chest: [10, 25] },
  { id: 'food-100', kind: 'food', target: 100, chest: [20, 35] },
  { id: 'powerups-3', kind: 'powerUps', target: 3, chest: [10, 20] },
  { id: 'play-10', kind: 'playMs', target: 10 * 60_000, chest: [10, 20] },
  { id: 'combo-5', kind: 'combo', target: 5, chest: [10, 25] },
  { id: 'length-25', kind: 'length', target: 25, chest: [10, 25] },
];

/** Kinds whose progress is the best single run rather than a sum. */
const BEST_OF: ReadonlySet<QuestKind> = new Set(['combo', 'length']);

/**
 * The kinds in a ring: a day takes the next three, so no kind comes back the day after („Mâine vin misiuni noi”: drawn
 * freely, two days in three had one of yesterday's quests, and one kind stayed up to eight days). The kinds any game
 * answers alternate with those that need a certain game, so every day has one for a child of the gentlest games; minutes,
 * the longest of them, stand by the combo, which those games know too.
 */
const RING: readonly QuestKind[] = ['xp', 'length', 'wins', 'food', 'playMs', 'combo', 'perfectLevels', 'powerUps'];

/** The day's quests: the same three all day on every device. */
export function dailyQuests(day: string): QuestDef[] {
  const n = daysBetween('2026-01-01', day) || 0;
  const random = rng(`quests:${day}`);
  return Array.from({ length: QUESTS_PER_DAY }, (_, i) => {
    const kind = RING[(((n * QUESTS_PER_DAY + i) % RING.length) + RING.length) % RING.length];
    const sizes = QUEST_POOL.filter((q) => q.kind === kind);
    return sizes[Math.floor(random() * sizes.length)]!;
  });
}

export const chestGems = (day: string, q: QuestDef): number => intBetween(rng(`chest:${day}:${q.id}`), q.chest[0], q.chest[1]);

/** The gems still in the chests of finished quests nobody opened: a new day adds them by itself (D-216). */
export const unopenedGems = (q: Quests): number =>
  dailyQuests(q.day).reduce((n, d) => (q.claimed.includes(d.id) || (q.progress[d.id] ?? 0) < d.target ? n : n + chestGems(q.day, d)), 0);

/** How much an outcome (with its total XP, bonuses included) adds to a kind. */
export function contribution(kind: QuestKind, o: Outcome, xp: number): number {
  switch (kind) {
    case 'xp': return xp;
    case 'perfectLevels': return o.mode === 'adventure' && o.won && o.stars === 3 ? 1 : 0;
    case 'wins': return o.mode === 'adventure' && o.won ? 1 : 0;
    case 'food': return o.mode === 'endless' ? o.foodEaten : 0;
    case 'powerUps': return o.powerUpsUsed;
    case 'playMs': return o.durationMs;
    case 'combo': return o.maxCombo ?? 0;
    case 'length': return o.maxLength;
  }
}

type Quests = GamificationData['quests'];

/** The quests' record for `day` (a new day starts empty). */
export const questsFor = (q: Quests, day: string): Quests => (q.day === day ? q : { day, progress: {}, claimed: [] });

export function progressQuests(q: Quests, o: Outcome, xp: number): { quests: Quests; changes: { id: string; from: number; to: number; target: number; completed: boolean }[] } {
  const progress = { ...q.progress };
  const changes = [];
  for (const def of dailyQuests(q.day)) {
    const from = progress[def.id] ?? 0;
    const add = contribution(def.kind, o, xp);
    const to = Math.min(def.target, BEST_OF.has(def.kind) ? Math.max(from, add) : from + add);
    if (to === from) continue;
    progress[def.id] = to;
    changes.push({ id: def.id, from, to, target: def.target, completed: from < def.target && to >= def.target });
  }
  return { quests: { ...q, progress }, changes };
}

export interface QuestView extends QuestDef {
  progress: number;
  done: boolean;
  claimed: boolean;
}

export const questViews = (q: Quests): QuestView[] =>
  dailyQuests(q.day).map((d) => {
    const progress = q.progress[d.id] ?? 0;
    return { ...d, progress, done: progress >= d.target, claimed: q.claimed.includes(d.id) };
  });
