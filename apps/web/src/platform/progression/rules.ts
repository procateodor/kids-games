import type { AttemptRecord, LevelProgress } from '@/platform/progress/types';

/*
 * Progression for play at home (D-119): stars per level, daily quests and personal bests. Built to bring children back
 * with things to do and to collect, never by pressure: no streak that can be lost, no penalty for a skipped day, no
 * timer, no ranking of children (personal bests only). Everything here is pure; the store is progressionStore.ts.
 */

export type Stars = 0 | 1 | 2 | 3;

/** Stars for a finished attempt: 3 with no hint and no retry, 2 with at most one of either, 1 for any finish. */
export function starsOf(a: Pick<AttemptRecord, 'hintsShown' | 'retries'>): Exclude<Stars, 0> {
  const help = a.hintsShown + a.retries;
  return help === 0 ? 3 : help <= 1 ? 2 : 1;
}

/** A level's best stars: the store's record, else its best finished attempt still in the history, else 1 if finished. */
export function levelStars(levelId: string, stored: Record<string, Stars>, levels: Record<string, LevelProgress>, history: AttemptRecord[]): Stars {
  if (stored[levelId]) return stored[levelId];
  let best: Stars = 0;
  for (const a of history) if (a.levelId === levelId && a.outcome === 'completed') best = Math.max(best, starsOf(a)) as Stars;
  return best || ((levels[levelId]?.completions ?? 0) > 0 ? 1 : 0);
}

/** The local day, „2026-12-14”: quests change at the child's midnight, not UTC's. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export type QuestKind = 'finish' | 'games' | 'perfect' | 'new' | 'nohint' | 'endless';
export interface Quest { id: string; kind: QuestKind; target: number }
const POOL: Array<Omit<Quest, 'id'>> = [
  { kind: 'finish', target: 2 }, { kind: 'finish', target: 3 }, { kind: 'games', target: 2 }, { kind: 'perfect', target: 1 },
  { kind: 'new', target: 1 }, { kind: 'nohint', target: 2 }, { kind: 'endless', target: 15 },
];

/** A small seeded generator, so a day's quests are the same on every visit and every device. */
function seeded(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

/** The day's three quests, each of a different kind; the endless one only when an endless level exists. */
export function questsFor(day: string, { endless = true } = {}): Quest[] {
  const rnd = seeded(day);
  const pool = POOL.filter((q) => endless || q.kind !== 'endless').map((q) => ({ q, k: rnd() })).sort((a, b) => a.k - b.k).map((x) => x.q);
  const picked: Array<Omit<Quest, 'id'>> = [];
  for (const q of pool) if (!picked.some((p) => p.kind === q.kind) && picked.length < 3) picked.push(q);
  return picked.map((q, i) => ({ ...q, id: `${day}:${i}:${q.kind}` }));
}

export interface DayContext {
  /** The day's attempts (local day). */
  attempts: AttemptRecord[];
  /** Levels finished for the first time that day. */
  firstToday: number;
  /** The best count reached in an endless level that day. */
  endlessBest: number;
}

/** How far a quest is: a count towards its target. */
export function questProgress(q: Quest, c: DayContext): number {
  const done = c.attempts.filter((a) => a.outcome === 'completed');
  switch (q.kind) {
    case 'finish': return done.length;
    case 'games': return new Set(c.attempts.map((a) => a.gameId)).size;
    case 'perfect': return done.filter((a) => a.hintsShown === 0 && a.retries === 0).length;
    case 'new': return c.firstToday;
    case 'nohint': return done.filter((a) => a.hintsShown === 0).length;
    case 'endless': return c.endlessBest;
  }
}

/** The day's context from the progress records. */
export function dayContext(day: string, levels: Record<string, LevelProgress>, history: AttemptRecord[], endlessBest: number): DayContext {
  const onDay = (iso: string | null) => !!iso && dayKey(new Date(iso)) === day;
  return {
    attempts: history.filter((a) => onDay(a.startedAt)),
    firstToday: Object.values(levels).filter((l) => onDay(l.firstCompletedAt)).length,
    endlessBest,
  };
}

/** The surprise a finished quest gives (D-119): one of the stickers the child has earned turns golden, chosen by the
 *  quest (the same pick on every visit), or null once all of them are golden. `earned` are level ids. */
export function rewardFor(questId: string, earned: string[], golden: string[]): string | null {
  const left = earned.filter((id) => !golden.includes(id));
  if (!left.length) return null;
  return left[Math.floor(seeded(questId)() * left.length)]!;
}
