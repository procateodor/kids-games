import { randInt, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { halfOf, lineOf, roundOf, shapeOf } from './layout';
import { FRIENDS, THINGS, THING_OF, type BoardSpec, type Card, type FaceId, type GameConfig, type Difficulty, type GameState, type LoseCause, type PairsEvent } from './types';

/** The simulation's fixed step: 60 a second. Only time passes in a step (the clock, the look at two cards that differ, a trade of places); a card turns the moment it is pressed (`turn`). */
export const STEP_MS = 1000 / 60;
/** How long two cards that differ stay up to be looked at, unless the next press turns them back sooner. */
export const LOOK_MS = 1100;
/** Endless: the pause between a finished board and the next deal (a press ends it sooner). */
export const BETWEEN_MS = 1200;
/** How long two cards are marked before they trade places, so the trade can be followed. */
export const SWAP_WARN_MS = 1400;
/** A trade leaves the board alone once fewer cards than this still lie face down: there is nothing left to mix up. */
export const SWAP_MIN_CARDS = 4;
/** A pair's points (times the row of pairs without a mistake, to `MAX_MULTIPLIER`), and the points for each second a board is finished under its par. */
export const POINTS = { pair: 10, party: 20, second: 2 } as const;
export const MAX_MULTIPLIER = 5;
/** The par for speed: this long for every pair of the board. */
export const SPEED_PAR_MS = 6000;

/** How long a lantern shines. A clock waits meanwhile: there is something to look at. */
export const LIGHT_MS = 2600;
/** Endless: a board of this many pairs has a lantern, and one of so many has two. */
export const LANTERN_FROM = 5;
export const LANTERNS_FROM = 10;
/**
 * Endless: after every so many boards the party table (D-254). A small one, shown before it is played; the clock
 * stands, a try that differs is never a mistake, and the row of pairs waits as it is: every pair is worth the same, so
 * luck there does not make a score.
 */
export const PARTY_EVERY = 4;
export const PARTY: BoardSpec = { pairs: 4, kind: 'same', peekMs: 2500 };

/** Nothing happened: one shared list, so a step in which nothing happens makes no new one. */
const NONE: readonly PairsEvent[] = Object.freeze([]) as readonly PairsEvent[];

function shuffled<T>(s: HasRng, list: readonly T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    const t = out[i]!; out[i] = out[j]!; out[j] = t;
  }
  return out;
}

/**
 * The two faces of each pair of a board. Two the same: the friends first (a small board is a few of them, in any
 * order), and the friends' things once a board has more pairs than there are friends. A friend and their thing: as many
 * friends as the board has pairs.
 */
function facesFor(s: HasRng, spec: BoardSpec): Array<readonly [FaceId, FaceId]> {
  const friends = shuffled(s, FRIENDS);
  if (spec.kind === 'belong') return friends.slice(0, spec.pairs).map((who) => [who, THING_OF[who]] as const);
  const faces: FaceId[] = spec.pairs <= friends.length ? friends.slice(0, spec.pairs) : [...friends, ...shuffled(s, THINGS).slice(0, spec.pairs - friends.length)];
  return faces.map((f) => [f, f] as const);
}

/** The most pairs a board can have: every friend and every thing once. */
export const MAX_PAIRS = FRIENDS.length + THINGS.length;

/** The table covered in neighbours, two and two, at random: each slot in turn takes the one beside it or the one under it; a try that leaves one over starts again. */
function neighbours(s: HasRng, pairs: number): Array<[number, number]> {
  const [long, short] = shapeOf(pairs);
  for (;;) {
    const taken: boolean[] = [];
    const out: Array<[number, number]> = [];
    for (let slot = 0; slot < pairs * 2; slot++) {
      if (taken[slot]) continue;
      const beside = slot % long < long - 1 && !taken[slot + 1] ? slot + 1 : -1;
      const under = slot + long < long * short ? slot + long : -1;
      const to = beside < 0 ? under : under < 0 || randInt(s, 2) ? beside : under;
      if (to < 0) break;
      taken[slot] = taken[to] = true;
      out.push([slot, to]);
    }
    if (out.length === pairs) return out;
  }
}

/** Every card's slot, partner after partner: all over the table, or as the board's rule lays them. */
function slotsFor(s: HasRng, { pairs, lay }: BoardSpec): number[] {
  const all = shuffled(s, Array.from({ length: pairs * 2 }, (_, i) => i));
  if (!lay) return all;
  if (lay === 'near') return shuffled(s, neighbours(s, pairs)).flatMap((two) => shuffled(s, two));
  const first = all.filter((slot) => !halfOf(slot, pairs).half);
  const second = all.filter((slot) => halfOf(slot, pairs).half);
  return first.flatMap((slot, i) => [slot, lay === 'halves' ? second[i]! : halfOf(slot, pairs)[lay]]);
}

/** Lays board `board` on the table: its pairs, over the slots (`slotsFor`); shown for the peek where the board has one. */
function deal(s: GameState, board: number): void {
  // (the party table comes between two boards of the list: it takes no board's place)
  s.party = s.sinceParty >= PARTY_EVERY;
  if (s.party) { s.sinceParty = 0; s.parties++; }
  const spec = s.party ? PARTY : s.cfg.boards[Math.min(board - s.parties, s.cfg.boards.length - 1)]!;
  const faces = facesFor(s, spec);
  const slots = slotsFor(s, spec);
  // (which pairs carry a lantern is drawn aside: the deal itself is the one the seed has always given)
  const many = spec.lanterns ?? (s.cfg.mode !== 'endless' || s.party || spec.pairs < LANTERN_FROM ? 0 : spec.pairs < LANTERNS_FROM ? 1 : 2);
  const lit = new Set(many ? shuffled({ rng: s.rng ^ 0x5bd1e995 }, faces.map((_, i) => i)).slice(0, many) : []);
  // a board with no peek of its own is shown for a moment while the boost of the peek lasts (D-174)
  const boosted = spec.peekMs <= 0 && s.peeksLeft > 0;
  if (boosted) s.peeksLeft--;
  const peekMs = boosted ? boostPeekMs(spec.pairs) : spec.peekMs;
  const peek = peekMs > 0;
  const cards: Card[] = [];
  faces.forEach(([a, b], pair) => {
    for (const face of [a, b]) {
      const slot = slots[cards.length]!;
      const up = peek && (!spec.wave || lineOf(slot, spec.pairs) === 0);
      cards.push({ id: cards.length, face, pair, slot, up, matched: false, seen: up, lantern: lit.has(pair) });
    }
  });
  s.board = board;
  s.spec = spec;
  s.cards = cards;
  s.stage = peek ? 'peek' : 'play';
  s.stageUntilMs = peek ? s.timeMs + peekMs : 0;
  s.picked = [];
  s.hideAtMs = 0;
  s.lit = [];
  s.litUntilMs = 0;
  s.boardMs = 0;
  s.found = 0;
  s.swap = null;
  s.nextSwapMs = s.timeMs + peekMs + s.cfg.swapEveryMs;
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, status: 'playing', cause: null,
    rng: cfg.seed | 0, tick: 0, timeMs: 0,
    board: 0, spec: cfg.boards[0]!, cards: [], stage: 'play', stageUntilMs: 0,
    picked: [], hideAtMs: 0, boardMs: 0,
    clockMs: cfg.clockMs, turns: 0, turnsLeft: cfg.turnLimit,
    found: 0, foundAll: 0, mistakes: 0, streak: 0, maxStreak: 0, score: 0, boardsDone: 0,
    swap: null, nextSwapMs: 0, peeksLeft: 0, lit: [], litUntilMs: 0, lanterns: 0, party: false, sinceParty: 0, parties: 0, extraMistakes: 0,
  };
  deal(s, 0);
  return s;
}

/** The boosts of Perechile's endless runs (D-174): the peek everywhere; two more mistakes in calm, more time where a clock runs. */
export const BOOSTS: Record<Difficulty, readonly BoostKind[]> = { calm: ['peek', 'mistakes'], classic: ['peek', 'time'], turbo: ['peek', 'time'] };
/** The peek's boost: this many boards with no peek of their own are shown, each for a moment that grows with the board. */
export const BOOST_PEEK_BOARDS = 3;
export const boostPeekMs = (pairs: number): number => 1500 + 250 * pairs;
/** The time boost adds this much to the clock at the start (past its usual top, once). */
export const BOOST_TIME_MS = 20_000;
export const BOOST_MISTAKES = 2;

/**
 * A run's boosts, before its first step (D-174). The peek shows the next three boards that have none of their own
 * (the first one at once, where it has none); the time goes on the clock; the mistakes on the budget. A boost a run
 * cannot use (time with no clock, mistakes with no budget) does nothing.
 */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'time' && s.cfg.clockMs) s.clockMs += BOOST_TIME_MS;
    else if (b === 'mistakes' && s.cfg.mistakeBudget) s.extraMistakes += BOOST_MISTAKES;
    else if (b === 'peek') {
      s.peeksLeft = BOOST_PEEK_BOARDS;
      if (s.stage === 'play' && s.spec.peekMs <= 0 && !s.cards.some((c) => c.up || c.matched)) {
        // the board on the table is the first of them: shown now, as a deal with a peek would show it
        s.peeksLeft--;
        for (const c of s.cards) { c.up = true; c.seen = true; }
        s.stage = 'peek';
        s.stageUntilMs = s.timeMs + boostPeekMs(s.spec.pairs);
        s.nextSwapMs = s.stageUntilMs + s.cfg.swapEveryMs;
      }
    }
  }
}

/** The card that makes a pair with `card`. */
export const partnerOf = (s: GameState, card: Card): Card => s.cards.find((c) => c.pair === card.pair && c.id !== card.id)!;
/** The card lying in `slot`. */
export const cardAt = (s: GameState, slot: number): Card | undefined => s.cards.find((c) => c.slot === slot);
/** The points a pair is worth after `streak` pairs in a row without a mistake (this one counted). */
export const pairPoints = (streak: number): number => POINTS.pair * Math.min(MAX_MULTIPLIER, Math.max(1, streak));

function endPeek(s: GameState, ev: PairsEvent[]): void {
  for (const c of s.cards) c.up = false;
  s.stage = 'play';
  s.nextSwapMs = s.timeMs + s.cfg.swapEveryMs;
  ev.push({ type: 'peekEnd' });
}

/** Turns the two that differ face down again. */
function hide(s: GameState, ev: PairsEvent[]): void {
  const [a, b] = s.picked as [number, number];
  s.cards[a]!.up = false;
  s.cards[b]!.up = false;
  s.picked = [];
  s.hideAtMs = 0;
  ev.push({ type: 'down', a, b });
}

function lose(s: GameState, cause: LoseCause, ev: PairsEvent[]): void {
  s.status = 'lost';
  s.cause = cause;
  ev.push({ type: 'lose', cause });
}

/** The second card of a try makes a pair with the first. */
function pair(s: GameState, a: Card, b: Card, ev: PairsEvent[]): void {
  a.matched = b.matched = true;
  s.picked = [];
  s.found++;
  s.foundAll++;
  if (!s.party) s.streak++;
  s.maxStreak = Math.max(s.maxStreak, s.streak);
  const points = s.party ? POINTS.party : pairPoints(s.streak);
  s.score += points;
  // (a clock the boost of time wound past its top keeps what it has: a pair never takes time away)
  if (s.cfg.clockPerPairMs) s.clockMs = Math.max(s.clockMs, Math.min(s.cfg.clockCapMs, s.clockMs + s.cfg.clockPerPairMs));
  ev.push({ type: 'pair', a: a.id, b: b.id, streak: s.streak, points });
  // a card that was about to trade places has found its pair: the trade is off
  if (s.swap && (s.swap.a === a.id || s.swap.b === a.id || s.swap.a === b.id || s.swap.b === b.id)) {
    s.swap = null;
    s.nextSwapMs = s.timeMs + s.cfg.swapEveryMs;
    ev.push({ type: 'swapOff' });
  }
  // the pair's lantern shows what lies face down round its two cards. What it shows does not count as seen: it is a
  // gift to the memory, and never the reason a try becomes a mistake
  if (a.lantern) {
    s.lanterns++;
    const round = new Set([...roundOf(a.slot, s.spec.pairs), ...roundOf(b.slot, s.spec.pairs)]);
    const ids = s.cards.filter((c) => round.has(c.slot) && !c.matched).map((c) => c.id);
    if (ids.length) {
      s.lit = ids;
      s.litUntilMs = s.timeMs + LIGHT_MS;
      ev.push({ type: 'light', ids });
    }
  }
  if (s.found < s.spec.pairs) return;
  // the board is done: points for every second under its par
  // (none at the party table: nobody hurries there)
  const bonus = s.party ? 0 : POINTS.second * Math.max(0, Math.floor((s.spec.pairs * SPEED_PAR_MS - s.boardMs) / 1000));
  s.score += bonus;
  s.boardsDone++;
  if (s.cfg.mode === 'endless' && !s.party) s.sinceParty++;
  if (s.swap) { s.swap = null; ev.push({ type: 'swapOff' }); }
  ev.push({ type: 'boardDone', board: s.board, bonus });
  if (s.cfg.mode === 'adventure') {
    s.status = 'won';
    ev.push({ type: 'win' });
  } else {
    s.stage = 'between';
    s.stageUntilMs = s.timeMs + BETWEEN_MS;
  }
}

/**
 * The second card of a try differs from the first. It is a mistake when the player had seen enough to know better:
 * the first card's partner had been shown before (and another card was turned), or the second card itself had been
 * (and was known not to be the partner). Turning a card nobody has seen is how the board is learnt, and costs nothing.
 * A mistake ends the row of pairs and, where a clock runs, takes a little off it.
 */
function miss(s: GameState, a: Card, b: Card, ev: PairsEvent[]): void {
  const mistake = !s.party && (partnerOf(s, a).seen || b.seen);
  b.seen = true;
  s.picked = [a.id, b.id];
  s.hideAtMs = s.timeMs + LOOK_MS;
  if (mistake) {
    s.mistakes++;
    s.streak = 0;
    if (s.cfg.clockMs) s.clockMs = Math.max(0, s.clockMs - s.cfg.clockPerMistakeMs);
  }
  ev.push({ type: 'miss', a: a.id, b: b.id, mistake });
  if (s.cfg.mistakeBudget && s.mistakes >= s.cfg.mistakeBudget + s.extraMistakes) lose(s, 'mistakes', ev);
  else if (s.cfg.clockMs && s.clockMs <= 0) lose(s, 'time', ev);
  else if (s.cfg.turnLimit && s.turnsLeft <= 0) lose(s, 'turns', ev);
}

/**
 * A press on card `id`, acted on at once (the picture answers in the same frame). While every card is shown for the
 * peek, a press ends the peek. While two that differ are being looked at, a press turns them back at once and, when it
 * was on a third card, turns that one: no press waits and none is lost. Between two boards a press brings the next deal.
 */
export function turn(s: GameState, id: number): readonly PairsEvent[] {
  if (s.status !== 'playing') return NONE;
  if (s.stage === 'between') { s.stageUntilMs = s.timeMs; return NONE; }
  const ev: PairsEvent[] = [];
  if (s.stage === 'peek') { endPeek(s, ev); return ev; }
  const card = s.cards[id];
  if (!card || card.matched) return NONE;
  if (s.picked.length === 2) {
    const shown = s.picked.includes(id);
    hide(s, ev);
    if (shown) return ev;
  }
  if (card.up) return ev.length ? ev : NONE;
  card.up = true;
  ev.push({ type: 'up', id });
  const first = s.picked.length === 1 ? s.cards[s.picked[0]!]! : null;
  if (!first) {
    card.seen = true;
    s.picked = [id];
    return ev;
  }
  s.turns++;
  if (s.cfg.turnLimit) s.turnsLeft--;
  if (first.pair === card.pair) { card.seen = true; pair(s, first, card, ev); } else miss(s, first, card, ev);
  return ev;
}

/** Two cards are marked to trade places, or the two marked ones do. */
function trade(s: GameState, ev: PairsEvent[] | null): PairsEvent[] | null {
  if (s.swap) {
    if (s.timeMs < s.swap.atMs) return ev;
    const a = s.cards[s.swap.a]!;
    const b = s.cards[s.swap.b]!;
    const slot = a.slot; a.slot = b.slot; b.slot = slot;
    s.swap = null;
    s.nextSwapMs = s.timeMs + s.cfg.swapEveryMs;
    (ev ??= []).push({ type: 'swap', a: a.id, b: b.id });
    return ev;
  }
  if (s.timeMs < s.nextSwapMs) return ev;
  const down = s.cards.filter((c) => !c.matched && !c.up);
  // too few left to mix up, or all of them one pair: look again in a second
  if (down.length < SWAP_MIN_CARDS) { s.nextSwapMs = s.timeMs + 1000; return ev; }
  // a card the player has seen, where there is one (a trade of two cards nobody has seen changes nothing), and a card of another pair
  const seen = down.filter((c) => c.seen);
  const a = (seen.length ? seen : down)[randInt(s, (seen.length ? seen : down).length)]!;
  const others = down.filter((c) => c.pair !== a.pair);
  if (!others.length) { s.nextSwapMs = s.timeMs + 1000; return ev; }
  const b = others[randInt(s, others.length)]!;
  s.swap = { a: a.id, b: b.id, atMs: s.timeMs + SWAP_WARN_MS };
  (ev ??= []).push({ type: 'swapWarn', a: a.id, b: b.id });
  return ev;
}

/** A peek that goes along the table: the line whose turn it is lies face up, the one before it is turned back. */
function nextLine(s: GameState): readonly PairsEvent[] {
  const { pairs, peekMs } = s.spec;
  const lines = shapeOf(pairs)[0];
  const line = Math.min(lines - 1, Math.floor(((peekMs - (s.stageUntilMs - s.timeMs)) * lines) / peekMs));
  let turned = false;
  for (const c of s.cards) {
    const up = lineOf(c.slot, pairs) === line;
    if (up !== c.up) turned = true;
    c.up = up;
    if (up) c.seen = true;
  }
  return turned ? [{ type: 'peekLine', line }] : NONE;
}

/** One step of time. Nothing here turns a card up: it ends the peek, turns back two that differ, runs the clock, trades places, and (endless) deals the next board. */
export function tick(s: GameState): readonly PairsEvent[] {
  if (s.status !== 'playing') return NONE;
  s.tick++;
  s.timeMs += STEP_MS;
  if (s.stage === 'between') {
    if (s.timeMs < s.stageUntilMs) return NONE;
    deal(s, s.board + 1);
    return [{ type: 'deal', board: s.board, party: s.party }];
  }
  if (s.stage === 'peek') {
    if (s.timeMs < s.stageUntilMs) return s.spec.wave ? nextLine(s) : NONE;
    const ev: PairsEvent[] = [];
    endPeek(s, ev);
    return ev;
  }
  s.boardMs += STEP_MS;
  let ev: PairsEvent[] | null = null;
  if (s.hideAtMs && s.timeMs >= s.hideAtMs) hide(s, ev ??= []);
  if (s.litUntilMs && s.timeMs >= s.litUntilMs) { s.lit = []; s.litUntilMs = 0; (ev ??= []).push({ type: 'lightEnd' }); }
  if (s.cfg.clockMs && !s.litUntilMs && !s.party) {
    s.clockMs -= STEP_MS;
    if (s.clockMs <= 0) {
      s.clockMs = 0;
      lose(s, 'time', ev ??= []);
      return ev;
    }
  }
  if (s.cfg.swapEveryMs) ev = trade(s, ev);
  return ev ?? NONE;
}
