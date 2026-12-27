import { GAMES, type GameMeta } from '@/games/registry';
import { MAX_LEVEL_HELP, selectDailyGoal, selectDaysAway, selectHearts, type GamificationData } from '@/platform/gamification';
import { activityOf, hubProgress, orderGames, statusOf, type HubEntry } from './progress';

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
  /** It stands in the place of a level that beats the child. */
  eased: boolean;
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

/** Whether an open level of the game has beaten the child so often that all the help there is has been given. */
export const isStuck = (data: GamificationData, gameId: string): boolean =>
  Object.values(data.games[gameId]?.levels ?? {}).some((l) => !l.completed && !l.skipped && (l.help ?? 0) >= MAX_LEVEL_HELP);

/**
 * A game that asks for no hearts, for the screen that says there are none: the one of them played last, else, beside a
 * game for the small ones, one not tried yet; none for an older child, who would be sent to the little ones' games.
 */
export function heartless(data: GamificationData, game: GameMeta, played: Readonly<Record<string, number>>): GameMeta | undefined {
  const open = GAMES.filter((g) => g.gentle && g.id !== game.id && statusOf(hubProgress(data, g)) !== 'done');
  const known = open.filter((g) => activityOf(data, g.id) > 0).sort((a, b) => (played[b.id] ?? 0) - (played[a.id] ?? 0));
  return known[0] ?? (game.facets.ages.includes('3-6') ? open[0] : undefined);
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
  // a level lost again and again, with all its help given, waits in the list and on its path while another game goes on:
  // the card led back to the same wall day after day (D-263). With nothing else under way, or not one win in the whole
  // app (D-262), a game that cannot be lost comes first; for older children, whose games all can, one not tried yet
  const stuck = (e: G) => isStuck(data, e.game.id);
  const free = under.filter((e) => !stuck(e));
  const late = (list: readonly G[]) => list.reduce<G | undefined>((a, e) => (a && a.lastPlayed >= e.lastPlayed ? a : e), undefined);
  const walls = under.filter(stuck);
  const fits = (e: G) => status(e) === 'new' && !tried(e) && walls.some((w) => w.game.facets.ages.some((age) => e.game.facets.ages.includes(age)));
  const never = data.stats.wins === 0 && order.every((e) => e.progress.done === 0);
  const eased = !walls.length || (free.length && !never) ? undefined
    : never ? late(open.filter((e) => e.game.gentle && !stuck(e))) : open.find((e) => e.game.gentle && fits(e)) ?? open.find(fits);
  // with no hearts, a game that asks for none, the one under way or a new one for the same age, before an endless run of the
  // game that took them (D-274): whoever has won before was sent back into it, and whoever had not was offered the kind one
  const last = late(order.filter((e) => status(e) === 'progress' || tried(e)));
  // (not a child who plays the older ones' games: see `heartless`)
  const old = started.some((e) => !e.game.facets.ages.includes('3-6'));
  const kind = !rest || eased || !last || old ? undefined : late(under.filter((e) => e.game.gentle && !stuck(e)))
    ?? open.find((e) => e.game.gentle && status(e) === 'new' && !tried(e) && e.game.facets.ages.some((age) => last.game.facets.ages.includes(age)));
  const entry = eased ?? kind ?? late(free) ?? late(under) ?? open.find((e) => status(e) === 'new') ?? open.find(endless) ?? order[0]!;
  const mode = endless(entry) && (rest || status(entry) === 'done') ? 'endless' : 'level';
  const goal = selectDailyGoal(data, now);
  const mood: TodayMood = started.length === 0 && data.stats.runs === 0 ? 'first'
    : (selectDaysAway(data, now) ?? 0) >= AWAY_DAYS ? 'back'
      : rest && mode === 'endless' ? 'rest'
        : goal.met ? 'done'
          : tried(entry) ? 'again'
            : status(entry) === 'new' && (started.length > 0 || eased || kind) ? 'new' : 'go';
  return { mood, entry, mode, level: Math.min(entry.progress.done + 1, entry.progress.total), eased: !!eased || (!!kind && status(kind) === 'new') };
}
