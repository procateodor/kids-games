import { rand } from '../../kit/rng';
import { rivalMove } from './ai';
import { CALL_SOON, CROWD, EDGE, FIRM, FLOWERS, FLUSTER, LOG_SPOTS, LOUD, MOVES, SLIP, PUMP, SIG_EVERY, SIG_PACE, START, START_FAR, START_NEAR, WOBBLY, braceGain, maxBalance, maxBreath, supportOf, restGain, specOf } from './data';
import { AGI, CHA, SKL, STR, type Action, type CallBy, type Contestant, type Corner, type GameConfig, type GameEvent, type GameState, type MoveId, type MoveSpec, type Twist, type Who } from './types';

/**
 * The Tournament's rules (D-199): two contestants on a log of nine spots, a turn each, one move a turn. Nothing here
 * runs on a clock: a step only counts down the action being shown, and the child's turn waits for as long as it
 * likes. Every chance is drawn from the run's seeded generator, and `chanceOf` gives the very number the draw uses.
 */

export const STEP_MS = 1000 / 60;
/** How long things take on the screen, in steps: an action, the rival making up its mind, the splash at the end. */
export const PACE = { act: 54, think: 30, end: 80 } as const;

const EVENTS: GameEvent[] = [];
const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

/** What is different about this match (engine/levels.ts); both sides have it alike. */
const has = (cfg: GameConfig, twist: Twist): boolean => !!cfg.twists?.includes(twist);
const startOf = (cfg: GameConfig): readonly [number, number] => (has(cfg, 'far') ? START_FAR : has(cfg, 'near') ? START_NEAR : START);

function contestant(cfg: GameConfig, who: Who): Contestant {
  const stats = (who === 0 ? cfg.player : cfg.rival).stats;
  const maxB = maxBreath(stats);
  return {
    stats, pos: startOf(cfg)[who], balance: maxBalance(stats), maxBalance: maxBalance(stats), breath: has(cfg, 'tired') ? Math.ceil(maxB / 2) : maxB, maxBreath: maxB,
    braced: false, pumped: has(cfg, 'spur'), flustered: false,
  };
}

export function createGame(cfg: GameConfig): GameState {
  const first: Who = cfg.player.stats[AGI] >= cfg.rival.stats[AGI] ? 0 : 1;
  const [p0, p1] = startOf(cfg);
  return {
    cfg, rng: cfg.seed >>> 0, status: 'playing',
    side: [contestant(cfg, 0), contestant(cfg, 1)],
    turn: first, phase: 'choose', wait: first === 1 ? cfg.pace.think : 0, pick: null,
    last: { who: 0, move: 'rest', ok: true, chance: 100, from: [p0, p1], to: [p0, p1], force: 0, shift: 0, oof: 0, gain: 0, slip: 0, blocked: false, out: null, n: 0 },
    turns: 0, steady: true, sigWait: 2, sigSeen: false, out: null, call: null, landed: 0, row: 0, maxRow: 0, flowers: cfg.own ?? 0, bloom: false, timeMs: 0,
  };
}

/**
 * What one stat set against another adds to a chance, in points: by how far apart the two are for their size, so a
 * champion of the twelfth league and one of the first are judged alike.
 */
export const edge = (mine: number, theirs: number): number => (EDGE * (mine - theirs)) / (mine + theirs + 6);

/** Before the first move: the child's champion as the camp has it now, and the crowd's support for this try. */
export function equip(s: GameState, player: Corner, support: number): void {
  if (s.last.n > 0 || s.status !== 'playing') return;
  s.cfg = { ...s.cfg, player, support: clamp(support, 0, 3) };
  s.side[0] = contestant(s.cfg, 0);
  s.turn = player.stats[AGI] >= s.cfg.rival.stats[AGI] ? 0 : 1;
  s.wait = s.turn === 1 ? s.cfg.pace.think : 0;
}

/** The turns the child still has before the referee's call, and the rival's. */
export const turnsLeft = (s: GameState): number => Math.max(0, s.cfg.limit - s.turns);
export const rivalTurnsLeft = (s: GameState): number => Math.max(0, s.cfg.limit - (s.last.n - s.turns));
/** How far forward a contestant stands: the spots between it and its own end of the log. */
export const ground = (s: GameState, who: Who): number => (who === 0 ? s.side[0].pos : LOG_SPOTS - 1 - s.side[1].pos);
/**
 * The referee's call as it would go now: the one standing farther forward wins; on equal places the one with more
 * balance (the number its bar shows); if that is equal too, the child's champion.
 */
export function callFor(s: GameState): { winner: Who; by: CallBy } {
  const g = ground(s, 0) - ground(s, 1);
  if (g !== 0) return { winner: g > 0 ? 0 : 1, by: 'ground' };
  const b = s.side[0].balance - s.side[1].balance;
  if (b !== 0) return { winner: b > 0 ? 0 : 1, by: 'balance' };
  return { winner: 0, by: 'tie' };
}

/** The spots between the two (1: side by side). */
export const gap = (s: GameState): number => s.side[1].pos - s.side[0].pos;
export const wobbly = (c: Contestant): boolean => c.balance < c.maxBalance * WOBBLY;
/** Wobbling with so little breath that a tap would take the last of it: any nudge that lands makes it wave its white flag. */
export const weary = (c: Contestant): boolean => c.breath <= MOVES.tap.oof! && wobbly(c);
/** The steps the last action takes on the screen: a move of one's own is shown for longer. */
export const showing = (s: GameState): number => (s.last.move === 'sig' || s.last.move === 'own' ? Math.round(s.cfg.pace.act * SIG_PACE) : s.cfg.pace.act);
/** The move as this match has it (the signature is the rival champion's own, the other the child's champion's). */
export const moveSpec = (s: GameState, move: MoveId): MoveSpec => specOf(move, s.cfg.rival.sig, s.cfg.player.look.animal);
/** The flowers a nudge that lands opens: two for the big shove, one for any other. */
export const flowersOf = (move: MoveId): number => (move === 'shove' ? 2 : 1);
/** The child's own move is earned and waits to be made. */
export const ownReady = (s: GameState): boolean => s.cfg.own !== undefined && s.flowers >= FLOWERS;

/** Why a move cannot be made now, or null when it can: too far, too near, no breath, no room behind, or no such move. */
export function whyNot(s: GameState, who: Who, move: MoveId): 'far' | 'near' | 'breath' | 'edge' | 'none' | null {
  if (move === 'own' ? who === 1 || !ownReady(s) : move === 'sig' ? who === 0 || s.cfg.rival.sig < 0 || s.sigWait > 0 : who === 0 && !s.cfg.moves.includes(move)) return 'none';
  const m = moveSpec(s, move);
  const me = s.side[who];
  const d = gap(s);
  if (m.kind === 'walk' && m.steps! < 0) return who === 0 ? (me.pos <= 0 ? 'edge' : null) : me.pos >= LOG_SPOTS - 1 ? 'edge' : null;
  if (d < m.range[0]) return 'near';
  if (d > m.range[1]) return 'far';
  if (me.breath < m.cost) return 'breath';
  return null;
}
export const canUse = (s: GameState, who: Who, move: MoveId): boolean => whyNot(s, who, move) === null;

/**
 * The chance a move has to work now, in percent: 100 for the sure ones; for a nudge its own chance, more with skill
 * over the other's agility, after a cheer and with the crowd behind the child, less when flustered; for a cheer by
 * charm over charm. This is the number the buttons show and the number the draw uses.
 */
export function chanceOf(s: GameState, who: Who, move: MoveId): number {
  const m = moveSpec(s, move);
  // (the crowd has seen the medal: a cheer for the child's own move, ready, always works)
  if (m.base === undefined || (m.kind === 'cheer' && who === 0 && ownReady(s))) return 100;
  const me = s.side[who];
  const you = s.side[who === 0 ? 1 : 0];
  let c = m.base;
  if (m.kind === 'cheer') c += edge(me.stats[CHA], you.stats[CHA]) + (has(s.cfg, 'loud') ? LOUD : 0);
  else c += edge(me.stats[SKL], you.stats[AGI]) + (me.pumped ? PUMP : 0);
  if (me.flustered) c -= FLUSTER;
  if (who === 0) c += supportOf(s.cfg.support, s.cfg.boss);
  return clamp(Math.round(c), 5, 95);
}

/** The breath a rest gives: twice as much in fresh air. */
export const restOf = (s: GameState, who: Who): number => restGain(s.side[who].stats) * (has(s.cfg, 'air') ? 2 : 1);

/** What a nudge would take and move if it landed now: balance, spots and breath (a brace halves it). The buttons show it. */
export function nudgeOf(s: GameState, who: Who, move: MoveId): { force: number; shift: number; oof: number } {
  const m = moveSpec(s, move);
  const me = s.side[who];
  const you = s.side[who === 0 ? 1 : 0];
  let force = Math.round((m.force ?? 0) * (10 + me.stats[STR]) / 10);
  if (you.braced) force = Math.ceil(force / 2);
  const left = Math.max(0, you.balance - force);
  // how far it moves the other goes by the balance left: one that stands firm gives a spot less, one that wobbles a spot more
  // (the child's own move does its two spots even then: only a brace holds against it)
  let shift = (m.shift ?? 0) + (left >= you.maxBalance * FIRM ? (move === 'own' ? 0 : -1) : left < you.maxBalance * WOBBLY ? 1 : 0) + (left === 0 ? 1 : 0);
  if (you.braced) shift--;
  // the child's own move with the crowd on its feet (a cheer before it): a spot more
  if (move === 'own' && me.pumped && shift > 0) shift++;
  // on a wet log whoever is moved slides a spot more, but never off the end for it
  if (shift > 0 && has(s.cfg, 'wet') && shift < (who === 0 ? LOG_SPOTS - 1 - you.pos : you.pos)) shift++;
  return { force, shift: Math.max(0, shift), oof: m.oof ?? 0 };
}

/**
 * How a nudge would end the match if it landed now: the other past the end of the log, or left wobbling without a
 * breath, so it sits down and waves its white flag. Null when it would not. The buttons show it, and the rivals and
 * the bot look for it.
 */
export function endsBy(s: GameState, who: Who, move: MoveId): 'pond' | 'flag' | null {
  if (moveSpec(s, move).kind !== 'nudge') return null;
  const you = s.side[who === 0 ? 1 : 0];
  const n = nudgeOf(s, who, move);
  if (who === 0 ? you.pos + n.shift >= LOG_SPOTS : you.pos - n.shift < 0) return 'pond';
  return you.breath <= n.oof && you.balance - n.force < you.maxBalance * WOBBLY ? 'flag' : null;
}

/** The child's choice for its turn; taken at the next step. False when it is not its turn or the move cannot be made. */
export function choose(s: GameState, move: MoveId): boolean {
  if (s.status !== 'playing' || s.phase !== 'choose' || s.turn !== 0 || !canUse(s, 0, move)) return false;
  s.pick = move;
  return true;
}

/** One move made: the state after it, and what happened written into `s.last`. */
function resolve(s: GameState, who: Who, move: MoveId): void {
  const m = moveSpec(s, move);
  const other: Who = who === 0 ? 1 : 0;
  const me = s.side[who];
  const you = s.side[other];
  const dir = who === 0 ? 1 : -1;
  let ready = false;
  const lifted = me.pumped;
  const a: Action = s.last;
  a.who = who; a.move = move; a.ok = true; a.chance = chanceOf(s, who, move);
  a.from[0] = s.side[0].pos; a.from[1] = s.side[1].pos;
  a.force = 0; a.shift = 0; a.oof = 0; a.gain = 0; a.slip = 0; a.blocked = false; a.out = null; a.n++;
  // a brace holds until its maker's next turn
  me.braced = false;
  me.breath -= m.cost;
  if (m.kind === 'walk') me.pos += dir * m.steps!;
  else if (m.kind === 'rest') { a.gain = Math.min(me.maxBreath - me.breath, restOf(s, who)); me.breath += a.gain; }
  else if (m.kind === 'brace') {
    const give = m.self?.balance ? Math.round(me.maxBalance * m.self.balance) : braceGain(me.stats);
    a.gain = Math.min(me.maxBalance - me.balance, give);
    me.balance += a.gain;
    me.braced = true;
    if (m.self?.pump) me.pumped = true;
  } else if (m.kind === 'cheer') {
    a.ok = rand(s) * 100 < a.chance;
    if (a.ok) { me.pumped = true; you.flustered = true; }
    // with the medal lying ready the crowd steadies the champion too: the turn given for it is not lost
    if (a.ok && who === 0 && ownReady(s)) { a.gain = Math.min(me.maxBalance - me.balance, Math.round(me.maxBalance * CROWD)); me.balance += a.gain; }
  } else {
    // a nudge: from further away the mover first comes up beside the other
    me.pos = you.pos - dir;
    a.ok = rand(s) * 100 < a.chance;
    if (a.ok) {
      for (let hit = 0; hit < (m.hits ?? 1) && !a.out; hit++) {
        const n = nudgeOf(s, who, move);
        a.blocked ||= you.braced;
        you.balance = Math.max(0, you.balance - n.force);
        you.breath = Math.max(0, you.breath - n.oof);
        you.pos += dir * n.shift;
        a.force += n.force; a.shift += n.shift; a.oof += n.oof;
        if (you.pos < 0 || you.pos >= LOG_SPOTS) a.out = 'pond';
        // the last of its breath gone while it wobbles: it sits down and waves its white flag
        else if (you.breath <= 0 && wobbly(you)) a.out = 'flag';
        // a push walks the other back: its maker follows, and the two stay side by side
        else if (m.follow) me.pos = you.pos - dir;
      }
      if (m.fluster && !a.out) you.flustered = true;
    } else if (m.risky) {
      // a big shove that misses: its maker windmills its arms and loses a little balance
      a.slip = Math.min(me.balance, Math.round(me.maxBalance * SLIP));
      me.balance -= a.slip;
    }
    me.pumped = false;
    // (curled up after its own roll, the hedgehog stays so)
    if (m.self?.brace) me.braced = true;
  }
  me.flustered = false;
  a.to[0] = s.side[0].pos; a.to[1] = s.side[1].pos;
  if (a.out) s.out = { who: other, cause: a.out };
  if (who === 0) {
    s.turns++;
    if (m.kind === 'nudge') { if (a.ok) { s.landed++; s.row++; s.maxRow = Math.max(s.maxRow, s.row); } else s.row = 0; }
    // a flower opens for a nudge that landed; the own move takes all three, and they grow again (cheered on, the crowd's petals open the first)
    if (move === 'own') s.flowers = lifted ? 1 : 0;
    else if (s.cfg.own !== undefined && m.kind === 'nudge' && a.ok && s.flowers < FLOWERS) { s.flowers = Math.min(FLOWERS, s.flowers + flowersOf(move)); ready = s.flowers === FLOWERS; }
  } else {
    if (move === 'sig') { s.sigWait = SIG_EVERY; if (!s.sigSeen) { s.sigSeen = true; EVENTS.push({ type: 'sig' }); } }
    else if (s.sigWait > 0) s.sigWait--;
  }
  const mine = s.side[0];
  if (s.steady && wobbly(mine)) { s.steady = false; EVENTS.push({ type: 'wobbly', who: 0 }); }
  s.phase = 'act';
  s.wait = showing(s);
  EVENTS.push({ type: 'act', a });
  s.bloom = ready;
  if (ready && !a.out) EVENTS.push({ type: 'ready' });
}

/** One step. The list returned is reused: read it before the next step. */
export function tick(s: GameState): readonly GameEvent[] {
  EVENTS.length = 0;
  if (s.status !== 'playing') return EVENTS;
  s.timeMs += STEP_MS;
  if (s.phase === 'choose') {
    if (s.turn === 1) { if (--s.wait <= 0) resolve(s, 1, rivalMove(s)); }
    else if (s.pick) { const move = s.pick; s.pick = null; if (canUse(s, 0, move)) resolve(s, 0, move); }
  } else if (--s.wait <= 0) {
    if (s.phase === 'end') {
      const out = s.out!;
      s.status = out.who === 1 ? 'won' : 'lost';
      EVENTS.push({ type: s.status, cause: out.cause });
    } else if (s.out) {
      s.phase = 'end';
      s.wait = s.cfg.pace.end;
    } else if (s.last.n >= 2 * s.cfg.limit) {
      // both have had all their turns: the referee calls the match
      const call = callFor(s);
      s.out = { who: call.winner === 0 ? 1 : 0, cause: 'call' };
      s.call = call.by;
      s.phase = 'end';
      s.wait = s.cfg.pace.end + s.cfg.pace.act;
      EVENTS.push({ type: 'call', winner: call.winner, by: call.by });
    } else {
      s.turn = s.turn === 0 ? 1 : 0;
      s.phase = 'choose';
      s.wait = s.turn === 1 ? s.cfg.pace.think * (s.bloom ? 2.1 : 1) : 0;
      EVENTS.push({ type: 'turn', who: s.turn });
      if (s.turn === 0 && (turnsLeft(s) === CALL_SOON || turnsLeft(s) === 1)) EVENTS.push({ type: 'soon', left: turnsLeft(s) });
    }
  }
  return EVENTS;
}
