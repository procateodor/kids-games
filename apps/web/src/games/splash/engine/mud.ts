import { rand } from '../../kit/rng';
import { BOSSES, KINDS } from './data';
import { aheadOf, blocked, cellAt, inBush, moveBody, turn, walkable } from './world';
import { WALL, type Room, type BossDef, type GameEvent, type GameState, type KindDef, type KindId, type Mark, type Move, type Mud } from './types';

/**
 * The Mudlings (D-198): how each gets about, winds up and lets its mud go, and what the mud does on its way. Every
 * move is told first: a pose, a line along which it will roll or squirt, a ring where a ball will land. Nothing here
 * hurts anyone: mud that lands on the hero dims its shine by one, and a little time of safety follows.
 */

const DT = 1 / 60;
export const HERO_R = 0.34;
/** Steps a thrown ball is in the air, a jump too. */
export const FLIGHT = 46;
export const SPAWN_STEPS = 54;
const MAX_MINIS = 5;
/** How many times one that calls little ones, or puts the mud back, does so before it is out of breath (a big one never is): no room goes on for ever. */
const BREATH = 7;
/** How far a shield reaches round its holder's front, in radians each way. */
export const SHIELD_ARC = 1.25;

export const defOf = (m: Mud): KindDef | BossDef => (m.boss >= 0 ? BOSSES[m.boss]! : KINDS[m.kind]);
/** Whether a stream can wash it now (not while it rises from the ground, nor while it is under it). */
export const targetable = (m: Mud): boolean => m.state !== 'spawn' && m.state !== 'under' && !(m.kind === 'burrow' && m.boss < 0 && m.state === 'wind');
/** Whether touching it muddies (not while it rises, is under the ground or in the air). */
const touches = (m: Mud): boolean => targetable(m) && !(m.state === 'act' && moveOf(m)?.act === 'jump');
const moveOf = (m: Mud): Move | undefined => { const d = defOf(m); return d.moves.length ? d.moves[m.move % d.moves.length] : undefined; };
/** Whether it holds its leaf up now: it lowers it to throw and while it rests after. */
export const shielded = (m: Mud): boolean => m.boss < 0 && !!KINDS[m.kind].shield && (m.state === 'idle' || m.state === 'wind' || m.state === 'spawn');
/** The move a Mudling is winding up or doing, for the picture and the bot. */
export const currentMove = moveOf;

/** A struggling player's ease: wind-ups last longer and Mudlings are slower. */
export const easeWind = (s: GameState): number => (s.stats.windK * (1 + 0.3 * s.ease)) / Math.sqrt(longTrail(s));
const easePace = (s: GameState): number => s.cfg.paceK * (1 - 0.12 * s.ease) * longTrail(s);
/** The long trail quickens room by room, to half as fast again. */
const longTrail = (s: GameState): number => (s.cfg.mode === 'endless' ? Math.min(1.5, 1 + s.room.index * 0.012 * s.cfg.growth) : 1);

export function spawnMud(s: GameState, kind: KindId, boss: number, x: number, y: number, hpK: number, wait = SPAWN_STEPS): Mud {
  const def = boss >= 0 ? BOSSES[boss]! : KINDS[kind];
  const hp = Math.max(1, Math.round(def.hp * hpK * 10) / 10);
  const k = KINDS[kind];
  // (it rises looking the way the hero comes from)
  const toEntry = aheadOf(s.room) + Math.PI;
  const m: Mud = {
    id: s.nextId++, kind, boss, x, y, px: x, py: y, r: def.r, hp, maxHp: hp, state: 'spawn', t: wait, total: wait, move: 0,
    aim: toEntry, face: toEntry, vx: 0, vy: 0, bounces: 0, tx: x, ty: y, slow: 0, hitAt: -1000, orbAt: -1000, phase: 0,
    xp: boss >= 0 ? 24 : k.xp, coins: boss >= 0 ? 30 : k.coins,
  };
  s.muds.push(m);
  return m;
}

/** Mud has reached the hero: a soap bubble takes it, else the shine dims by one. Returns true when the run is over. */
export function splat(s: GameState, ev: GameEvent[]): void {
  const h = s.hero;
  if (h.safe > 0 || s.status !== 'playing' || s.ending > 0) return;
  if (h.bubble > 0) {
    h.bubble--;
    h.safe = 70;
    ev.push({ type: 'splat', x: h.x, y: h.y, left: h.shine, saved: true });
    return;
  }
  h.shine--;
  s.splats++;
  h.safe = s.stats.safe;
  ev.push({ type: 'splat', x: h.x, y: h.y, left: h.shine, saved: false });
  if (s.cfg.ease) {
    const ease = s.splats >= 4 ? 2 : s.splats >= 2 ? 1 : 0;
    if (ease > s.ease) { s.ease = ease; ev.push({ type: 'ease', level: ease }); }
  }
  if (h.shine > 0) return;
  if (s.secondLeft) {
    // the second chance: a quick rinse, and on it goes
    s.secondLeft = false;
    h.shine = Math.min(h.maxShine, 2);
    h.safe = 200;
    s.shots.length = 0;
    ev.push({ type: 'second' });
    return;
  }
  s.status = 'lost';
  s.cause = 'shine';
  s.shots.length = 0;
  s.marks.length = 0;
  s.drops.length = 0;
  ev.push({ type: 'lost', cause: 'shine' });
}

const mark = (s: GameState, kind: Mark['kind'], x: number, y: number, r: number, t: number, m: Mud | null, owner = 0): void => {
  s.marks.push({ x, y, r, t, total: t, kind, fx: m ? m.x : x, fy: m ? m.y : y, owner });
};

function shoot(s: GameState, m: Mud, angle: number, speed: number, bounce: number): void {
  const v = speed * easePace(s);
  s.shots.push({ x: m.x + Math.cos(angle) * m.r, y: m.y + Math.sin(angle) * m.r, px: m.x, py: m.y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, r: 0.2, life: 420, bounce });
}

/** A place near (x, y) where feet can stand, at most `far` tiles off; (x, y) itself when none is found. */
function near(s: GameState, x: number, y: number, far: number, r: number): { x: number; y: number } {
  for (let i = 0; i < 8; i++) {
    const a = rand(s) * Math.PI * 2;
    const d = (0.3 + rand(s) * 0.7) * far;
    const nx = x + Math.cos(a) * d;
    const ny = y + Math.sin(a) * d;
    if (walkable(s.room, nx, ny) && !blocked(s.room, nx, ny, r, true)) return { x: nx, y: ny };
  }
  return { x, y };
}

/** Whether a Mudling knows where the hero is: a hero in a bush is lost from sight beyond a few steps. */
const sees = (s: GameState, m: Mud): boolean => !inBush(s.room, s.hero.x, s.hero.y) || Math.hypot(s.hero.x - m.x, s.hero.y - m.y) < 2.6;

function startWind(s: GameState, m: Mud, mv: Move, ev: GameEvent[]): void {
  const h = s.hero;
  const wind = Math.round(mv.wind * easeWind(s));
  const aimed = mv.act === 'shot' || mv.act === 'fan' || mv.act === 'lob' || mv.act === 'mortar' || mv.act === 'roll' || mv.act === 'dash' || mv.act === 'jump' || mv.act === 'rain';
  if (aimed && !sees(s, m)) { m.t = 40; return; }
  m.state = 'wind';
  m.t = m.total = wind;
  m.aim = Math.atan2(h.y - m.y, h.x - m.x);
  if (mv.act === 'lob' || mv.act === 'mortar') {
    const n = mv.n ?? 1;
    for (let i = 0; i < n; i++) {
      const at = i === 0 ? { x: h.x, y: h.y } : near(s, h.x, h.y, 2.3, 0.2);
      mark(s, 'ball', at.x, at.y, mv.r ?? 0.85, wind + FLIGHT + i * 9, m);
    }
  } else if (mv.act === 'rain') {
    const n = mv.n ?? 4;
    for (let i = 0; i < n; i++) {
      const at = i === 0 ? { x: h.x, y: h.y } : near(s, h.x, h.y, 2.8, 0.2);
      mark(s, 'rain', at.x, at.y, mv.r ?? 0.7, wind + 26 + i * 8, null);
    }
  } else if (mv.act === 'jump') {
    const ok = !blocked(s.room, h.x, h.y, m.r * 0.6, true);
    m.tx = ok ? h.x : m.x;
    m.ty = ok ? h.y : m.y;
    mark(s, 'jump', m.tx, m.ty, mv.r ?? 1, wind + FLIGHT, m, m.id);
  } else if (mv.act === 'stomp') {
    mark(s, 'stomp', m.x, m.y, mv.r ?? 2, wind, null);
  } else if (mv.act === 'pop') {
    const at = near(s, h.x, h.y, 1.3, m.r);
    m.x = m.px = at.x;
    m.y = m.py = at.y;
    mark(s, 'pop', at.x, at.y, mv.r ?? 0.75, wind, null, m.id);
  }
  ev.push({ type: 'tell', act: mv.act, x: m.x, y: m.y });
}

/** The wind-up is over: the move itself. */
function act(s: GameState, m: Mud, mv: Move, ev: GameEvent[]): void {
  const rest = (steps = 30) => { m.state = 'rest'; m.t = m.total = steps; };
  ev.push({ type: 'throw', act: mv.act, x: m.x, y: m.y });
  if (m.boss < 0 && (mv.act === 'summon' || mv.act === 'mend') && ++m.phase > BREATH) { rest(); return; }
  switch (mv.act) {
    case 'shot': shoot(s, m, m.aim, mv.speed ?? 4, mv.bounce ?? 0); rest(shielded(m) ? 90 : 30); break;
    case 'fan': {
      const n = mv.n ?? 3;
      for (let i = 0; i < n; i++) shoot(s, m, m.aim + (i - (n - 1) / 2) * 0.34, mv.speed ?? 3.6, mv.bounce ?? 0);
      rest();
      break;
    }
    case 'ring': {
      const n = mv.n ?? 8;
      for (let i = 0; i < n; i++) shoot(s, m, m.aim + (i / n) * Math.PI * 2, mv.speed ?? 3, 0);
      rest();
      break;
    }
    case 'spiral': m.state = 'act'; m.t = m.total = (mv.n ?? 16) * 5; break;
    case 'roll': case 'dash': {
      const v = (mv.speed ?? 6) * easePace(s);
      m.vx = Math.cos(m.aim) * v;
      m.vy = Math.sin(m.aim) * v;
      m.bounces = mv.bounce ?? 0;
      m.state = 'act';
      m.t = m.total = mv.act === 'roll' ? 280 : 90;
      break;
    }
    case 'jump': m.state = 'act'; m.t = m.total = FLIGHT; m.vx = (m.tx - m.x) / FLIGHT; m.vy = (m.ty - m.y) / FLIGHT; break;
    case 'summon': {
      let minis = 0;
      for (const o of s.muds) if (o.kind === 'mini') minis++;
      for (let i = 0; i < (mv.n ?? 2) && minis < MAX_MINIS; i++, minis++) {
        const at = near(s, m.x, m.y, 1.4, 0.26);
        const mini = spawnMud(s, 'mini', -1, at.x, at.y, s.cfg.hpK, 36);
        mini.xp = 0;
      }
      rest();
      break;
    }
    case 'mend': {
      let friend: Mud | null = null;
      for (const o of s.muds) {
        if (o === m || o.hp >= o.maxHp || Math.hypot(o.x - m.x, o.y - m.y) > 5) continue;
        if (!friend || o.hp / o.maxHp < friend.hp / friend.maxHp) friend = o;
      }
      if (friend) { friend.hp = Math.min(friend.maxHp, friend.hp + friend.maxHp * (friend.boss >= 0 ? 0.06 : 0.35)); ev.push({ type: 'land', x: friend.x, y: friend.y, r: friend.r, water: false }); }
      rest();
      break;
    }
    // (what lands by itself: a lobbed ball, rain, a stomp's ring; a burrower that has come up rests in the open)
    case 'pop': rest(Math.round(mv.cool)); break;
    default: rest();
  }
}

/** Whether a body of radius `r` can walk straight from one place to another. */
export function open(room: Room, x0: number, y0: number, x1: number, y1: number, r: number): boolean {
  const d = Math.hypot(x1 - x0, y1 - y0);
  const n = Math.ceil(d / 0.45);
  for (let i = 1; i < n; i++) if (blocked(room, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, true)) return false;
  return true;
}

/** The walking distance from every tile to the hero's, kept while the hero stays on its tile. */
let flowRoom: Room | null = null;
let flowCell = -1;
let flow = new Float32Array(0);
function flowTo(room: Room, x: number, y: number): Float32Array {
  const c0 = Math.max(0, Math.min(room.w - 1, Math.floor(x)));
  const r0 = Math.max(0, Math.min(room.h - 1, Math.floor(y)));
  const cell = r0 * room.w + c0;
  if (flowRoom === room && flowCell === cell) return flow;
  flowRoom = room;
  flowCell = cell;
  if (flow.length !== room.w * room.h) flow = new Float32Array(room.w * room.h);
  flow.fill(Infinity);
  const queue = [cell];
  flow[cell] = 0;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const c = i % room.w;
    const r = (i - c) / room.w;
    for (let k = 0; k < 4; k++) {
      const nc = c + (k === 0 ? 1 : k === 1 ? -1 : 0);
      const nr = r + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (nc < 0 || nr < 0 || nc >= room.w || nr >= room.h) continue;
      const n = nr * room.w + nc;
      if (flow[n] !== Infinity || !walkable(room, nc + 0.5, nr + 0.5)) continue;
      flow[n] = flow[i]! + 1;
      queue.push(n);
    }
  }
  return flow;
}
/** The middle of the next tile on the way from `m` round to a place: a Mudling's to the hero, the hero's to the open gate. */
export function stepOf(room: Room, m: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number } {
  const f = flowTo(room, to.x, to.y);
  const c = Math.max(0, Math.min(room.w - 1, Math.floor(m.x)));
  const r = Math.max(0, Math.min(room.h - 1, Math.floor(m.y)));
  let best = f[r * room.w + c]!;
  let bx = c;
  let by = r;
  for (let k = 0; k < 4; k++) {
    const nc = c + (k === 0 ? 1 : k === 1 ? -1 : 0);
    const nr = r + (k === 2 ? 1 : k === 3 ? -1 : 0);
    if (nc < 0 || nr < 0 || nc >= room.w || nr >= room.h) continue;
    const d = f[nr * room.w + nc]!;
    if (d < best) { best = d; bx = nc; by = nr; }
  }
  return { x: bx + 0.5, y: by + 0.5 };
}

/**
 * How wide a Mudling is as it walks: never wider than the ways between two solid things (Biggie fits through them),
 * and one that rose or came down against something solid draws itself in until it is clear of it, so none stays held fast.
 */
function girth(s: GameState, m: Mud): number {
  const r = m.boss < 0 ? Math.min(m.r, 0.48) : m.r;
  return blocked(s.room, m.x, m.y, r, true) ? m.r * 0.6 : r;
}

/** Walking between moves. */
function walk(s: GameState, m: Mud, def: KindDef | BossDef, pace: number): void {
  const h = s.hero;
  const v = def.speed * pace * DT;
  const dx = h.x - m.x;
  const dy = h.y - m.y;
  const d = Math.hypot(dx, dy) || 1;
  let gx = 0;
  let gy = 0;
  let kind = def.walk;
  if ((kind === 'chase' || kind === 'trail') && !sees(s, m)) kind = 'wander';
  if (kind === 'chase') {
    // straight at the hero when the way is open, else round what stands between, a tile at a time
    if (s.step % 8 === m.id % 8 || (m.tx === m.x && m.ty === m.y)) {
      const at = d < 1.3 || open(s.room, m.x, m.y, h.x, h.y, girth(s, m)) ? h : stepOf(s.room, m, h);
      m.tx = at.x;
      m.ty = at.y;
    }
    const far = Math.hypot(m.tx - m.x, m.ty - m.y) || 1;
    gx = (m.tx - m.x) / far;
    gy = (m.ty - m.y) / far;
  }
  else if (kind === 'away') {
    // keeps its distance and strolls round the hero
    const side = m.id % 2 ? 1 : -1;
    if (d < 3.2) { gx = -dx / d; gy = -dy / d; }
    else if (d > 5.4) { gx = dx / d; gy = dy / d; }
    else { gx = (-dy / d) * side * 0.7; gy = (dx / d) * side * 0.7; }
  } else if (kind === 'wander' || kind === 'trail') {
    const far = Math.hypot(m.tx - m.x, m.ty - m.y);
    if (far < 0.3 || s.step % 150 === m.id % 150) {
      const at = kind === 'trail' ? near(s, h.x, h.y, 2.4, m.r) : near(s, m.x, m.y, 3, m.r);
      m.tx = at.x;
      m.ty = at.y;
    } else { gx = (m.tx - m.x) / far; gy = (m.ty - m.y) / far; }
  }
  if (!gx && !gy) return;
  const r = girth(s, m);
  const hit = moveBody(s.room, m, gx * v, gy * v, r, true);
  // stopped: another place to go to, and a slide along what stopped it
  if (hit && kind === 'chase') { const at = stepOf(s.room, m, h); m.tx = at.x; m.ty = at.y; }
  else if (hit && (kind === 'wander' || kind === 'trail')) { m.tx = m.x; m.ty = m.y; }
  else if (hit === 3 || (hit && kind === 'away')) moveBody(s.room, m, hit & 1 ? 0 : gx * v, hit & 2 ? 0 : gy * v, r, true);
  if (def.walk === 'trail' && s.step % 22 === m.id % 22 && s.puddles.length < 48) s.puddles.push({ x: m.x, y: m.y, r: 0.5, t: 300, water: false });
}

function stepMud(s: GameState, m: Mud, ev: GameEvent[]): void {
  m.px = m.x;
  m.py = m.y;
  const def = defOf(m);
  let pace = easePace(s);
  if (m.slow > 0) { m.slow--; pace *= 0.6 - 0.15 * (s.skills.cold - 1); }
  for (const p of s.puddles) if (p.water && Math.hypot(p.x - m.x, p.y - m.y) < p.r + m.r * 0.5) { pace *= 0.55; break; }
  const mv = moveOf(m);
  const h = s.hero;
  // a leaf held in front turns slowly after the hero while its holder walks
  if ((def as KindDef).shield && m.state === 'idle') {
    const want = Math.atan2(h.y - m.y, h.x - m.x);
    const d = turn(want, m.face);
    m.face += Math.max(-0.75 * DT * pace, Math.min(0.75 * DT * pace, d));
  }
  switch (m.state) {
    case 'spawn':
      if (--m.t <= 0) {
        const burrower = m.kind === 'burrow' && m.boss < 0;
        m.state = burrower ? 'under' : 'idle';
        m.t = burrower ? 50 + (m.id % 5) * 16 : 50 + Math.floor(rand(s) * 90);
      }
      break;
    case 'idle':
      walk(s, m, def, pace);
      if (mv && --m.t <= 0) startWind(s, m, mv, ev);
      break;
    case 'under':
      if (--m.t <= 0 && mv) startWind(s, m, mv, ev);
      break;
    case 'wind':
      if (--m.t <= 0 && mv) act(s, m, mv, ev);
      break;
    case 'act': {
      const a = mv?.act;
      if (a === 'roll' || a === 'dash') {
        const hit = moveBody(s.room, m, m.vx * DT, m.vy * DT, girth(s, m), true);
        if (hit) {
          if (hit & 1) m.vx = -m.vx;
          if (hit & 2) m.vy = -m.vy;
          ev.push({ type: 'land', x: m.x, y: m.y, r: 0.3, water: false });
          if (--m.bounces < 0) m.t = 0;
        }
        if (--m.t <= 0) { m.state = 'rest'; m.t = m.total = a === 'dash' ? 96 : 40; m.vx = m.vy = 0; }
      } else if (a === 'jump') {
        m.x += m.vx;
        m.y += m.vy;
        // (its landing is its mark's: `stepHazards`)
        if (--m.t <= -2) { m.state = 'rest'; m.t = m.total = 30; }
      } else if (a === 'spiral') {
        if (m.t % 5 === 0) shoot(s, m, m.aim + (m.total - m.t) * 0.085, mv?.speed ?? 3, 0);
        if (--m.t <= 0) { m.state = 'rest'; m.t = m.total = 30; }
      } else m.state = 'rest';
      break;
    }
    case 'rest':
      if (--m.t <= 0) {
        const burrower = m.kind === 'burrow' && m.boss < 0;
        // a big one rests less the less mud it has left
        const cool = (mv?.cool ?? 100) * (m.boss >= 0 ? 1 - 0.2 * m.phase : 1) * (1 + 0.25 * s.ease) / Math.max(0.6, s.cfg.paceK);
        m.move++;
        m.state = burrower ? 'under' : 'idle';
        m.t = burrower ? 80 : Math.round(cool * (0.85 + rand(s) * 0.3));
        m.total = m.t;
      }
      break;
  }
  if (!touches(m)) return;
  const d = Math.hypot(h.x - m.x, h.y - m.y);
  const near = m.r + HERO_R * 0.9;
  // while the hero is safe, whoever stands on them is edged away, so the safety never ends under the same Mudling
  if (h.safe > 0 && m.boss < 0 && d > 0.001 && d < near + 0.5) moveBody(s.room, m, ((m.x - h.x) / d) * 0.05, ((m.y - h.y) / d) * 0.05, girth(s, m), true);
  else if (d < near) splat(s, ev);
}

/** Every Mudling a step on; those standing on one another are nudged apart. */
export function stepMuds(s: GameState, ev: GameEvent[]): void {
  for (let i = 0; i < s.muds.length && s.status === 'playing'; i++) stepMud(s, s.muds[i]!, ev);
  for (let i = 0; i < s.muds.length; i++) {
    const a = s.muds[i]!;
    if (a.state !== 'idle') continue;
    for (let j = i + 1; j < s.muds.length; j++) {
      const b = s.muds[j]!;
      if (b.state !== 'idle') continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = (a.r + b.r) * 0.9;
      if (d >= min || d < 0.001) continue;
      const push = (min - d) * 0.25;
      moveBody(s.room, a, (-dx / d) * push, (-dy / d) * push, girth(s, a), true);
      moveBody(s.room, b, (dx / d) * push, (dy / d) * push, girth(s, b), true);
    }
  }
}

/** The mud in the air and on the ground a step on: straight balls, marks that count down and land, patches that dry. */
export function stepHazards(s: GameState, ev: GameEvent[], wash: (m: Mud, amount: number) => void): void {
  const h = s.hero;
  for (let i = s.shots.length - 1; i >= 0; i--) {
    const b = s.shots[i];
    // (a second chance rinses every ball away while this goes through them)
    if (!b) break;
    b.px = b.x;
    b.py = b.y;
    b.x += b.vx * DT;
    b.y += b.vy * DT;
    if (cellAt(s.room, b.x, b.y) === WALL) {
      if (b.bounce > 0) {
        b.bounce--;
        // which side it met: the axis along which it crossed into the wall
        if (cellAt(s.room, b.px, b.y) !== WALL) b.vy = -b.vy; else if (cellAt(s.room, b.x, b.py) !== WALL) b.vx = -b.vx; else { b.vx = -b.vx; b.vy = -b.vy; }
        b.x = b.px;
        b.y = b.py;
      } else { ev.push({ type: 'land', x: b.px, y: b.py, r: 0.25, water: false }); s.shots.splice(i, 1); continue; }
    }
    if (--b.life <= 0) { s.shots.splice(i, 1); continue; }
    if (Math.hypot(h.x - b.x, h.y - b.y) < b.r + HERO_R) {
      const safe = h.safe > 0;
      s.shots.splice(i, 1);
      if (!safe) splat(s, ev);
      if (s.status !== 'playing') return;
    }
  }
  for (let i = s.marks.length - 1; i >= 0; i--) {
    const k = s.marks[i]!;
    if (--k.t > 0) continue;
    s.marks.splice(i, 1);
    ev.push({ type: 'land', x: k.x, y: k.y, r: k.r, water: k.kind === 'geyser' });
    if (k.kind === 'geyser') {
      for (let j = s.muds.length - 1; j >= 0; j--) {
        const m = s.muds[j];
        // (one wash can send several home: the list may have grown shorter)
        if (m && targetable(m) && Math.hypot(m.x - k.x, m.y - k.y) < k.r + m.r) wash(m, s.stats.wash * 4);
      }
      continue;
    }
    if (k.owner) {
      const m = s.muds.find((o) => o.id === k.owner);
      // (and there it stays: a step more and it would stand in what is behind the mark)
      if (m) { m.x = k.x; m.y = k.y; m.vx = m.vy = 0; }
    }
    if (Math.hypot(h.x - k.x, h.y - k.y) < k.r + HERO_R * 0.4) splat(s, ev);
    if (s.status !== 'playing') return;
  }
  for (let i = s.puddles.length - 1; i >= 0; i--) if (--s.puddles[i]!.t <= 0) s.puddles.splice(i, 1);
}
