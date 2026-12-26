import type { GameMeta } from '@/games/registry';
import { MAX_LEVEL_HELP, selectDailyGoal, selectDaysAway, selectHearts, type GamificationData } from '@/platform/gamification';
import { activityOf, orderGames, statusOf, type HubEntry } from './progress';

/**
 * What the hub's first card says and opens. A child had to find their game in a list of 25, then its level on the path,
 * then its card, then START; this names one thing to play now, one tap away, in the words the moment asks for:
 * `first` nobody has played here yet; `back` a child after some days away (never what was lost, only what is kept);
 * `rest` no hearts, so a run that wins one back; `done` the day's goal is reached, a good place to stop too;
 * `again` tried and not won yet (nobody is told „welcome” twice);
 * `new` every game started is finished; `go` all other times.
 */
export type TodayMood = 'first' | 'back' | 'rest' | 'done' | 'again' | 'new' | 'go';

export interface Today<G> {
  mood: TodayMood;
  entry: G;
  /** The next level of its path, or an endless run (every level done, or no hearts for one). */
  mode: 'level' | 'endless';
  /** The number of that level along the whole path, from 1. */
  level: number;
}

/** Away this many days: a warm word on the way in (a weekend off is no absence). */
export const AWAY_DAYS = 3;

/** Away this many days: the hand has forgotten, so an easy start is offered too. */
export const WARM_DAYS = 14;

/** The furthest level won in a game (`u3-4`): the warm-up of a child back after weeks; nothing before the first is won. */
export function lastWon(data: GamificationData, gameId: string): string | null {
  const place = (id: string) => { const [, unit = 0, at = 0] = (/^u(\d+)-(\d+)$/.exec(id) ?? []).map(Number); return unit * 1000 + at; };
  const won = Object.entries(data.games[gameId]?.levels ?? {}).filter(([id, l]) => l.completed && place(id) > 0).map(([id]) => id);
  return won.sort((a, b) => place(b) - place(a))[0] ?? null;
}

export function todayOf<G extends HubEntry & { game: GameMeta }>(data: GamificationData, entries: readonly G[], now: number): Today<G> {
  const endless = (e: G) => e.game.facets.modes.includes('endless');
  const order = orderGames(entries, 'progress', 'ro');
  const status = (e: G) => statusOf(e.progress);
  const started = order.filter((e) => status(e) !== 'new');
  // the game under way; else one not tried yet; else, with everything finished, one with a record to pass
  // (with no hearts, only of those that can be played then: a game of levels that need one led to its rest screen, and
  // „another game” there led back to this card)
  const rest = selectHearts(data, now).adventureLocked;
  const open = rest ? order.filter((e) => endless(e) || (e.game.gentle && status(e) !== 'done')) : order;
  // (a game tried and not won yet is under way too: a child who lost at Autostrada was sent to Șarpele)
  const tried = (e: G) => status(e) === 'new' && activityOf(data, e.game.id) > 0;
  const under = open.filter((e) => status(e) === 'progress' || tried(e));
  // (a level lost again and again, with all its help given, waits in the list while another game goes on: the card led
  // back to the same wall day after day, D-263)
  const stuck = (e: G) => Object.values(data.games[e.game.id]?.levels ?? {}).some((l) => !l.completed && (l.help ?? 0) >= MAX_LEVEL_HELP);
  const free = under.filter((e) => !stuck(e));
  const going = free.length ? free : under;
  const entry = going.find((e) => going.every((o) => o.lastPlayed <= e.lastPlayed)) ?? open.find((e) => status(e) === 'new') ?? open.find(endless) ?? order[0]!;
  const mode = endless(entry) && (rest || status(entry) === 'done') ? 'endless' : 'level';
  const goal = selectDailyGoal(data, now);
  const mood: TodayMood = started.length === 0 && data.stats.runs === 0 ? 'first'
    : (selectDaysAway(data, now) ?? 0) >= AWAY_DAYS ? 'back'
      : rest && mode === 'endless' ? 'rest'
        : goal.met ? 'done'
          : tried(entry) ? 'again'
            : status(entry) === 'new' && started.length > 0 ? 'new' : 'go';
  return { mood, entry, mode, level: Math.min(entry.progress.done + 1, entry.progress.total) };
}
