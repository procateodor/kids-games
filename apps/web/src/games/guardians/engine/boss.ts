import { rand, randInt } from '../../kit/rng';
import { BOSSES, HAZARDS, type BossMove } from './data';
import type { BossState, Enemy, GameState } from './types';
import { FIELD, FUSE, ROCKET, TAU, TIME, addMark, addWall, clamp, events, fallK, paceNow, spawnEnemy, spawnHazard, spawnPick, tellDive } from './world';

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
  s.boss = { id, at: s.enemies.indexOf(e), phase: 0, phases: def.phases.length, move: 0, t: -TIME.entry - 30, weak: 0, n: randInt(s, LANES), goal: NaN };
}

/** A move's step `t` (from 0). True once the move is over. */
type Step = (s: GameState, b: BossState, e: Enemy, t: number) => boolean;

/** A ring round the boss: it is about to shake something out. */
const warnRing = (s: GameState, e: Enemy, dur: number): void => addMark(s, 'ring', e.x, e.y, e.r * 1.6, dur);
const helper = (o: Enemy): boolean => o.on && o.wave === -1 && o.kind !== 'boss' && o.st !== 'happy' && o.st !== 'cross';

/** Little clouds that fly out of the boss to a row of places. */
function callOut(s: GameState, b: BossState, e: Enemy, n: number, y: number, side: number, hp: number): void {
  for (let i = 0; i < n; i++) {
    const m = spawnEnemy(s, BOSSES[b.id]!.calls, -1, -1);
    if (!m) break;
    m.hp = m.hp0 = m.hp0 * hp;
    m.st = 'back'; m.ax = e.x; m.ay = e.y; m.bx = e.x; m.by = e.y + 2;
    m.hx = side + ((i + 0.5) * (FIELD.w - side * 2)) / n; m.hy = y + (i % 2) * 0.9; m.x = m.px = e.x; m.y = m.py = e.y;
  }
}

/** A curtain of flakes that opens out as it falls and hangs right across the field at the rocket's height, but for one gap. */
function curtain(s: GameState, e: Enemy, gap: number): void {
  const v = HAZARDS.flake.v * fallK(s) * 1.1;
  const y = e.y + e.r * 0.5;
  const sec = (ROCKET.home - y) / v;
  for (let x = 0.45; x < FIELD.w; x += 0.91) if (Math.abs(x - gap) > 1.3 + 0.15 * s.ease) spawnHazard(s, 'flake', e.x, y, (x - e.x) / sec, v);
  events.push({ type: 'haz', kind: 'flake', x: e.x, y });
}

/** The eight columns an umbrella's rain comes down, but for those under it. */
function outside(e: number, each: (x: number) => void): void {
  for (let i = 0; i < 8; i++) { const x = 0.7 + i * 1.23; if (Math.abs(x - e) > 1.75) each(x); }
}

const MOVES: Record<BossMove, Step> = {
  /** Hail down every lane but one (two for the first skies): three times, the free lane never far from the last. */
  rain(s, b, _e, t) {
    if (t % 85 === 0 && t < 255) {
      b.n = clamp(Math.round(b.n) + randInt(s, 5) - 2, 0, LANES - 1);
      const wide = s.cfg.pace < 0.75 ? (b.n < LANES - 1 ? b.n + 1 : b.n - 1) : -1;
      for (let l = 0; l < LANES; l++) if (l !== b.n && l !== wide) addMark(s, 'lane', (l + 0.5) * LANE_W, 0, LANE_W * 0.8, 58, 1);
    }
    return t >= 265;
  },
  /** Three fans of snowflakes from the boss, after a ring swells round it. */
  fan(s, _b, e, t) {
    if (t === 0) warnRing(s, e, 34);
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
      if (x > 3.4) addMark(s, 'lane', x - 2.8, 0, 0.9, 52, 3);
      if (x < FIELD.w - 3.4) addMark(s, 'lane', x + 2.8, 0, 0.9, 52, 3);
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
    if (t === 0) callOut(s, b, e, 2 + b.phase, 5.1, 1.5, 0.5);
    return t >= 90;
  },
  /** Two arms of slow pebbles that turn. */
  spiral(s, b, e, t) {
    if (t === 0) { warnRing(s, e, 30); b.n = rand(s) * TAU; }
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
  /** Lady Mist fades into mist, a ring shows where she will be, and there she lets a curtain with a gap down, twice. */
  veil(s, b, e, t) {
    if (t === 0) warnRing(s, e, 34);
    if (t === 34) { e.hid = true; b.goal = e.x < FIELD.w / 2 ? 7.4 : 2.6; }
    if (t === 64) { e.hx = b.goal; addMark(s, 'ring', b.goal, e.hy, e.r * 1.6, 34); }
    if (t === 98) { e.hid = false; b.n = 1.6 + rand(s) * 6.8; curtain(s, e, b.n); }
    if (t === 170) { b.n = clamp(b.n + (rand(s) < 0.5 ? -1 : 1) * (1.6 + rand(s) * 1.6), 1.6, 8.4); curtain(s, e, b.n); }
    return t >= 205;
  },
  /** Baron Puff blows three puffballs, each to a ring drawn in the sky, where it bursts into six flakes. */
  puffs(s, _b, e, t) {
    if (t === 10 || t === 65 || t === 120) {
      const x = t === 65 ? clamp(s.rocket.x, 1.5, FIELD.w - 1.5) : 1.6 + rand(s) * (FIELD.w - 3.2);
      const y = 6.4;
      const from = e.y + e.r * 0.6;
      addMark(s, 'ring', x, y, 0.8, FUSE.puff);
      spawnHazard(s, 'puff', e.x, from, ((x - e.x) * 60) / FUSE.puff, ((y - from) * 60) / FUSE.puff);
      events.push({ type: 'haz', kind: 'puff', x: e.x, y: from });
    }
    return t >= 205;
  },
  /** Big Brolly opens its umbrella: it pours everywhere but under it. Then it glides to another place and does it again. */
  shelter(s, b, e, t) {
    const half = t < 150 ? t : t - 150;
    if (t === 0) b.goal = e.x;
    else if (t === 150) b.goal = b.goal < FIELD.w / 2 ? b.goal + 3.3 : b.goal - 3.3;
    if (half === 0) outside(b.goal, (x) => addMark(s, 'lane', x, 0, 0.9, 62, 1));
    else if (half > 62 && half < 120 && (half - 62) % 18 === 0) outside(b.goal, (x) => { spawnHazard(s, 'hail', x, -0.4, 0, HAZARDS.hail.v * fallK(s)); });
    return t >= 290;
  },
  /** Captain Snore breathes out two winding rows of pebbles with a lane between them that sways like a slow breath. */
  snore(s, b, e, t) {
    if (t === 0) { warnRing(s, e, 40); b.goal = e.x; }
    if (t >= 40 && t < 236 && t % 12 === 4) {
      const c = clamp(b.goal + Math.sin((t - 40) * 0.03) * 2.1, 2.2, FIELD.w - 2.2);
      const v = HAZARDS.pebble.v * fallK(s) * 1.1;
      for (const d of [-4.7, -1.8, 1.8, 4.7]) if (c + d > 0.2 && c + d < FIELD.w - 0.2) spawnHazard(s, 'pebble', c + d, e.y + 0.8, 0, v);
      if (t % 36 === 4) events.push({ type: 'haz', kind: 'pebble', x: c, y: e.y });
    }
    return t >= 250;
  },
  /** Great Glassy lights the rocket's own lane and its reflection on the other side, three times. */
  glass(s, b, _e, t) {
    if (t % 72 === 0 && t < 216) {
      const x = clamp(s.rocket.x, 0.7, FIELD.w - 0.7);
      const off = Math.abs(x - FIELD.w / 2);
      addMark(s, 'lane', FIELD.w / 2 - off, 0, 0.9, 56, 2);
      if (off > 0.5) addMark(s, 'lane', FIELD.w / 2 + off, 0, 0.9, 56, 2);
      // later (or when both fall into one) the pair has a second pair beside it
      if (b.phase > 0 || off <= 0.5) { const w = off > 2.6 ? off - 2.3 : off + 2.3; addMark(s, 'lane', FIELD.w / 2 - w, 0, 0.9, 56, 2); addMark(s, 'lane', FIELD.w / 2 + w, 0, 0.9, 56, 2); }
    }
    return t >= 226;
  },
  /** Grandpa Frost's icicles let go one after another, from one side to the other and then back, all but two of them. */
  icicles(s, b, _e, t) {
    if (t === 0 || t === 150) b.n = t ? (b.n + 2 + randInt(s, 4)) % 8 : randInt(s, 8);
    const i = (t % 150) / 8;
    if (t < 300 && Number.isInteger(i) && i < 9) {
      const lane = t < 150 ? i : 8 - i;
      if (lane !== b.n && lane !== b.n + 1) addMark(s, 'lane', 0.72 + lane * 1.07, 0, 0.9, 62, 4);
    }
    return t >= 285;
  },
  /** Old Sparky's comb: every other lane, then the ones between, four beats. */
  comb(s, _b, _e, t) {
    if (t % 74 === 0 && t < 296) for (let l = (t / 74) % 2; l < LANES; l += 2) addMark(s, 'lane', (l + 0.5) * LANE_W, 0, 0.9, 54, 3);
    return t >= 300;
  },
  /** Moony hangs stars that twinkle in the sky for a moment and then all fall, but for one gap. Three times. */
  stars(s, b, e, t) {
    if (t % 85 === 5 && t < 200) {
      b.n = 1.5 + rand(s) * (FIELD.w - 3);
      for (let i = 0; i < 8; i++) {
        const x = 0.62 + i * 1.25;
        if (Math.abs(x - b.n) > 1.35 + 0.15 * s.ease) spawnHazard(s, 'star', x, 5.4 + ((i * 5) % 8) * 0.24, 0, HAZARDS.star.v * fallK(s));
      }
      events.push({ type: 'haz', kind: 'star', x: e.x, y: 6 });
    }
    return t >= 245;
  },
  /** Comet-Tail sweeps low across the sky along a dotted path, and its tail sheds flakes behind it. */
  comet(s, _b, e, t) {
    if (t === 0 && e.st === 'form') {
      const d = e.x < FIELD.w / 2 ? 1 : -1;
      e.st = 'tell'; e.t = 0;
      e.bx = e.x - d * 6.5; e.by = 7.2; e.cx = e.x + d * 5; e.cy = 8; e.dx = d > 0 ? FIELD.w + 2 : -2; e.dy = 4;
      events.push({ type: 'tell', x: e.x, y: e.y });
    }
    if (e.st === 'dive' && t % 17 === 0 && e.x > 0.5 && e.x < FIELD.w - 0.5) spawnHazard(s, 'flake', e.x, e.y, 0, HAZARDS.flake.v * fallK(s));
    return t > 10 && e.st === 'form';
  },
  /** The Ringed One moves over the rocket and lets a ring of pebbles down round it, open in the middle: keep there, or go round it. */
  hoops(s, b, e, t) {
    if (t % 80 === 0 && t < 240) { b.goal = clamp(s.rocket.x, 2.3, FIELD.w - 2.3); addMark(s, 'ring', b.goal, e.hy, e.r * 1.6, 46); }
    if (t % 80 === 46 && t < 240) {
      const v = HAZARDS.pebble.v * fallK(s) * 1.1;
      for (let i = -2; i <= 2; i++) for (const d of [-1, 1]) spawnHazard(s, 'pebble', b.goal + d * Math.cos(i * 0.31) * 2, e.y + Math.sin(i * 0.31) * 2, 0, v);
      // (a raindrop comes down in the middle: the ring is there to fly through)
      const p = spawnPick(s, 'drop', b.goal, e.y);
      if (p) p.vy = v;
      events.push({ type: 'haz', kind: 'pebble', x: b.goal, y: e.y });
    }
    return t >= 245;
  },
  /** The emperor's guards line up under him and swoop one after another, each along its own dotted path. */
  parade(s, b, e, t) {
    if (t === 0) { b.n = 0; let have = 0; for (const o of s.enemies) if (helper(o)) have++; if (have < 4) callOut(s, b, e, 4 - have, 5.4, 0.6, 1); }
    if (t >= 95 && t < 95 + 4 * 48 && (t - 95) % 48 === 0) {
      // they take turns: the first that has not gone yet
      let next: Enemy | null = null;
      for (const o of s.enemies) if (helper(o) && o.st === 'form' && o.id > b.n && (!next || o.id < next.id)) next = o;
      if (next) { b.n = next.id; tellDive(s, next); }
    }
    return t >= 345;
  },
};

export function tickBoss(s: GameState): void {
  const b = s.boss;
  if (!b) return;
  const e = s.enemies[b.at]!;
  if (!e.on || e.st === 'happy') return;
  // it drifts from side to side over the field, or glides to where its move wants it
  e.hx += clamp((Number.isNaN(b.goal) ? FIELD.w / 2 + Math.sin(s.formT * 0.011) * 2.3 : b.goal) - e.hx, -0.06, 0.06);
  const phase = Math.min(b.phases - 1, Math.floor((1 - e.hp / e.hp0) * b.phases));
  if (phase > b.phase) {
    b.phase = phase; b.move = 0; b.t = -70; b.goal = NaN; e.hid = false;
    if (b.weak > 0) { b.weak = 0; events.push({ type: 'weak', on: false }); }
    s.gust = 0;
    events.push({ type: 'phase', boss: b.id, phase });
  }
  if (b.weak > 0) {
    if (--b.weak === 0) { b.move++; b.t = -30; events.push({ type: 'weak', on: false }); }
    return;
  }
  // the snow globe slows its moves as it slows what they send down: at full pace it sent twice as much into the same sky
  if (s.power.slow > 0 && s.step % 2) return;
  if (++b.t < 0) return;
  const list = BOSSES[b.id]!.phases[b.phase]!;
  if (MOVES[list[b.move % list.length]!](s, b, e, b.t)) {
    b.weak = TIME.weak + s.ease * 25;
    b.t = 0; b.goal = NaN;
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
