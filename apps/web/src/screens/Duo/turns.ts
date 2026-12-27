import type { Difficulty, GameOutcome } from '@/games/kit/types';
import { liliesFor, type Played } from './match';

/*
 * One turn of „În doi” in each game that fits: how it ends, and what opens its lilies. A run without end lasts from a
 * quarter of a minute to more than four, and a child of five waits for one at most, so a turn has a length of its own.
 */

/** A game of movement: a turn is this long. */
export const TURN_MS = 40_000;
/** ... and then up to this much more, for the next good thing to end on. */
export const GRACE_MS = 4_000;
/** A game of thinking ends by its own acts; however long a child thinks, not later than this. */
export const MOST_MS = 75_000;
/** A step that brings this much is a good thing: the smallest fruit of every game (metres and near misses bring less). */
export const GOOD_THING = 10;

/** What a turn reads of a game's run; every engine keeps these three, and counters of its own. */
export interface Run { status: string; score?: number; timeMs?: number; [counter: string]: unknown }

export type Marks = readonly [number, number, number, number];

export interface TurnRule {
  /** A game of thinking: the acts a turn is made of, which counters of the run they are, and whether the last one has come to rest. */
  acts?: { of: number; from: readonly string[]; rest?(run: Run): boolean };
  /** What opens the lilies when it is not the score: a counter of the run. It is also what is told at the end. */
  opens?: string;
  /** What is told at the end, when it is neither that nor what the game reports as food: a counter of the run. */
  tells?: string;
  /** The row worth telling at the end, where the game has one a child sees. */
  row?: 'maxCombo' | 'maxLength';
  /** How long a turn of movement is, when it is not `TURN_MS` (a test's is shorter). */
  ms?: number;
  /**
   * Two can play it at once, a half of the screen each: it tells where its figure is and draws the other's (kit/duel.ts,
   * `Half`). `one`: at one pace, because another pace is another course, and the two would not see each other on it (a road,
   * the snake's field); `own`: each at their own, on boards that are the same at every pace.
   */
  both?: 'one' | 'own';
  /**
   * The marks where both play at once, when they are others: half a screen's board and a run that never ends give other
   * points. Set by what two simulated children made at one tablet (150 to 1400): a small one's round opens one lily,
   * a good one four, and nobody none.
   */
  atOnce?: Readonly<Record<Difficulty, Marks>>;
  /** Each child gets a course of their own: the second would have seen the cards, or the answer. */
  own?: true;
  /** Where the second, the third, the fourth and the fifth lily open, at each pace. */
  marks: Readonly<Record<Difficulty, Marks>>;
}

/**
 * The marks come from simulated children (17 games, three paces, eighty courses each): on Calm from what a child of
 * four or five does in a turn there, on Classic and Turbo from what one of eight does, half way between its fifths and
 * even steps up to a good turn. A small child on Calm and an older one on Classic then open 3.6 lilies a turn each.
 */
export const TURNS: Readonly<Record<string, TurnRule>> = {
  sarpele: {
    both: 'one', row: 'maxLength', marks: { calm: [1150, 1600, 2000, 2400], classic: [580, 1000, 1350, 1700], turbo: [780, 1300, 1900, 2400] },
    atOnce: { calm: [250, 600, 1100, 1700], classic: [250, 550, 950, 1450], turbo: [250, 550, 950, 1500] },
  },
  autostrada: {
    both: 'one', marks: { calm: [520, 710, 910, 1180], classic: [890, 1200, 1560, 1930], turbo: [1760, 2310, 2850, 3480] },
    atOnce: { calm: [150, 450, 800, 1150], classic: [250, 800, 1300, 1800], turbo: [500, 1400, 2600, 3500] },
  },
  racheta: {
    both: 'one', marks: { calm: [300, 440, 580, 710], classic: [570, 760, 950, 1160], turbo: [630, 850, 1060, 1280] },
    atOnce: { calm: [60, 200, 500, 1000], classic: [80, 250, 600, 1100], turbo: [80, 280, 700, 1200] },
  },
  dealuri: {
    both: 'one', marks: { calm: [1850, 2240, 2630, 3000], classic: [1580, 2060, 2490, 2900], turbo: [1250, 1590, 1910, 2320] },
    atOnce: { calm: [600, 1700, 2600, 3300], classic: [200, 1000, 2200, 3200], turbo: [150, 800, 1900, 2800] },
  },
  bolidul: {
    both: 'one', marks: { calm: [420, 600, 820, 1000], classic: [1260, 1800, 2320, 2890], turbo: [920, 1700, 2220, 2790] },
    atOnce: { calm: [500, 850, 1150, 1500], classic: [650, 1300, 2100, 2900], turbo: [700, 1500, 2400, 3300] },
  },
  norisor: {
    both: 'one', marks: { calm: [450, 620, 810, 1010], classic: [640, 990, 1280, 1590], turbo: [470, 950, 1350, 1640] },
    atOnce: { calm: [250, 650, 1050, 1450], classic: [300, 900, 1450, 2000], turbo: [300, 900, 1500, 2100] },
  },
  goana: { both: 'one', marks: { calm: [2500, 3400, 4070, 4780], classic: [3000, 4130, 5030, 6190], turbo: [3520, 4500, 5420, 6360] } },
  zidul: {
    both: 'own', marks: { calm: [120, 180, 240, 340], classic: [180, 260, 350, 480], turbo: [240, 330, 450, 610] },
    atOnce: { calm: [100, 170, 240, 340], classic: [130, 220, 330, 470], turbo: [170, 280, 410, 580] },
  },
  cartitele: {
    both: 'one', row: 'maxCombo', marks: { calm: [660, 910, 1140, 1360], classic: [990, 1300, 1580, 1880], turbo: [1340, 1690, 2120, 2510] },
    atOnce: { calm: [300, 600, 850, 1050], classic: [400, 750, 1100, 1450], turbo: [300, 900, 1500, 2100] },
  },
  culesul: {
    both: 'own', marks: { calm: [710, 920, 1120, 1290], classic: [1320, 1810, 2310, 2840], turbo: [1790, 2460, 3160, 3970] },
    atOnce: { calm: [250, 500, 850, 1250], classic: [450, 1000, 1700, 2500], turbo: [450, 1000, 1750, 2700] },
  },
  perechile: {
    acts: { of: 9, from: ['turns'], rest: (run) => (run.picked as unknown[]).length === 0 }, opens: 'foundAll', own: true, row: 'maxCombo',
    marks: { calm: [5, 7, 8, 9], classic: [4, 5, 6, 7], turbo: [4, 5, 6, 7] },
  },
  livada: {
    both: 'own', acts: { of: 8, from: ['movesMade'], rest: (run) => run.phase === 'idle' }, marks: { calm: [750, 1260, 1630, 2110], classic: [380, 610, 790, 1000], turbo: [380, 610, 790, 1000] },
    atOnce: { calm: [350, 1000, 2000, 3200], classic: [240, 600, 1200, 2000], turbo: [240, 600, 1200, 2000] },
  },
  cosurile: { acts: { of: 14, from: ['movesTotal'] }, opens: 'doneTotal', own: true, marks: { calm: [2, 3, 4, 5], classic: [3, 4, 5, 6], turbo: [2, 3, 4, 5] } },
  peticele: { acts: { of: 11, from: ['placed'] }, tells: 'beds', marks: { calm: [110, 250, 400, 560], classic: [250, 450, 590, 780], turbo: [380, 590, 830, 1050] } },
  turnul: {
    both: 'own', acts: { of: 16, from: ['built', 'slips'], rest: (run) => run.phase === 'moving' }, row: 'maxCombo', marks: { calm: [340, 430, 530, 630], classic: [430, 560, 680, 800], turbo: [310, 410, 500, 620] },
    atOnce: { calm: [300, 650, 1100, 1600], classic: [250, 550, 950, 1450], turbo: [250, 500, 850, 1350] },
  },
  bulele: {
    both: 'own', acts: { of: 10, from: ['fired'], rest: (run) => !(run.shot as { on?: boolean } | undefined)?.on }, row: 'maxCombo', marks: { calm: [650, 1050, 1400, 2100], classic: [600, 1000, 1250, 1700], turbo: [420, 830, 1250, 1600] },
    atOnce: { calm: [450, 1050, 1850, 3000], classic: [350, 950, 1400, 2150], turbo: [160, 820, 1550, 2350] },
  },
  trosc: { acts: { of: 8, from: ['done'], rest: (run) => run.phase === 'after' && (run.wait as number) <= 1 }, row: 'maxCombo', marks: { calm: [700, 920, 1110, 1310], classic: [960, 1190, 1400, 1620], turbo: [1010, 1290, 1540, 1800] } },
};

export const ruleOf = (game: string): TurnRule | undefined => TURNS[game];
/** The rule as both at once play by it: for one time that is the same for both, also in a game of acts (the quicker child would wait for the other). */
export const atOnce = (whole: TurnRule): TurnRule => {
  if (!whole.acts && !whole.atOnce) return whole;
  const { acts: _, ...rule } = whole;
  return { ...rule, marks: rule.atOnce ?? rule.marks };
};
/** The same turn cut short, for seeing a whole match quickly in a build with the developer's tools: `n` seconds, or `n` acts. */
export const shortened = (rule: TurnRule, n: number): TurnRule => ({ ...rule, ms: n * 1000, ...(rule.acts ? { acts: { ...rule.acts, of: Math.min(rule.acts.of, n) } } : {}) });

/**
 * What a player who asked for help takes along, free: every kind that makes a game gentler, none that makes points
 * (`double`, `magnet`). Each game takes those of them it has (`pickBoosts`).
 */
export const HELP = ['chance', 'shield', 'slow', 'hints', 'peek', 'mistakes', 'time', 'moves', 'seedling'] as const;

const numberIn = (run: Run, counter: string): number => (typeof run[counter] === 'number' ? (run[counter] as number) : 0);
const actsIn = (rule: TurnRule, run: Run) => (rule.acts?.from ?? []).reduce((sum, counter) => sum + numberIn(run, counter), 0);

/** What opens the lilies: the score, or the counter the game's rule names. */
export const pointsOf = (rule: TurnRule, run: Run): number => (rule.opens ? numberIn(run, rule.opens) : run.score ?? 0);

/** How much of the turn is behind, from 0 to 1: for the ring that empties round the player's face. */
export function spent(rule: TurnRule, run: Run): number {
  const time = (run.timeMs ?? 0) / (rule.acts ? MOST_MS : rule.ms ?? TURN_MS);
  return Math.min(1, rule.acts ? Math.max(actsIn(rule, run) / rule.acts.of, time) : time);
}

/** Whether the turn ends with this step; `gain`: what the step added to the score. */
export function isTurnOver(rule: TurnRule, run: Run, gain: number): boolean {
  const time = run.timeMs ?? 0;
  const whole = rule.ms ?? TURN_MS;
  if (!rule.acts) return time >= whole + GRACE_MS || (time >= whole && gain >= GOOD_THING);
  if (time >= MOST_MS + GRACE_MS) return true;
  return (time >= MOST_MS || actsIn(rule, run) >= rule.acts.of) && (rule.acts.rest?.(run) ?? true);
}

/** What the turn just played leaves behind; `marks`: those it was played to (match.ts, `marksFor`). */
export function playedIn(rule: TurnRule, pace: Difficulty, marks: readonly number[], run: Run | null, outcome: Pick<GameOutcome, 'score' | 'foodEaten' | 'maxCombo' | 'maxLength'>): Played {
  const told = rule.opens ?? rule.tells;
  const points = run ? pointsOf(rule, run) : rule.opens ? 0 : outcome.score;
  return {
    lilies: liliesFor(marks, points),
    plain: liliesFor(rule.marks[pace], points),
    points,
    count: told ? (run ? numberIn(run, told) : 0) : outcome.foodEaten ?? 0,
    row: rule.row ? outcome[rule.row] ?? 0 : 0,
  };
}
