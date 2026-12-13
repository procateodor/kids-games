import type { AgeBand, GradeId } from '@/engine-kit/types';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import type { ProgressState } from './types';

/** Number of distinct levels of a game completed at least once. */
export const completedCount = (state: ProgressState, gameId: string): number =>
  Object.values(state.levels).filter((l) => l.gameId === gameId && l.completions > 0).length;

export const isCompleted = (state: ProgressState, levelId: string): boolean => (state.levels[levelId]?.completions ?? 0) > 0;

export interface SuggestOptions { ageBand?: AgeBand; grade?: GradeId; isPlayable?: (levelId: string) => boolean }

/**
 * The level „Continuă”, the quick-launch card and „Pornește” open (doc 10 §5.4). It continues from where the
 * class last was: a class that finished level 9 is offered level 10, not level 1.
 * Step 2's band is the one the child has been playing: the band with the most plays of this game in the history, a tie
 * going to the earlier band. A single jump ahead (level 1, then the finale) then leads back to level 2, not to the first
 * level of the older band (review round 1); a child who really plays the older band is offered its next level.
 */
export function suggestedNext(state: ProgressState, index: LevelIndexEntry[], gameId: string, opts: SuggestOptions = {}): string {
  const playable = opts.isPlayable ?? (() => true);
  const all = index.filter((l) => l.gameId === gameId && playable(l.id)).sort((a, b) => a.order - b.order);
  if (all.length === 0) return index.find((l) => l.gameId === gameId)?.id ?? '';
  const levels = opts.ageBand ? all.filter((l) => l.ageBand === opts.ageBand) : all;
  if (levels.length === 0) return all[0]!.id;
  const inScope = new Set(levels.map((l) => l.id));
  const done = (id: string) => (state.levels[id]?.completions ?? 0) > 0;
  const history = state.history.filter((r) => r.gameId === gameId && inScope.has(r.levelId));

  if (history.length === 0) {                                                 // step 5
    const forGrade = opts.grade ? levels.find((l) => l.grades.includes(opts.grade!)) : undefined;
    const band = forGrade?.ageBand;
    return (band ? levels.find((l) => l.ageBand === band)! : levels[0]!).id;
  }
  const lastCompleted = history.find((r) => r.outcome === 'completed');
  if (lastCompleted) {                                                         // step 1
    const after = levels[levels.findIndex((l) => l.id === lastCompleted.levelId) + 1];
    if (after && !done(after.id)) return after.id;
  }
  const lastPlayed = levels.find((l) => l.id === history[0]!.levelId)!;
  const plays = new Map<AgeBand, number>();
  for (const r of history) {
    const band = levels.find((l) => l.id === r.levelId)!.ageBand;
    plays.set(band, (plays.get(band) ?? 0) + 1);
  }
  // `levels` is in play order, so the first band to reach the highest count is the earlier one
  const most = Math.max(...plays.values());
  const playing = levels.find((l) => plays.get(l.ageBand) === most)!.ageBand;
  return (
    levels.find((l) => l.ageBand === playing && !done(l.id)) ??               // step 2
    levels.find((l) => !done(l.id)) ??                                          // step 3
    lastPlayed                                                                  // step 4
  ).id;
}

export interface CompetencyCoverage {
  ref: string; levelsAvailable: number; levelsCompleted: number; alignment: 'direct' | 'proposed';
}

export function competencyCoverage(state: ProgressState, index: LevelIndexEntry[]): CompetencyCoverage[] {
  const map = new Map<string, CompetencyCoverage>();
  for (const l of index) {
    for (const c of l.competencies) {
      const row = map.get(c.ref) ?? { ref: c.ref, levelsAvailable: 0, levelsCompleted: 0, alignment: 'proposed' as const };
      row.levelsAvailable++;
      if (isCompleted(state, l.id)) row.levelsCompleted++;
      if (c.alignment === 'direct') row.alignment = 'direct';
      map.set(c.ref, row);
    }
  }
  return [...map.values()].sort((a, b) => a.ref.localeCompare(b.ref));
}

/** The printed rule of „A dat bătăi de cap” (doc 10 §5.4). */
export const TROUBLE_RULE = { retriesPerAttempt: 2, hintsPerAttempt: 1, abandons: 2 } as const;
export interface Difficulty { levelId: string; reasons: Array<'retries' | 'hints' | 'abandons'> }

export function difficulties(state: ProgressState): Difficulty[] {
  const out: Difficulty[] = [];
  for (const l of Object.values(state.levels)) {
    const t = l.totals;
    if (t.attempts < 1) continue;
    const reasons: Difficulty['reasons'] = [];
    if (t.retries / t.attempts >= TROUBLE_RULE.retriesPerAttempt) reasons.push('retries');
    if (t.hintsShown / t.attempts >= TROUBLE_RULE.hintsPerAttempt) reasons.push('hints');
    if (t.abandons >= TROUBLE_RULE.abandons) reasons.push('abandons');
    if (reasons.length) out.push({ levelId: l.levelId, reasons });
  }
  return out;
}

export interface ProgressSummary {
  /** Games with at least one attempt. */
  gamesPlayed: number;
  /** Distinct levels completed at least once; the same number is the sticker count. */
  levelsCompleted: number;
  /** Levels in the index (the „din 30”). */
  levelsTotal: number;
  /** Sum of every attempt's duration. */
  durationMs: number;
  /** ISO time of the newest activity, or null. */
  lastActivity: string | null;
}

/** The four tiles of the report (doc 10 §6.1). Counts and sums only: no score, no ranking. */
export function progressSummary(state: ProgressState, index: LevelIndexEntry[]): ProgressSummary {
  const known = new Set(index.map((l) => l.id));
  const levels = Object.values(state.levels).filter((l) => known.has(l.levelId));
  const last = levels.reduce<string | null>((m, l) => (m === null || l.lastPlayedAt > m ? l.lastPlayedAt : m), null);
  return {
    gamesPlayed: new Set(levels.filter((l) => l.totals.attempts > 0).map((l) => l.gameId)).size,
    levelsCompleted: levels.filter((l) => l.completions > 0).length,
    levelsTotal: index.length,
    durationMs: levels.reduce((s, l) => s + l.totals.durationMs, 0),
    lastActivity: last,
  };
}

/** Whether a level is on the „A dat bătăi de cap” list. */
export const isDifficult = (state: ProgressState, levelId: string): boolean =>
  difficulties({ ...state, levels: state.levels[levelId] ? { [levelId]: state.levels[levelId] } : {} }).length > 0;
