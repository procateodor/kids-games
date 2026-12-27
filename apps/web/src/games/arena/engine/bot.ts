import { MOVES, PUMP, SLIP, braceGain } from './data';
import { callFor, canUse, chanceOf, choose, endsBy, gap, moveSpec, nudgeOf, ownReady, restOf, turnsLeft, weary, wobbly } from './game';
import { STR, type GameState, type MoveId } from './types';

/**
 * The child's side played by rule (D-199), from what the screen shows: each move it could make is given a worth (a
 * nudge's chance times what it would do, a rest by the breath it gives back, a brace by the balance at stake) and the
 * best is chosen. It keeps a little breath in hand beside a rival, braces before its balance falls under a third,
 * and never spends its last breath where a nudge could find it.
 */
export function moveWorth(s: GameState, move: MoveId): number {
  const m = moveSpec(s, move);
  const me = s.side[0];
  const you = s.side[1];
  const d = gap(s);
  const br = me.breath / me.maxBreath;
  // what the rival's push would take now (a guess a child can make from the bars)
  const hit = Math.round(6 * (10 + you.stats[STR]) / 10);
  const third = me.maxBalance / 3;
  // the rival can reach the child next turn
  const near = d <= 2 && you.breath > 0;
  switch (m.kind) {
    case 'nudge': {
      const p = chanceOf(s, 0, move) / 100;
      const n = nudgeOf(s, 0, move);
      if (endsBy(s, 0, move)) return 1000 * p;
      const left = me.breath - m.cost;
      let v = p * (n.shift * 30 + (n.force / you.maxBalance) * 60 + (Math.min(n.oof, you.breath) / you.maxBreath) * 20 + (you.breath <= n.oof ? 18 : 0));
      v -= (m.cost / me.maxBreath) * 26;
      // a big miss is a stumble: dearer the nearer the balance is to a third
      if (m.risky) v -= (1 - p) * (s.steady && me.balance - me.maxBalance * SLIP - hit < third ? 60 : 8);
      // the last breath but a little spent while wobbling: a nudge then ends the match
      if (left <= MOVES.tap.oof! && me.balance - hit * 2 < third) v -= 140;
      else if (left <= 0) v -= 22;
      else if (left <= 2) v -= 8;
      return v;
    }
    case 'rest': {
      const gain = Math.min(me.maxBreath - me.breath, restOf(s, 0));
      return (gain / me.maxBreath) * 50 + (weary(me) ? 500 : me.breath <= 0 ? 60 : me.breath <= 2 ? 30 : 0) - (d === 1 && br > 0.4 ? 10 : 0);
    }
    case 'brace': {
      const gain = Math.min(me.maxBalance - me.balance, braceGain(me.stats));
      let v = (gain / me.maxBalance) * 46;
      if (near) v += 6 + (wobbly(me) ? 30 : 0) + (s.steady && me.balance - hit * 1.7 < third ? 40 : 0);
      return v;
    }
    case 'cheer': {
      if (me.pumped) return -50;
      const p = chanceOf(s, 0, move) / 100;
      return p * (PUMP * 0.45 + (near ? 9 : 2)) + (d >= 2 ? 3 : -4) - (me.breath <= 2 ? 30 : 0);
    }
    default: {
      // a step: forward when in good shape, back out of reach when wobbling
      if (m.steps! < 0) return wobbly(me) && d === 1 && me.pos >= 2 ? 14 : -30;
      const fit = br > 0.45 && me.balance > me.maxBalance * 0.5;
      if (m.steps === 2) return fit && d >= 4 ? 13 - (m.cost / me.maxBreath) * 26 : -5;
      return d === 2 ? (fit ? 9 : -6) : fit ? 12 : 4;
    }
  }
}

export function bestMove(s: GameState): MoveId {
  let best: MoveId = 'rest';
  let worth = -Infinity;
  const late = turnsLeft(s) <= 2 && callFor(s).winner === 1;
  for (const move of ownReady(s) ? [...s.cfg.moves, 'own' as const] : s.cfg.moves) {
    if (!canUse(s, 0, move)) continue;
    let v = moveWorth(s, move);
    // the last turns before the referee's call, and it would go against the child: ground is what counts
    if (late && (move === 'fwd' ? gap(s) > 1 : move === 'push')) v += 200;
    if (v > worth) { worth = v; best = move; }
  }
  return best;
}

/** The bot's move for the session's autopilot: it chooses when it is the child's turn. */
export function botMove(s: GameState): void {
  if (s.status !== 'playing' || s.phase !== 'choose' || s.turn !== 0 || s.pick) return;
  choose(s, bestMove(s));
}
