import { HAZARDS } from './data';
import { FIELD, MAX_FLASHES, ROCKET, TIME, flash, steerTo } from './game';
import type { GameState } from './types';
import { FUSE, LANE_KIND, fallK, paceNow, ticklish } from './world';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees: the clouds, what is falling and
 * which way, the lit lanes, the dotted paths, the walls and their gaps, the raindrops and the gifts. A few times a
 * second it weighs some places to fly to: a place is bad if something would bump the rocket on the way there or
 * soon after, good if it is under a cloud to tickle or on the way of a gift; it uses the sun flash when it is
 * crowded. `makeBot` also makes a slow, clumsy player (it decides once a second and misses its place by a little).
 */
export interface BotOptions {
  /** Steps between two decisions (3: sharp; 60: a small child). */
  every: number;
  /** How far beside the place it meant it ends up, at most (field units). */
  wobble: number;
  /** It forgets the sun flash. */
  noFlash: boolean;
}

/** The moments ahead at which it looks where a swooping cloud will be, in seconds; and how far ahead it looks at all. */
const AHEAD = [0, 0.06, 0.12, 0.2, 0.3, 0.42, 0.56, 0.72, 0.9, 1.1];
const HORIZON = 1.25;
const XS = 17;
const YS = [ROCKET.home, ROCKET.home - 1.7, ROCKET.home + 1.2];
const MAX_THREATS = 12;
/** Where the swooping clouds will be at each moment ahead: x, y and reach by turns. */
const threat = new Float32Array(AHEAD.length * MAX_THREATS * 3);
const counts = new Int32Array(AHEAD.length);
/** What falls in a straight line: where it is, how it flies, its reach and from when (a lit lane lets go later). */
const MAX_MOVERS = 180;
const movers = new Float32Array(MAX_MOVERS * 6);
let moverCount = 0;

function note(k: number, x: number, y: number, r: number): void {
  const n = counts[k]!;
  if (n >= MAX_THREATS) return;
  const at = (k * MAX_THREATS + n) * 3;
  threat[at] = x; threat[at + 1] = y; threat[at + 2] = r;
  counts[k] = n + 1;
}
function mover(x: number, y: number, vx: number, vy: number, r: number, from: number): void {
  if (moverCount >= MAX_MOVERS) return;
  const at = moverCount++ * 6;
  movers[at] = x; movers[at + 1] = y; movers[at + 2] = vx; movers[at + 3] = vy; movers[at + 4] = r; movers[at + 5] = from;
}

/**
 * When, between `t0` and `t1`, a thing at (px, py) flying (vx, vy) relative to the rocket comes within `r` of it:
 * the moment of the nearest pass, or -1 when it stays clear.
 */
function pass(px: number, py: number, vx: number, vy: number, r: number, t0: number, t1: number): number {
  if (t1 < t0) return -1;
  const vv = vx * vx + vy * vy;
  let t = vv > 1e-9 ? -(px * vx + py * vy) / vv : t0;
  if (t < t0) t = t0; else if (t > t1) t = t1;
  const x = px + vx * t;
  const y = py + vy * t;
  return x * x + y * y < r * r ? t : -1;
}

/** A whole number scrambled into -1..1: the clumsy player's miss, the same for the same step. */
function miss(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return ((h >>> 0) / 2147483648) - 1;
}

export function makeBot(options: Partial<BotOptions> = {}): (s: GameState) => void {
  const o: BotOptions = { every: 3, wobble: 0, noFlash: false, ...options };
  return (s) => {
    if (s.status !== 'playing' || s.step % o.every !== 0) return;
    const r = s.rocket;
    const speed = s.cfg.loadout.speed;
    const k = s.power.slow > 0 ? 0.5 : 1;
    // a slow player keeps further from everything, as it will be late
    const margin = 0.2 + o.wobble * 0.5 + (o.every > 20 ? 0.25 : 0);

    // what is on its way: what falls in a line, and where the swooping clouds will be at each moment ahead
    counts.fill(0);
    moverCount = 0;
    let close = 0;
    for (const h of s.hazards) {
      if (!h.on || h.y > r.y + 2.5 || (h.vy > 0 && h.y < r.y - 12)) continue;
      if (Math.abs(h.x - r.x) < 2.2 && h.y > r.y - 4 && h.y < r.y + 0.5) close++;
      if (h.kind === 'star' && h.t < FUSE.star) {
        // a star that still hangs: it falls from its moment on
        const from = (FUSE.star - h.t) / (60 * k);
        mover(h.x, h.y - h.vy * k * from, 0, h.vy * k, h.r + ROCKET.r + margin, from);
        continue;
      }
      const loose = h.kind === 'snow' ? 0.4 : h.kind === 'bolt' ? 0.55 : 0;
      mover(h.x, h.y, h.kind === 'bolt' ? 0 : h.vx * k, h.vy * k, h.r + ROCKET.r + margin + loose, 0);
    }
    const fall = fallK(s) * k;
    for (const m of s.marks) {
      if (!m.on || m.kind !== 'lane' || !m.dir) continue;
      // what will come down a lit lane, from the moment it is let go
      const def = HAZARDS[LANE_KIND[m.dir]!];
      const v = def.v * fall;
      const from = (m.dur - m.t) / (60 * k);
      mover(m.x, (m.dir === 3 ? m.y + 0.5 : -0.4) - v * from, 0, v, def.r + ROCKET.r + margin + (m.dir === 3 ? 0.55 : 0.05), from);
    }
    const diveLen = TIME.dive / (0.8 + 0.25 * paceNow(s));
    for (const e of s.enemies) {
      if (!e.on || (e.st !== 'dive' && e.st !== 'tell')) continue;
      for (let i = 0; i < AHEAD.length; i++) {
        const t = e.st === 'tell' ? AHEAD[i]! * 60 * k - (TIME.tell - e.t) : e.t + AHEAD[i]! * 60 * k;
        if (t < 0) continue;
        const u = Math.min(1, t / diveLen);
        const v = 1 - u;
        const ax = e.st === 'tell' ? e.x : e.ax;
        const ay = e.st === 'tell' ? e.y : e.ay;
        note(i, v * v * v * ax + 3 * u * v * v * e.bx + 3 * u * u * v * e.cx + u * u * u * e.dx,
          v * v * v * ay + 3 * u * v * v * e.by + 3 * u * u * v * e.cy + u * u * u * e.dy, e.r * 0.75 + ROCKET.r + margin + 0.2);
      }
    }

    // the cloud to fly under: the nearest across that a beam can reach (beside an umbrella, not under it)
    let aim = FIELD.w / 2;
    let best = Infinity;
    let anyCloud = false;
    for (const e of s.enemies) {
      if (!ticklish(e) || e.y < 0.3 || e.st === 'dive' || e.kind === 'courier' && e.gift === '') continue;
      anyCloud = true;
      // (a cloud crossing the sky is led by as long as a beam takes to reach it)
      let x = e.st === 'cross' ? e.x + e.dir * e.cx * ((r.y - e.y) / 15) : e.x;
      if (e.kind === 'umbrella') x += (r.x < e.x ? -1 : 1) * 0.47;
      const d = Math.abs(x - r.x) + (e.kind === 'boss' ? -3 : 0) + (e.kind === 'mirror' && e.aux < 130 ? 2.5 : 0) - (e.gift ? 1 : 0);
      if (d < best) { best = d; aim = x; }
    }
    // what falls for the rocket: the lowest gift or raindrop it can still reach
    let want = -1;
    let wantY = 0;
    for (const p of s.picks) {
      if (!p.on || p.y < 3 || p.y > r.y + 0.6) continue;
      const time = (r.y - p.y) / p.vy;
      if (Math.abs(p.x - r.x) > speed * time + 0.6) continue;
      const y = p.y + (p.kind === 'drop' ? 0 : 3);
      if (y > wantY) { wantY = y; want = p.x; }
    }

    let bestX = r.x;
    let bestY = r.y;
    let bestScore = -Infinity;
    let safest = Infinity;
    for (const cy of YS) {
      for (let j = 0; j < XS; j++) {
        const cx = ROCKET.side + (j * (FIELD.w - 2 * ROCKET.side)) / (XS - 1);
        const dx = cx - r.x;
        const dy = cy - r.y;
        const far = Math.hypot(dx, dy);
        const reach = far / speed;
        let risk = 0;
        const ux = reach > 0 ? dx / reach : 0;
        const uy = reach > 0 ? dy / reach : 0;
        for (let q = 0; q < moverCount; q++) {
          const at = q * 6;
          const px = movers[at]! - r.x;
          const py = movers[at + 1]! - r.y;
          const vx = movers[at + 2]!;
          const vy = movers[at + 3]!;
          const rr = movers[at + 4]!;
          const from = movers[at + 5]!;
          // on the way to the place, then waiting at it
          let t = pass(px, py, vx - ux, vy - uy, rr, from, Math.min(reach, HORIZON));
          if (t < 0 && reach < HORIZON) t = pass(px - dx, py - dy, vx, vy, rr, Math.max(from, reach), HORIZON);
          if (t >= 0) risk += 40 / (0.15 + t);
        }
        for (let i = 0; i < AHEAD.length; i++) {
          const n = counts[i]!;
          if (!n) continue;
          // where the rocket is at that moment, on its way to the place
          const share = reach <= 0 ? 1 : Math.min(1, AHEAD[i]! / reach);
          const x = r.x + dx * share;
          const y = r.y + dy * share;
          for (let q = 0; q < n; q++) {
            const at = (i * MAX_THREATS + q) * 3;
            const ex = threat[at]! - x;
            const ey = threat[at + 1]! - y;
            const rr = threat[at + 2]!;
            if (ex * ex + ey * ey < rr * rr) risk += 40 / (0.15 + AHEAD[i]!);
          }
        }
        for (const w of s.walls) {
          if (!w.on || w.y > Math.max(cy, r.y) + 0.7) continue;
          const edge = Math.max(0.3, w.gapW / 2 - 0.45 - margin);
          if (w.y > cy + 0.7) {
            // the wall is between the rocket and the place: only through its gap
            if (Math.abs(cx - w.gapX) > edge || Math.abs(r.x - w.gapX) > edge) risk += 800;
            continue;
          }
          const time = Math.max(0, (cy - w.y) / (w.vy * k));
          if (time < 2.6) risk += Math.abs(cx - w.gapX) > edge ? 400 / (0.3 + time) : (Math.abs(cx - w.gapX) * 6) / (0.3 + time);
        }
        if (risk < safest) safest = risk;
        let score = -risk - far * 0.08 - Math.abs(cy - ROCKET.home) * 0.5;
        if (want >= 0) score -= Math.abs(cx - want) * 1.4;
        else if (anyCloud) score -= Math.abs(cx - aim) * 1;
        else score -= Math.abs(cx - FIELD.w / 2) * 0.15;
        if (anyCloud && want >= 0) score -= Math.abs(cx - aim) * 0.15;
        if (score > bestScore) { bestScore = score; bestX = cx; bestY = cy; }
      }
    }
    // fine aim between the places weighed, when nothing is near
    if (safest <= 0 && want < 0 && anyCloud && Math.abs(bestX - aim) < 0.6 && moverCount === 0 && counts[0] === 0) bestX = aim;
    else if (safest <= 0 && want >= 0 && Math.abs(bestX - want) < 0.6 && moverCount === 0 && counts[0] === 0) bestX = want;
    steerTo(s, bestX + (o.wobble ? miss(s.step) * o.wobble : 0), bestY);

    // the sun flash: when there is no safe place left, or it is crowded round the rocket; a full store is not kept for nothing
    if (o.noFlash || r.flashes <= 0 || s.flashIn > 0) return;
    let out = 0;
    for (const e of s.enemies) if (ticklish(e) && e.y > 0.5) out++;
    if ((safest > 60 && r.safe <= 0) || close >= 5 || (r.flashes >= MAX_FLASHES && out >= 5) || (r.flashes >= 3 && out >= 9)) flash(s);
  };
}

/** The sharp player. */
export const botMove = makeBot();
