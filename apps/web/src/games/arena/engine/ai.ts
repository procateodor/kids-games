import { rand } from '../../kit/rng';
import { START } from './data';
import { callFor, canUse, chanceOf, gap, nudgeOf, rivalTurnsLeft, spent, wobbly } from './game';
import type { GameState, MoveId, Personality } from './types';

/**
 * How a rival chooses (D-199): a few plain rules a child can read in its play, coloured by its personality. The
 * careful rest early, brace when they wobble and prefer the small sure nudges; the bold shove whenever they have the
 * breath and rest only when they must (so they can be tired out); the tricky step away, cheer, and wait out a brace;
 * the showy cheer to the crowd and like the big moves. `wit` is how often a rival follows its rules at all: in the
 * first leagues it often just does something plain.
 */

/** Under this share of its breath a rival thinks of resting. */
const REST_AT: Record<Personality, number> = { careful: 0.4, tricky: 0.3, showy: 0.25, bold: 0.12 };
/** How it likes its nudges: tap, push, shove. */
const TASTE: Record<Personality, readonly [number, number, number]> = {
  careful: [0.45, 0.45, 0.1], bold: [0.1, 0.3, 0.6], tricky: [0.3, 0.4, 0.3], showy: [0.15, 0.4, 0.45],
};
const NUDGES = ['tap', 'push', 'shove'] as const;

/** A nudge by taste among those it has the breath for; null when it has breath for none. */
function nudge(s: GameState, taste: readonly [number, number, number]): MoveId | null {
  let sum = 0;
  for (let i = 0; i < 3; i++) if (canUse(s, 1, NUDGES[i]!)) sum += taste[i]!;
  if (sum <= 0) return null;
  let r = rand(s) * sum;
  for (let i = 0; i < 3; i++) {
    if (!canUse(s, 1, NUDGES[i]!)) continue;
    r -= taste[i]!;
    if (r <= 0) return NUDGES[i]!;
  }
  return 'tap';
}

/** The rival's move for its turn. Always one it can make. */
export function rivalMove(s: GameState): MoveId {
  const me = s.side[1];
  const you = s.side[0];
  const d = gap(s);
  const p = s.cfg.rival.personality;
  const ok = (m: MoveId): boolean => canUse(s, 1, m);
  const breath = me.breath / me.maxBreath;

  // its signature, most times it is ready
  if (ok('sig') && rand(s) < 0.8) return 'sig';
  // a plain turn, with no plan: a small nudge if it stands beside the child, a step otherwise
  if (rand(s) > s.cfg.rival.wit) return d > 1 ? 'fwd' : nudge(s, [0.6, 0.4, 0]) ?? 'rest';

  // its last turns before the referee's call, and the call would go against it: it comes forward, or pushes for ground
  if (rivalTurnsLeft(s) <= 2 && callFor(s).winner === 0) {
    if (d > 1 && ok('fwd')) return 'fwd';
    if (d === 1 && ok('push')) return 'push';
  }

  if (d === 1) {
    // the nudge that would end the match, if there is one worth trying
    let best: MoveId | null = null;
    for (const m of NUDGES) {
      if (!ok(m)) continue;
      const ends = spent(you) || you.pos - nudgeOf(s, 1, m).shift < 0;
      if (ends && (!best || chanceOf(s, 1, m) > chanceOf(s, 1, best))) best = m;
    }
    if (best && (p !== 'careful' || chanceOf(s, 1, best) >= 40)) return best;
    if (breath < REST_AT[p]) return (p === 'tricky' || p === 'careful') && ok('back') && rand(s) < 0.4 ? 'back' : 'rest';
    if (wobbly(me)) {
      const r = rand(s);
      if (p === 'careful' && r < 0.8) return 'brace';
      if (p === 'tricky') { if (r < 0.45 && ok('back')) return 'back'; if (r < 0.75) return 'brace'; }
      if (p === 'showy' && r < 0.4) return 'brace';
      if (p === 'bold' && r < 0.15) return 'brace';
    } else if (p === 'careful' && me.balance < me.maxBalance * 0.5 && rand(s) < 0.35) return 'brace';
    // the tricky wait out a brace instead of wasting a nudge on it
    if (p === 'tricky' && you.braced) return ok('cheer') && !me.pumped ? 'cheer' : 'rest';
    if (p === 'showy' && !me.pumped && ok('cheer') && rand(s) < 0.18) return 'cheer';
    return nudge(s, TASTE[p]) ?? 'rest';
  }

  // apart: gather itself, show off, or come closer (but never give the middle of the log away for long)
  const back = me.pos > START[1] - 1 && d > 2;
  if (back && breath >= 0.3 && rand(s) < 0.75) return 'fwd';
  if (breath < Math.max(0.5, REST_AT[p])) return 'rest';
  if (p === 'careful' && me.balance < me.maxBalance * 0.8) return 'brace';
  if (wobbly(me) && p !== 'bold') return 'brace';
  if (!me.pumped && ok('cheer') && rand(s) < (p === 'showy' ? 0.6 : p === 'tricky' ? 0.35 : 0.08)) return 'cheer';
  if (d === 2 && ok('shove') && rand(s) < (p === 'bold' ? 0.7 : p === 'showy' ? 0.45 : p === 'tricky' ? 0.25 : 0.1)) return 'shove';
  if (d >= 3 && ok('hop') && rand(s) < (p === 'bold' || p === 'showy' ? 0.5 : 0.15)) return 'hop';
  // (it does not give the middle of the log away: behind its own start it always comes forward)
  return 'fwd';
}
