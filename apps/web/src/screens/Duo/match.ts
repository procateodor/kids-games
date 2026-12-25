/*
 * A match of „În doi”: two children, one device, three turns each. Pure rules, no screen and no clock.
 *
 * Points are never compared: two paces, or a child of four and one of eight, have no points in common. Every turn opens
 * up to five water lilies, by marks set for each game at each pace (turns.ts), and the lilies are what counts.
 */

export type Side = 'left' | 'right';
export const SIDES: readonly Side[] = ['left', 'right'];
export const across = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/** `together`: both lay one bridge; `race`: each hops along a lane of their own. */
export type Way = 'together' | 'race';

/** Turns each. */
export const ROUNDS = 3;
/** The most lilies one turn opens; the first is open from its start, so no turn brings nothing. */
export const LILIES = 5;
/** Lilies a player with help starts the match with. */
export const GIFT = 2;
/** The most lilies the one ahead gives as a head start, however uneven the two are. */
export const MOST_HEAD_START = 5;
/** How many lilies the bridge needs: the first time, and how it follows the two of them from one match to the next. */
export const BRIDGE = { first: 18, least: 14, most: 26, step: 2 } as const;

/** What a turn left behind, besides its lilies: how much was gathered, the longest row, both in the game's own terms. */
export interface Played {
  lilies: number; count: number; row: number;
  /** What opened them, in the game's own points, and how many they are by the game's marks: more than `lilies` never, fewer once the marks were eased (`marksFor`). */
  points: number; plain: number;
}

export interface Match {
  way: Way;
  /** Who began. */
  first: Side;
  /** The lilies each starts with: a gift for the one who plays with help, a head start in a race. */
  given: Readonly<Record<Side, number>>;
  /** The lilies the bridge needs. */
  bridge: number;
  /** The turns played, in the order they were. */
  turns: ReadonlyArray<Played & { side: Side }>;
  /** How often each cheered while the other played. */
  cheers: Readonly<Record<Side, number>>;
}

/** What goes on from one match of the same two to the next, while the page is open. */
export interface Between {
  /** The head start of the next race: more than 0 for the left one, less for the right one. */
  headStart: number;
  bridge: number;
}
export const FRESH: Between = { headStart: 0, bridge: BRIDGE.first };

const clamp = (v: number, least: number, most: number) => Math.max(least, Math.min(most, v));

export function newMatch(way: Way, first: Side, help: Readonly<Record<Side, boolean>>, between: Between = FRESH): Match {
  const start = way === 'race' ? between.headStart : 0;
  const given = (side: Side) => (help[side] ? GIFT : 0) + Math.max(0, side === 'left' ? start : -start);
  return { way, first, given: { left: given('left'), right: given('right') }, bridge: between.bridge, turns: [], cheers: { left: 0, right: 0 } };
}

export const isOver = (m: Match): boolean => m.turns.length >= 2 * ROUNDS;
/** Whose turn it is; once the match is over, whose it was last. */
export const whoseTurn = (m: Match): Side => (Math.min(m.turns.length, 2 * ROUNDS - 1) % 2 ? across(m.first) : m.first);
/** The round being played, from 1. */
export const roundOf = (m: Match): number => Math.min(ROUNDS, Math.floor(m.turns.length / 2) + 1);

/** The lilies a turn opened: one from its start, one more for each mark its points reached. */
export const liliesFor = (marks: readonly number[], points: number): number => 1 + marks.filter((mark) => points >= mark).length;

export const withTurn = (m: Match, played: Played): Match => (isOver(m) ? m : { ...m, turns: [...m.turns, { ...played, side: whoseTurn(m) }] });
/** `n` more cheers from the one who waited. */
export const withCheers = (m: Match, side: Side, n: number): Match => (n ? { ...m, cheers: { ...m.cheers, [side]: m.cheers[side] + n } } : m);

/**
 * The wind of a race: before the last round it carries both on, one lily each, and whoever is behind half of the way to
 * the other as well. It blows in every race, for both and with the same words, so nobody is told who is slower; and the
 * last round begins with the two near one another, whoever they are. A bridge has no need of it.
 */
export function windOf(m: Match): Readonly<Record<Side, number>> {
  if (m.way !== 'race' || m.turns.length < LAST_ROUND) return { left: 0, right: 0 };
  const gap = played(m, 'left') - played(m, 'right');
  const more = Math.round(Math.abs(gap) / 2);
  return { left: 1 + (gap < 0 ? more : 0), right: 1 + (gap > 0 ? more : 0) };
}
/** The turns before the last round. */
export const LAST_ROUND = 2 * (ROUNDS - 1);
const played = (m: Match, side: Side) => turnsOf(m, side).slice(0, ROUNDS - 1).reduce((sum, t) => sum + t.lilies, m.given[side]);

const turnsOf = (m: Match, side: Side) => m.turns.filter((t) => t.side === side);
/** The lilies a player has: what they started with, what their turns opened and what the wind brought. */
export const total = (m: Match, side: Side): number => turnsOf(m, side).reduce((sum, t) => sum + t.lilies, m.given[side] + windOf(m)[side]);
/** The lilies of both, in one bridge. */
export const laid = (m: Match): number => total(m, 'left') + total(m, 'right');
/** Who a race's crown goes to: the one farther along, or both. */
export const crowned = (m: Match): readonly Side[] => {
  const gap = total(m, 'left') - total(m, 'right');
  return gap === 0 ? SIDES : [gap > 0 ? 'left' : 'right'];
};

/**
 * What the match just played changes for the next one. In a race the one who came first gives half of the distance as a
 * head start (whoever had one gives it back the same way; what the wind brought is no one's play and does not count); the bridge grows after one that was laid to the end, and
 * shrinks after one that a friend had to finish.
 */
export function nextTime(m: Match, before: Between): Between {
  if (m.way === 'together') {
    return { ...before, bridge: clamp(m.bridge + (laid(m) >= m.bridge ? BRIDGE.step : -BRIDGE.step), BRIDGE.least, BRIDGE.most) };
  }
  const wind = windOf(m);
  const gap = total(m, 'left') - wind.left - (total(m, 'right') - wind.right);
  const half = Math.sign(gap) * Math.round(Math.abs(gap) / 2);
  return { ...before, headStart: clamp(before.headStart - half, -MOST_HEAD_START, MOST_HEAD_START) };
}

/** Something true and good about one player's match. */
export type Praise =
  /** The most gathered in one turn, or the longest row, of the two. */
  | { kind: 'most'; n: number }
  | { kind: 'row'; n: number }
  /** From the first turn to the last. */
  | { kind: 'grew'; from: number; to: number }
  | { kind: 'cheers'; n: number }
  | { kind: 'full' }
  /** Their own best, with no word about the other. */
  | { kind: 'best'; n: number }
  | { kind: 'played' };

/** A row, a crowd of cheers, a harvest, that is worth telling: „one apple in a turn” is no praise. */
const ROW = 3;
const COUNT = 3;
const CHEERS = 5;

/** All that can be said of a player, the finest first; the last is true of everyone. */
function praisesOf(m: Match, side: Side): Praise[] {
  const mine = turnsOf(m, side);
  const theirs = turnsOf(m, across(side));
  const most = (turns: typeof mine, what: 'count' | 'row') => turns.reduce((top, t) => Math.max(top, t[what]), 0);
  const [count, row] = [most(mine, 'count'), most(mine, 'row')];
  // (by the game's own marks: eased ones would praise a growth that was not there)
  const from = mine[0]?.plain ?? 0;
  const to = mine.at(-1)?.plain ?? 0;
  const all: Array<Praise | false> = [
    row >= ROW && row > most(theirs, 'row') && { kind: 'row', n: row },
    count >= COUNT && count > most(theirs, 'count') && { kind: 'most', n: count },
    to > from && { kind: 'grew', from, to },
    m.cheers[side] >= CHEERS && m.cheers[side] > m.cheers[across(side)] && { kind: 'cheers', n: m.cheers[side] },
    mine.some((t) => t.plain >= LILIES) && { kind: 'full' },
    count >= COUNT && { kind: 'best', n: count },
    { kind: 'played' },
  ];
  return all.filter((p) => p !== false);
}

/** One sentence for each. The one with fewer lilies is served first, and the two are never told the same kind of thing while there is another. */
export function praise(m: Match): Record<Side, Praise> {
  const second: Side = total(m, 'left') < total(m, 'right') ? 'left' : 'right';
  const forSecond = praisesOf(m, second)[0]!;
  const others = praisesOf(m, across(second));
  const forFirst = others.find((p) => p.kind !== forSecond.kind) ?? others[0]!;
  return second === 'left' ? { left: forSecond, right: forFirst } : { left: forFirst, right: forSecond };
}

/** The marks of a last round are never eased below this share of the game's own. */
export const LEAST_EASED = 0.5;
/**
 * The marks a turn is played to. In the last round of a race, for whoever opened at least two lilies fewer in the first
 * two, they are that child's own: what they gathered in those two opens about as many now as the other opened then, and
 * half of the distance more. Never higher than the game's, and never told: the lilies of a turn are what a child sees.
 */
export function marksFor(m: Match, marks: readonly number[]): readonly number[] {
  const side = whoseTurn(m);
  if (m.way !== 'race' || isOver(m) || m.turns.length < LAST_ROUND) return marks;
  const [mine, theirs] = [side, across(side)].map((s) => turnsOf(m, s).slice(0, ROUNDS - 1));
  const sum = (turns: typeof mine, what: 'plain' | 'points') => turns!.reduce((n, t) => n + t[what], 0);
  const behind = sum(theirs, 'plain') - sum(mine, 'plain');
  if (behind < 2) return marks;
  const share = (sum(mine, 'points') / mine!.length + 1) / Math.max(1, pointsAt(marks, Math.min(LILIES, sum(theirs, 'plain') / theirs!.length + behind / 2)));
  return marks.map((mark) => mark * Math.max(LEAST_EASED, Math.min(1, share)));
}
/** The points at which `lilies` stand open, between two marks as well. */
function pointsAt(marks: readonly number[], lilies: number): number {
  const steps = [0, ...marks];
  const i = Math.min(steps.length - 2, Math.floor(lilies) - 1);
  return steps[i]! + (steps[i + 1]! - steps[i]!) * (lilies - 1 - i);
}
