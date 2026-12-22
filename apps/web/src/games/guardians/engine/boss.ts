import { rand, randInt } from '../../kit/rng';
import { BOSSES, HAZARDS, type BossMove } from './data';
import type { BossState, Enemy, GameState } from './types';
import { FIELD, TAU, TIME, addMark, addWall, clamp, events, fallK, paceNow, spawnEnemy, spawnHazard, tellDive } from './world';

/**
 * The twelve big clouds (D-200). A boss goes through the moves of its phase one after another; each move is told a
 * moment ahead (lanes light up, a ring swells, a path is dotted, an arrow shows the wind) and after each one the boss
 * laughs for a while: its weak moment, when beams tickle it five times as well. A third or a half of its sulk gone,
 * it turns to its next phase. Nothing here is hidden from the player: the bot reads the same warnings.
 */

/** The lanes a boss rains down: six across the field. */
export const LANES = 6;
const LANE_W = FIELD.w / LANES;

export function startBoss(s: GameState): void {
  const id = s.spec.boss;
  const def = BOSSES[id]!;
  const e = spawnEnemy(s, 'boss', s.wave, -1);
  if (!e) return;
  // (its sulk is its own: the table already grows from sky to sky)
  e.hp = e.hp0 = def.hp * (s.cfg.mode === 'endless' ? 0.5 + s.wave * 0.02 : 1) * (s.cfg.difficulty === 'turbo' ? 1.2 : 1);
  e.hx = FIELD.w / 2; e.hy = 3; e.ax = FIELD.w / 2; e.ay = -2.6; e.bx = FIELD.w / 2; e.by = 0.5;
  e.x = e.px = e.ax; e.y = e.py = e.ay;
  s.left = 1;
  s.boss = { id, at: s.enemies.indexOf(e), phase: 0, phases: def.phases.length, move: 0, t: -TIME.entry - 30, weak: 0, n: randInt(s, LANES) };
}

/** A move's step `t` (from 0). True once the move is over. */
type Step = (s: GameState, b: BossState, e: Enemy, t: number) => boolean;

const MOVES: Record<BossMove, Step> = {
  /** Hail down every lane but one (two for the first skies): three times, the free lane never far from the last. */
  rain(s, b, _e, t) {
    if (t % 85 === 0 && t < 255) {
      b.n = clamp(b.n + randInt(s, 5) - 2, 0, LANES - 1);
      const wide = s.cfg.pace < 0.75 ? (b.n < LANES - 1 ? b.n + 1 : b.n - 1) : -1;
      for (let l = 0; l < LANES; l++) if (l !== b.n && l !== wide) addMark(s, 'lane', (l + 0.5) * LANE_W, 0, LANE_W * 0.8, 58, 1);
    }
    return t >= 265;
  },
  /** Three fans of snowflakes from the boss, after a ring swells round it. */
  fan(s, _b, e, t) {
    if (t === 0) addMark(s, 'ring', e.x, e.y, e.r * 1.6, 34);
    if (t === 34 || t === 84 || t === 134) {
      const v = HAZARDS.snow.v * fallK(s) * 1.15;
      const n = 6;
      const lean = (t === 84 ? 0.5 : 0) * (0.9 / n);
      for (let i = 0; i < n; i++) {
        const a = Math.PI / 2 + ((i + lean) / (n - 1) - 0.5) * 1.5;
        spawnHazard(s, 'flake', e.x, e.y + e.r * 0.6, Math.cos(a) * v, Math.sin(a) * v);
      }
      events.push({ type: 'haz', kind: 'flake', x: e.x, y: e.y });
    }
    return t >= 175;
  },
  /** Zigzags down three lit lanes: the rocket's own and one on each side. Twice. */
  bolts(s, _b, _e, t) {
    if (t === 0 || t === 75) {
      const x = clamp(s.rocket.x, 0.8, FIELD.w - 0.8);
      addMark(s, 'lane', x, 0, 0.9, 52, 3);
      if (x > 3) addMark(s, 'lane', x - 2.4, 0, 0.9, 52, 3);
      if (x < FIELD.w - 3) addMark(s, 'lane', x + 2.4, 0, 0.9, 52, 3);
    }
    return t >= 165;
  },
  /** The boss itself swoops along a dotted path and comes back. */
  swoop(s, _b, e, t) {
    if (t === 0 && e.st === 'form') tellDive(s, e);
    return t > 10 && e.st === 'form';
  },
  /** It calls a few small clouds, which hover under it. */
  call(s, b, e, t) {
    if (t === 0) {
      const n = 2 + b.phase;
      for (let i = 0; i < n; i++) {
        const m = spawnEnemy(s, BOSSES[b.id]!.calls, -1, -1);
        if (!m) break;
        m.hp = m.hp0 = m.hp0 * 0.5;
        m.st = 'back'; m.ax = e.x; m.ay = e.y; m.bx = e.x; m.by = e.y + 2;
        m.hx = 1.5 + ((i + 0.5) * (FIELD.w - 3)) / n; m.hy = 6 + (i % 2) * 0.9; m.x = m.px = e.x; m.y = m.py = e.y;
      }
    }
    return t >= 90;
  },
  /** Two arms of slow pebbles that turn. */
  spiral(s, b, e, t) {
    if (t === 0) { addMark(s, 'ring', e.x, e.y, e.r * 1.6, 30); b.n = rand(s) * TAU; }
    if (t >= 30 && t < 170 && t % 9 === 0) {
      const v = HAZARDS.pebble.v * fallK(s);
      const a = b.n + t * 0.035;
      for (let arm = 0; arm < 2; arm++) spawnHazard(s, 'pebble', e.x, e.y, Math.cos(a + arm * Math.PI) * v, Math.abs(Math.sin(a + arm * Math.PI)) * v * 0.9 + v * 0.3);
    }
    return t >= 185;
  },
  /** It blows the rocket sideways (the arrow first), with a little hail to weave through. */
  gust(s, _b, _e, t) {
    if (t === 0) { s.gust = rand(s) < 0.5 ? -1 : 1; s.windT = 0; }
    if (t > 110 && t < 290 && t % 45 === 0) addMark(s, 'lane', 0.8 + rand(s) * (FIELD.w - 1.6), 0, 0.9, 50, 1);
    if (t >= 300) { s.gust = 0; return true; }
    return false;
  },
  /** Two walls of cloud, each with a gap. */
  walls(s, b, _e, t) {
    if (t === 0 || t === 170) {
      const gapW = Math.max(2.2, 3 - paceNow(s) * 0.6) + 0.4 * s.ease;
      b.n = clamp((t === 0 ? s.rocket.x : b.n) + (rand(s) - 0.5) * 6, 1 + gapW / 2, FIELD.w - 1 - gapW / 2);
      addWall(s, b.n, gapW, 2.8 + paceNow(s) * 0.6);
    }
    return t >= 330;
  },
};

export function tickBoss(s: GameState): void {
  const b = s.boss;
  if (!b) return;
  const e = s.enemies[b.at]!;
  if (!e.on || e.st === 'happy') return;
  // it drifts from side to side over the field while it is not swooping
  e.hx = FIELD.w / 2 + Math.sin(s.formT * 0.011) * 2.3;
  const phase = Math.min(b.phases - 1, Math.floor((1 - e.hp / e.hp0) * b.phases));
  if (phase > b.phase) {
    b.phase = phase; b.move = 0; b.t = -70;
    if (b.weak > 0) { b.weak = 0; events.push({ type: 'weak', on: false }); }
    s.gust = 0;
    events.push({ type: 'phase', boss: b.id, phase });
  }
  if (b.weak > 0) {
    if (--b.weak === 0) { b.move++; b.t = -30; events.push({ type: 'weak', on: false }); }
    return;
  }
  if (++b.t < 0) return;
  const list = BOSSES[b.id]!.phases[b.phase]!;
  if (MOVES[list[b.move % list.length]!](s, b, e, b.t)) {
    b.weak = TIME.weak + s.ease * 25;
    b.t = 0;
    events.push({ type: 'weak', on: true });
  }
}

/** The move a boss is on, for the picture and the board's description (null in its weak moment or between moves). */
export function bossMove(s: GameState): BossMove | null {
  const b = s.boss;
  if (!b || b.weak > 0 || b.t < 0) return null;
  const list = BOSSES[b.id]!.phases[b.phase]!;
  return list[b.move % list.length]!;
}
