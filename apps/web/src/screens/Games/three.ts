import type { GameMeta } from '@/games/registry';
import { dayCount } from './growth';
import { statusOf, type HubEntry } from './progress';

type Entry = HubEntry & { game: GameMeta };
export type Why = 'new' | 'friend';
const DAY = 86_400_000;

/**
 * Three games for today, beside the one the first card opens: the list of 26 is long, and a child met the same few at
 * its top every day. One or two not tried yet, for the ages of the games this child plays, and of another kind than the
 * last one; and one they liked and have not played for the longest. The calendar picks among them (the same all day, others
 * tomorrow, nothing by chance), so each game has its turn. With nothing left untried they are three of all the games by
 * the calendar: the three longest unplayed stood there day after day, under „tomorrow there are others” (D-263).
 */
export function threeFor(entries: readonly Entry[], now: number, today: string): Array<{ entry: Entry; why: Why }> {
  const day = dayCount(now);
  const tried = entries.filter((e) => statusOf(e.progress) !== 'new');
  const last = tried.reduce<Entry | undefined>((a, b) => (a && a.lastPlayed >= b.lastPlayed ? a : b), undefined);
  // the ages of what they play: a game for one band alone says which; the ones for both say nothing
  const alone = (band: string) => tried.filter((e) => e.game.facets.ages.length === 1 && e.game.facets.ages[0] === band).length;
  const [small, big] = [alone('3-6'), alone('7-10')];
  const fits = (e: Entry) => (big > small ? e.game.facets.ages.includes('7-10') : small > big || big === 0 ? e.game.facets.ages.includes('3-6') : true);
  const turn = (list: readonly Entry[]) => list[day % list.length];

  const free = entries.filter((e) => e.game.id !== today && e.game.id !== last?.game.id);
  const old = free.filter((e) => tried.includes(e) && now - e.lastPlayed > DAY).sort((a, b) => a.lastPlayed - b.lastPlayed || a.index - b.index).slice(0, 3);
  const friend = turn(old);
  const untried = free.filter((e) => !tried.includes(e));
  const fresh = [...untried.filter(fits), ...untried.filter((e) => !fits(e))].slice(0, Math.max(3, untried.filter(fits).length));
  const out: Array<{ entry: Entry; why: Why }> = [];
  const first = turn(fresh);
  if (first) out.push({ entry: first, why: 'new' });
  if (friend) out.push({ entry: friend, why: 'friend' });
  // then a new one of another kind than the first, else whatever is left, the one longest unplayed first
  const rest = fresh.filter((e) => e !== first);
  const second = turn(rest.filter((e) => e.game.facets.domains[0] !== first?.game.facets.domains[0])) ?? turn(rest);
  if (second) out.splice(1, 0, { entry: second, why: 'new' });
  // (every other one from the day's place in the ring, for one that is passed over today not to be tomorrow's)
  if (!untried.length) {
    // (those with a level still to win, while there are enough of them for two days: a finished game has its place in the list)
    const open = tried.filter((e) => statusOf(e.progress) !== 'done');
    const ring = [...(open.length >= 8 ? open : tried)].sort((a, b) => a.index - b.index);
    out.length = 0;
    for (const third of [0, 1, 2]) {
      const from = day + Math.floor((ring.length * third) / 3);
      const pick = ring.map((_, k) => ring[(from + 2 * k) % ring.length]!).find((e) => free.includes(e) && !out.some((o) => o.entry === e));
      if (pick) out.push({ entry: pick, why: 'friend' });
    }
  }
  for (const e of [...free].sort((a, b) => a.lastPlayed - b.lastPlayed || a.index - b.index)) {
    if (out.length >= 3) break;
    if (!out.some((o) => o.entry === e)) out.push({ entry: e, why: tried.includes(e) ? 'friend' : 'new' });
  }
  return out.slice(0, 3);
}
