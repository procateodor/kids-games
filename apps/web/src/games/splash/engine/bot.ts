import { HERO_R, SHIELD_ARC, currentMove, shielded, targetable } from './mud';
import { choose, steer, walkTo } from './game';
import { blocked, cellAt, gateOf, inBush, moveBody, sight, turn, walkable } from './world';
import { WALL, type GameState, type Mud, type Room, type SkillId } from './types';

/**
 * A player for the tests and the dev tools' autopilot (D-198). It sees what a child sees: the rings and lines on the
 * ground, the balls in the air, where the Mudlings are. It looks a little way ahead along each way it could walk,
 * leaves what is marked, stands still when nothing is coming (standing is what sprays), goes round a leaf-holder to
 * its back, and walks through the gate when the room is clean. `every`: how many steps pass between two looks (a
 * sharp player looks all the time, a slow one once a second); `wobble`: how far off its walking is, in radians.
 */
export interface BotOptions { every?: number; wobble?: number }

const DIRS = 16;
/** The skills it takes first, in order; a heart goes before them all when two or more shine are gone. */
const WANT: readonly SkillId[] = ['twin', 'big', 'pump', 'pierce', 'rainbow', 'bounce', 'diag', 'focus', 'foam', 'chain', 'burst', 'tank', 'shine', 'bubble', 'cloud', 'geyser', 'side', 'back', 'calm', 'cold', 'reach', 'towel', 'step', 'sprinkler', 'puddle', 'lucky', 'magnet', 'heart'];

/** The walking distance from every tile to a place, round what stops feet (Infinity where there is no way). */
function field(room: Room, tx: number, ty: number): Float32Array {
  const f = new Float32Array(room.w * room.h).fill(Infinity);
  const c0 = Math.max(0, Math.min(room.w - 1, Math.floor(tx)));
  const r0 = Math.max(0, Math.min(room.h - 1, Math.floor(ty)));
  const queue = [r0 * room.w + c0];
  f[queue[0]!] = 0;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const c = i % room.w;
    const r = (i - c) / room.w;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= room.w || nr >= room.h) continue;
      const n = nr * room.w + nc;
      if (f[n] !== Infinity || !walkable(room, nc + 0.5, nr + 0.5)) continue;
      f[n] = f[i]! + 1;
      queue.push(n);
    }
  }
  return f;
}

export function makeBot(o: BotOptions = {}): (s: GameState) => void {
  const every = Math.max(1, o.every ?? 3);
  const wobble = o.wobble ?? 0;
  let seed = 12345;
  const dice = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  let next = 0;
  let room: Room | null = null;
  let goalKey = -1;
  let way: Float32Array | null = null;
  let last = -1;
  let flee = 0;
  const body = { x: 0, y: 0 };
  // the candidates' places along their ways, worked out once per look
  const horizon = Math.max(40, every + 10);
  const times = [0.12, 0.25, 0.4, 0.55, 0.75, 1].map((k) => Math.round(k * horizon));
  const px = new Float64Array(times.length);
  const py = new Float64Array(times.length);

  const wayTo = (s: GameState, x: number, y: number): Float32Array => {
    const key = Math.floor(y) * s.room.w + Math.floor(x);
    if (room !== s.room || key !== goalKey || !way) { room = s.room; goalKey = key; way = field(s.room, x, y); }
    return way;
  };

  /** How much mud is on its way to the places a candidate passes through. */
  const danger = (s: GameState): number => {
    let sum = 0;
    for (let i = 0; i < times.length; i++) {
      const t = times[i]!;
      const x = px[i]!;
      const y = py[i]!;
      const near = 1 / (1 + t / 24);
      for (const b of s.shots) {
        if (Math.hypot(b.x + (b.vx * t) / 60 - x, b.y + (b.vy * t) / 60 - y) < b.r + HERO_R + 0.3) sum += 120 * near;
      }
      for (const m of s.muds) {
        if (m.state === 'spawn' || m.state === 'under') continue;
        let mx = m.x;
        let my = m.y;
        const mv = currentMove(m);
        if (m.state === 'act' && (mv?.act === 'roll' || mv?.act === 'dash')) { mx += (m.vx * t) / 60; my += (m.vy * t) / 60; }
        else if (m.state === 'idle' && m.x !== m.px) {
          // one that walks keeps walking until the next look
          const lead = Math.min(t, every + 6);
          mx += (m.x - m.px) * lead;
          my += (m.y - m.py) * lead;
        }
        const d = Math.hypot(mx - x, my - y);
        if (d < m.r + HERO_R + 0.25) sum += 110 * near;
      }
    }
    const endX = px[times.length - 1]!;
    const endY = py[times.length - 1]!;
    for (const k of s.marks) {
      if (k.kind === 'geyser') continue;
      // where the hero would be as it lands (or as far ahead as this look goes)
      let at = times.length - 1;
      for (let i = 0; i < times.length; i++) if (times[i]! >= k.t) { at = i; break; }
      const inside = k.r + HERO_R * 0.4 + 0.3 - Math.hypot(k.x - px[at]!, k.y - py[at]!);
      if (inside <= 0) continue;
      const spare = Math.max(0, k.t - horizon) / 60 * s.stats.speed * 0.6;
      sum += inside > spare ? 140 : 8;
    }
    for (const m of s.muds) {
      if (m.state !== 'wind') continue;
      const mv = currentMove(m);
      if (!mv) continue;
      const a = mv.act;
      if (a === 'ring' || a === 'spiral') { if (Math.hypot(m.x - endX, m.y - endY) < 2.6) sum += 14; continue; }
      if (a !== 'roll' && a !== 'dash' && a !== 'shot' && a !== 'fan') continue;
      // the line it shows: is the candidate's place on it when the move comes?
      let at = times.length - 1;
      for (let i = 0; i < times.length; i++) if (times[i]! >= m.t) { at = i; break; }
      const half = (a === 'shot' || a === 'fan' ? 0.2 : m.r) + HERO_R + 0.35;
      const n = a === 'fan' ? mv.n ?? 3 : 1;
      for (let j = 0; j < n; j++) {
        const ang = m.aim + (j - (n - 1) / 2) * 0.34;
        const rx = px[at]! - m.x;
        const ry = py[at]! - m.y;
        const along = rx * Math.cos(ang) + ry * Math.sin(ang);
        const off = Math.abs(-rx * Math.sin(ang) + ry * Math.cos(ang));
        if (along > -0.2 && off < half) sum += (a === 'shot' || a === 'fan' ? 40 : 90) * (m.t < horizon ? 1 : 0.4);
      }
    }
    return sum;
  };

  return (s: GameState): void => {
    if (s.status !== 'playing') return;
    if (s.choice) {
      if (s.step < next && every > 3) { next--; return; }
      const hurt = s.hero.maxShine - s.hero.shine >= 2;
      let best = 0;
      let rank = Infinity;
      s.choice.forEach((id, i) => { const r = id === 'heart' ? (hurt ? -1 : 99) : WANT.indexOf(id); if (r < rank) { rank = r; best = i; } });
      choose(s, best);
      return;
    }
    if (s.fade > 0 || s.ending > 0) { steer(s, 0, 0); return; }
    if (s.step < next) return;
    next = s.step + every;
    walkTo(s, null);
    const h = s.hero;
    const v = s.stats.speed;

    // what it wants: a place to wash from, or the gate
    let target: Mud | null = null;
    let seen = false;
    let best = Infinity;
    for (const m of s.muds) {
      if (!targetable(m)) continue;
      const d = Math.hypot(m.x - h.x, m.y - h.y);
      const sees = sight(s.room, h.x, h.y, m.x, m.y) && !(inBush(s.room, m.x, m.y) && d > 2.4);
      if ((sees && !seen) || (sees === seen && d < best)) { best = d; target = m; seen = sees; }
    }
    let goal: Float32Array | null = null;
    let gx = gateOf(s.room).x;
    let gy = gateOf(s.room).y;
    if (s.clear) {
      for (const p of s.picks) if (p.kind !== 'coin' && (p.kind !== 'heart' || h.shine < h.maxShine)) { gx = p.x; gy = p.y; }
      goal = wayTo(s, gx, gy);
    } else if (target && (!seen || best > s.stats.range * 0.95)) goal = wayTo(s, target.x, target.y);
    else if (!target) {
      for (const p of s.picks) if (p.kind === 'heart' && h.shine < h.maxShine) { gx = p.x; gy = p.y; goal = wayTo(s, gx, gy); }
    }
    if (s.clear) {
      // close to the gate (or to what lies on the ground) with nothing between: straight at it
      const d = Math.hypot(gx - h.x, gy - h.y);
      let free = d < 3.2 && d > 0.01;
      for (let i = 1; free && i < 8; i++) if (blocked(s.room, h.x + ((gx - h.x) * i) / 8, h.y + ((gy - h.y) * i) / 8, HERO_R * 0.9, true)) free = false;
      if (free) {
        const a = Math.atan2(gy - h.y, gx - h.x) + (wobble ? (dice() * 2 - 1) * wobble * 0.3 : 0);
        last = -1;
        steer(s, Math.cos(a), Math.sin(a));
        if (d < 1.2) next = s.step + Math.min(every, 12);
        return;
      }
    }
    const shield = target && shielded(target) ? target : null;
    if (shield && seen && !s.clear && Math.abs(turn(Math.atan2(h.y - shield.y, h.x - shield.x), shield.face)) < SHIELD_ARC + 0.3) {
      // round to its back, if there is room there
      const bx = shield.x - Math.cos(shield.face) * 2.2;
      const by = shield.y - Math.sin(shield.face) * 2.2;
      if (walkable(s.room, bx, by)) { goal = wayTo(s, bx, by); gx = bx; gy = by; }
    }

    let pick = 0;
    let top = -Infinity;
    let risk0 = 0;
    for (let c = 0; c <= DIRS; c++) {
      const a = ((c - 1) / DIRS) * Math.PI * 2;
      const dx = c ? Math.cos(a) : 0;
      const dy = c ? Math.sin(a) : 0;
      let x = h.x;
      let y = h.y;
      let t0 = 0;
      let stuck = false;
      for (let i = 0; i < times.length; i++) {
        const dt = (times[i]! - t0) / 60;
        t0 = times[i]!;
        if (c && !stuck) {
          // (as feet do: sliding along what stops them)
          const n = Math.max(1, Math.ceil((v * dt) / 0.25));
          body.x = x;
          body.y = y;
          for (let k = 0; k < n; k++) moveBody(s.room, body, (dx * v * dt) / n, (dy * v * dt) / n, HERO_R, true);
          if (Math.hypot(body.x - x, body.y - y) < v * dt * 0.2) stuck = true;
          x = body.x;
          y = body.y;
        }
        px[i] = x;
        py[i] = y;
      }
      if (c && stuck && Math.hypot(x - h.x, y - h.y) < 0.15) continue;
      const risk = danger(s);
      if (!c) risk0 = risk;
      let score = -risk;
      if (goal) {
        // the nearest to the goal this way comes, along it or at its end
        let cell = Infinity;
        let far = Infinity;
        for (let i = 0; i < times.length; i++) {
          const v0 = goal[Math.floor(py[i]!) * s.room.w + Math.floor(px[i]!)] ?? Infinity;
          const f = v0 + Math.hypot(px[i]! - (Math.floor(px[i]!) + 0.5), py[i]! - (Math.floor(py[i]!) + 0.5)) * 0.5 + i * 0.05;
          if (f < far) { far = f; cell = v0; }
        }
        score -= (far === Infinity ? 50 : far) * (s.clear ? 3 : 1.6);
        // the last steps are straight at it
        if ((s.clear || shield) && cell <= 1) score -= Math.hypot(x - gx, y - gy) * 3;
      }
      if (!s.clear) {
        let nearest = Infinity;
        for (const m of s.muds) { if (m.state === 'under') continue; const d = Math.hypot(m.x - x, m.y - y) - m.r; if (d < nearest) nearest = d; }
        // a comfortable way off from the nearest Mudling, clear of the room's corners
        if (nearest < 2.2) score -= (2.2 - nearest) * 4;
        if (x < 0.9 || x > s.room.w - 0.9) score -= 1.5;
        if (y < 0.9 || y > s.room.h - 0.9) score -= 1.5;
        if (target && seen) {
          const d = Math.hypot(target.x - x, target.y - y);
          const sees = sight(s.room, x, y, target.x, target.y);
          if (!sees) score -= 6;
          if (d > s.stats.range * 0.9) score -= (d - s.stats.range * 0.9) * 3;
          if (shield && Math.abs(turn(Math.atan2(y - shield.y, x - shield.x), shield.face)) < SHIELD_ARC + 0.25) score -= 9;
          // standing is what washes
          if (!c && sees && s.step >= flee) score += 7;
        }
        if (cellAt(s.room, x, y) === WALL) score -= 50;
      }
      if (c === last) score += 0.6;
      if (score > top) { top = score; pick = c; }
    }
    last = pick;
    // once it has to step away from something, it steps well away before it stands again
    if (pick && risk0 > 20 && s.step >= flee) flee = s.step + 30;
    if (!pick) { steer(s, 0, 0); return; }
    const a = ((pick - 1) / DIRS) * Math.PI * 2 + (wobble ? (dice() * 2 - 1) * wobble : 0);
    steer(s, Math.cos(a), Math.sin(a));
  };
}

/** The dev tools' autopilot: a sharp player. */
export const botMove = makeBot();

/**
 * A clumsy player: a small child, as far as a simulation can stand for one. What it decides reaches its feet six
 * tenths of a second or more later (`late` steps), it looks only now and then, walks well off its line, keeps doing what it
 * was doing for a second or so every few looks (`dither`: mostly standing still too long), and takes whichever card is
 * under its finger. `seed` makes one child or another of it. The trails of the first places are tuned with it.
 */
export function makeClumsyBot(seed: number, o: { every?: number; wobble?: number; late?: number; dither?: number } = {}): (s: GameState) => void {
  const { every = 36, wobble = 0.9, late = 36, dither = 0.45 } = o;
  const think = makeBot({ every, wobble });
  let r = (seed * 7919 + 17) | 0;
  const dice = (): number => { r = (Math.imul(r, 1664525) + 1013904223) | 0; return (r >>> 0) / 4294967296; };
  const want = { dx: 0, dy: 0 };
  const queue: Array<{ at: number; dx: number; dy: number }> = [];
  let stuck = 0;
  let looks = 0;
  let cards = 0;
  return (s) => {
    if (s.status !== 'playing') return;
    if (s.choice) { if (++cards > 60) { cards = 0; choose(s, Math.floor(dice() * s.choice.length)); } return; }
    const { dx, dy } = s.input;
    s.input.dx = want.dx;
    s.input.dy = want.dy;
    think(s);
    if (s.input.dx !== want.dx || s.input.dy !== want.dy) {
      want.dx = s.input.dx;
      want.dy = s.input.dy;
      queue.push({ at: s.step + late + Math.floor(dice() * late * 0.5), dx: want.dx, dy: want.dy });
    }
    let nx = dx;
    let ny = dy;
    if (s.step >= looks) { looks = s.step + 60; if (dice() < dither) { stuck = s.step + 40 + Math.floor(dice() * 50); if (dice() < 0.7) nx = ny = 0; } }
    while (queue.length && queue[0]!.at <= s.step) { const q = queue.shift()!; if (s.step >= stuck) { nx = q.dx; ny = q.dy; } }
    steer(s, nx, ny);
  };
}
