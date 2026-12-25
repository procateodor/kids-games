import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { startBoss, tickBoss } from './boss';
import { CLOUDS, HAZARDS, beamShot, tickleRate } from './data';
import type { BeamKind, Enemy, GameConfig, GameEvent, GameState, GiftKind, GiftSpec, HazardKind, WaveSpec } from './types';
import { endlessSky, endlessWave, slotAt } from './waves';
import {
  DT, FIELD, FUSE, LANE_KIND, MAX, MAX_FLASHES, MAX_POWER, ROCKET, STEP_MS, TAU, TIME, addMark, addWall, clamp, easeInOut, events, fallK, newEnemy, newHazard,
  newMark, newPick, newShot, newWall, paceNow, slowK, spawnEnemy, spawnHazard, spawnPick, tellDive, ticklish,
} from './world';

export { FIELD, MAX, MAX_FLASHES, MAX_POWER, ROCKET, STEP_MS, TIME } from './world';

/** The boosts an endless run can start with (D-174). */
export const BOOSTS: readonly BoostKind[] = ['shield', 'magnet', 'slow', 'double'];
/** How long each timed help runs, in steps. */
export const POWER_STEPS = { magnet: 10 * 60, slow: 8 * 60, double: 12 * 60 } as const;
export const POINTS = { drop: 5, gift: 20, full: 100, cleared: 2, wave: 20, bubble: 50 } as const;
/** A shy cloud's and a mirror's turns, in steps: how long the whole turn is and from when it hides (or its mirror is up, out of the way). */
export const SHY = { turn: 210, hides: 130 } as const;
export const MIRROR = { turn: 250, lifts: 130 } as const;
export const WISP = { fades: 190, moves: 225, back: 255 } as const;

/** How much of a tickle a big cloud feels while it is not laughing. */
export const BOSS_SULK = 0.4;

const REST: WaveSpec = { type: 'form', shape: 'rows', motion: 'still', kinds: [], entry: 0, wind: 0, gifts: [], sec: 0, dive: 0, divers: 1, boss: -1 };
const P = { x: 0, y: 0 };

export function createGame(cfg: GameConfig): GameState {
  const L = cfg.loadout;
  return {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    rocket: { x: FIELD.w / 2, y: ROCKET.home, px: FIELD.w / 2, py: ROCKET.home, bubbles: L.bubbles, power: L.power, beam: L.beam, flashes: L.flashes, charge: 0, safe: 0, fireIn: 20, lean: 0 },
    input: { tx: NaN, ty: NaN, hx: 0, hy: 0, kx: 0, ky: 0, flash: false },
    enemies: Array.from({ length: MAX.enemies }, newEnemy),
    shots: Array.from({ length: MAX.shots }, newShot),
    hazards: Array.from({ length: MAX.hazards }, newHazard),
    picks: Array.from({ length: MAX.picks }, newPick),
    marks: Array.from({ length: MAX.marks }, newMark),
    walls: Array.from({ length: MAX.walls }, newWall),
    nextId: 1, wave: -1, spec: REST, waveT: 0, pause: 50, left: 0, formT: 0, slots: 0, diveIn: 0, sendIn: 0, sent: 0,
    windT: 0, windDir: 0, push: 0, gust: 0, blowers: 0, blowDir: 1, boss: null,
    score: 0, combo: 0, comboIn: 0, maxCombo: 0, power: { magnet: 0, slow: 0, double: 0 }, flashAt: -1000, flashIn: 0,
    ease: cfg.help ?? 0, easedGift: -1, tickled: 0, bumps: 0, drops: 0, gifts: 0, flashesUsed: 0, sky: cfg.sky,
  };
}

/** A run's boosts, put in before its first step (D-174): two more bubbles, or a help running from the start. */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'shield') s.rocket.bubbles += 2;
    else if (b === 'magnet') s.power.magnet = POWER_STEPS.magnet * 4;
    else if (b === 'slow') s.power.slow = POWER_STEPS.slow * 3;
    else if (b === 'double') s.power.double = POWER_STEPS.double * 4;
  }
}

/** The combo's multiplier: one more for every four clouds tickled away without a pause, up to five. */
export const multiplier = (s: GameState): number => Math.min(5, 1 + Math.floor(s.combo / 4));
/** How many waves the stage has (0 in endless, which has no end). */
export const waveCount = (s: GameState): number => s.cfg.waves?.length ?? 0;

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** A mouse, or a tap: the rocket flies to a place of the field (it keeps its height when `y` is left out). */
export function steerTo(s: GameState, x: number, y: number = s.rocket.y): void {
  s.input.tx = clamp(x, ROCKET.side, FIELD.w - ROCKET.side);
  s.input.ty = clamp(y, ROCKET.top, ROCKET.bottom);
}
/** A finger sliding: the place the rocket flies to moves by as much, so the finger never has to cover the rocket. */
export function nudge(s: GameState, dx: number, dy: number): void {
  const x = Number.isNaN(s.input.tx) ? s.rocket.x : s.input.tx;
  const y = Number.isNaN(s.input.ty) ? s.rocket.y : s.input.ty;
  steerTo(s, x + dx, y + dy);
}
/** Keys or a stick: a way held, each part from -1 to 1. Holding a way lets go of a finger's place. */
export function hold(s: GameState, hx: number, hy: number): void {
  s.input.hx = clamp(hx, -1, 1);
  s.input.hy = clamp(hy, -1, 1);
  if (hx || hy) { s.input.tx = NaN; s.input.ty = NaN; }
}
/** The sun flash: clears what is falling and tickles every cloud a little. */
export function flash(s: GameState): void { s.input.flash = true; }

/* ---------------- tickling ---------------- */

let hitStep = -1;

/** A cloud has had enough: it turns white and floats away, leaving its points, perhaps a raindrop and its gift. */
function cheer(s: GameState, e: Enemy): void {
  const def = CLOUDS[e.kind];
  e.st = 'happy'; e.t = 0; e.hid = false; e.hp = 0;
  if (e.wave === s.wave) s.left--;
  s.tickled++;
  s.combo++;
  s.comboIn = s.cfg.loadout.comboHold;
  if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  const points = Math.round(def.pts * multiplier(s) * (s.power.double > 0 ? 2 : 1) * s.cfg.loadout.pointsK);
  s.score += points;
  if (rand(s) < def.rain) {
    const n = e.kind === 'grump' ? 3 : e.kind === 'drizzler' ? 2 : 1;
    for (let i = 0; i < n; i++) spawnPick(s, 'drop', e.x + (i - (n - 1) / 2) * 0.5, e.y);
  }
  if (e.gift) spawnPick(s, giftOf(s, e.gift), e.x, e.y);
  if (e.kind === 'puffer') {
    // three cloudlets, each to a place of its own beside where the puffer was
    for (let i = -1; i <= 1; i++) {
      const m = spawnEnemy(s, 'mini', e.wave, -1);
      if (!m) break;
      m.st = 'back'; m.ax = e.x; m.ay = e.y; m.bx = e.x + i * 0.6; m.by = e.y - 0.8;
      m.hx = clamp(e.x + i * 1.05, 0.6, FIELD.w - 0.6); m.hy = clamp(e.y + (i ? 0.25 : 0.75), 1, 8); m.x = m.px = e.x; m.y = m.py = e.y;
      if (e.wave === s.wave) s.left++;
    }
  }
  events.push({ type: 'cheer', x: e.x, y: e.y, kind: e.kind, points, combo: s.combo });
  if (e.kind === 'boss' && s.boss) {
    // its helpers cheer up with it, and what was falling melts away
    for (const o of s.enemies) if (o.on && o !== e && o.st !== 'happy') { o.st = 'happy'; o.t = 0; o.hid = false; if (o.wave === s.wave) s.left--; }
    for (const h of s.hazards) h.on = false;
    for (const w of s.walls) w.on = false;
    for (const m of s.marks) m.on = false;
    s.gust = 0;
    events.push({ type: 'bossDown', boss: s.boss.id, x: e.x, y: e.y });
    s.boss = null;
  }
}

/** What a cloud's gift turns out to be: mostly the beam in use (its power rises), sometimes another. */
function giftOf(s: GameState, spec: GiftSpec): GiftKind {
  if (spec !== 'beam' && spec !== 'change') return spec;
  const beams = s.cfg.beams;
  const now = s.rocket.beam;
  const others = beams.filter((b) => b !== now);
  if (spec === 'change') return others.length ? others[randInt(s, others.length)]! : now === 'spark' ? 'sun' : 'spark';
  if (!others.length || (s.rocket.power < MAX_POWER && rand(s) < 0.72)) return now;
  return others[randInt(s, others.length)]!;
}

/**
 * A beam touches a cloud at (x, y), flying (vx, vy). True when the beam was taken (by the cloud, or by what guards it);
 * false when it passes by (a cloud that hides, or one already giggling).
 */
function tickle(s: GameState, e: Enemy, dmg: number, x: number, y: number, kind: BeamKind, vx: number, vy: number): boolean {
  if (!ticklish(e)) return false;
  const k = e.kind;
  if (k === 'mirror' && e.aux < MIRROR.lifts && (kind === 'sun' || kind === 'spark')) {
    // the mirror sends beams back as a slow snowflake, now and then (and, as all that falls, less often once the game has eased)
    if (e.fireIn <= 0) {
      e.fireIn = 40 * (1 + s.ease);
      spawnHazard(s, 'flake', e.x, e.y + e.r, (rand(s) - 0.5) * 1.2, HAZARDS.flake.v * fallK(s));
      events.push({ type: 'block', x, y, how: 'mirror' });
    }
    return true;
  }
  if (k === 'umbrella' && Math.abs(x - e.x) < 0.36 && Math.abs(vx) < 0.45 * Math.abs(vy)) {
    if (s.step - e.hitAt > 8) { e.hitAt = s.step; events.push({ type: 'block', x, y, how: 'umbrella' }); }
    return true;
  }
  if (k === 'frosty' && e.ice > 0) {
    if (kind !== 'ribbon' || s.step % 8 === 0) { e.ice--; e.hitAt = s.step; events.push({ type: 'block', x, y, how: 'ice' }); }
    return true;
  }
  e.hp -= k === 'boss' && !(s.boss && s.boss.weak > 0) ? dmg * BOSS_SULK : dmg;
  e.hitAt = s.step;
  if (hitStep !== s.step && (kind !== 'ribbon' || s.step % 6 === 0)) { hitStep = s.step; events.push({ type: 'hit', x, y }); }
  if (e.hp <= 0) cheer(s, e);
  return true;
}

/** Something bumped the rocket: a shield bubble and a power level go, and it blinks for a moment, safe. */
export function bump(s: GameState): void {
  const r = s.rocket;
  if (r.safe > 0 || s.status !== 'playing') return;
  r.bubbles--;
  s.bumps++;
  if (!s.cfg.loadout.keepPower && r.power > s.cfg.loadout.power) r.power--;
  r.safe = TIME.safe;
  s.combo = 0;
  if (s.cfg.ease && s.bumps >= 2) s.ease = Math.max(s.ease, Math.min(3, s.bumps - 1));
  events.push({ type: 'bump', x: r.x, y: r.y, left: r.bubbles });
  if (r.bubbles <= 0) {
    s.status = 'lost';
    s.cause = 'bubbles';
    events.push({ type: 'lost', cause: 'bubbles' });
  }
}

/** What the rocket was let through while it blinked: the blinking lasts until it is out of it again. */
const letThrough = (r: GameState['rocket']): void => { r.safe = Math.max(r.safe, 2); };

/* ---------------- the rocket ---------------- */

/**
 * A held way starts gently and quickens (shares of the rocket's speed; the last over two thirds of a second). A key is
 * let go a tenth of a second late, and at the speed that suits a finger's place a short press flew the rocket past
 * every gap: with the same reactions a player who won every flight by finger won one to five in ten by keys.
 */
const HELD = { from: 0.3, to: 0.6, steps: 40 };
const quicken = (k: number, h: number): number => (!h ? 0 : Math.sign(h) * (Math.sign(k) === Math.sign(h) ? Math.min(HELD.to, Math.abs(k) + (HELD.to - HELD.from) / HELD.steps) : HELD.from));

function moveRocket(s: GameState): void {
  const r = s.rocket;
  const i = s.input;
  r.px = r.x;
  r.py = r.y;
  const v = s.cfg.loadout.speed * DT;
  i.kx = quicken(i.kx, i.hx);
  i.ky = quicken(i.ky, i.hy);
  if (i.hx || i.hy) { r.x += Math.abs(i.hx) * i.kx * v; r.y += Math.abs(i.hy) * i.ky * v; }
  else if (!Number.isNaN(i.tx)) {
    // the wind carries the place the rocket is flying to as well: the player pushes back
    if (s.push) i.tx = clamp(i.tx + s.push * DT, ROCKET.side, FIELD.w - ROCKET.side);
    const dx = i.tx - r.x;
    const dy = i.ty - r.y;
    const d = Math.hypot(dx, dy);
    if (d <= v) { r.x = i.tx; r.y = i.ty; } else { r.x += (dx / d) * v; r.y += (dy / d) * v; }
  } else r.x += s.push * DT;
  if (i.hx || i.hy) r.x += s.push * DT;
  r.x = clamp(r.x, ROCKET.side, FIELD.w - ROCKET.side);
  r.y = clamp(r.y, ROCKET.top, ROCKET.bottom);
}

function shoot(s: GameState, kind: BeamKind, x: number, y: number, vx: number, vy: number, dmg: number, r: number, life: number): void {
  for (const sh of s.shots) {
    if (sh.on) continue;
    sh.on = true; sh.kind = kind; sh.x = sh.px = x; sh.y = sh.py = y; sh.vx = vx; sh.vy = vy; sh.dmg = dmg; sh.r = r; sh.life = life; sh.last = -1;
    return;
  }
}

/** The beam fires by itself: nobody presses anything. */
function fire(s: GameState): void {
  const r = s.rocket;
  const b = beamShot(r.beam, r.power, s.cfg.loadout.strength);
  if (r.beam === 'ribbon') {
    // a ribbon of light that sweeps from side to side: every cloud it lies across is tickled
    r.lean = Math.sin((s.step * TAU) / 100) * b.spread;
    const ux = Math.sin(r.lean);
    const uy = -Math.cos(r.lean);
    for (const e of s.enemies) {
      if (!ticklish(e)) continue;
      const along = (e.x - r.x) * ux + (e.y - (r.y - 0.4)) * uy;
      if (along < 0 || along > 11) continue;
      const off = Math.abs((e.x - r.x) * uy - (e.y - (r.y - 0.4)) * ux);
      if (off < e.r + b.r) tickle(s, e, b.dmg, r.x + ux * along, r.y - 0.4 + uy * along, 'ribbon', ux, uy);
    }
    return;
  }
  if (--r.fireIn > 0) return;
  r.fireIn = b.every;
  const y = r.y - 0.5;
  for (let i = 0; i < b.n; i++) {
    const k = i - (b.n - 1) / 2;
    if (r.beam === 'sun') shoot(s, 'sun', r.x + k * b.spread, y, 0, -b.speed, b.dmg, b.r, b.life);
    else if (r.beam === 'bubble') shoot(s, 'bubble', r.x + k * b.spread, y, 0, -b.speed, b.dmg, b.r, b.life);
    else {
      const a = r.beam === 'spark' ? (b.n > 1 ? k / (b.n - 1) : 0) * b.spread : k * b.spread;
      shoot(s, r.beam, r.x, y, Math.sin(a) * b.speed, -Math.cos(a) * b.speed, b.dmg, b.r, b.life);
    }
  }
  events.push({ type: 'fire', beam: r.beam });
}

function sunFlash(s: GameState): void {
  const r = s.rocket;
  s.input.flash = false;
  if (s.flashIn > 0) return;
  // with none left, or a sky with nothing in it, the lamp only blinks: no flash is spent on nothing
  if (r.flashes <= 0 || !(s.hazards.some((h) => h.on) || s.marks.some((m) => m.on) || s.enemies.some((e) => e.on && e.st !== 'happy' && e.t >= 0 && e.y >= -0.5))) {
    s.flashIn = 12;
    events.push({ type: 'noflash', x: r.x, y: r.y });
    return;
  }
  r.flashes--;
  s.flashIn = 50;
  s.flashAt = s.step;
  s.flashesUsed++;
  let cleared = 0;
  for (const h of s.hazards) if (h.on) { h.on = false; cleared++; }
  for (const m of s.marks) if (m.on && m.kind === 'lane') m.on = false;
  s.score += cleared * POINTS.cleared;
  r.safe = Math.max(r.safe, 40);
  const dmg = (5 + 0.5 * tickleRate(r.power)) * s.cfg.loadout.strength;
  for (const e of s.enemies) {
    if (!e.on || e.st === 'happy' || e.t < 0 || e.y < -0.5) continue;
    // the flash reaches every cloud, whatever guards it
    e.ice = 0;
    e.hp -= dmg;
    e.hitAt = s.step;
    if (e.hp <= 0) cheer(s, e);
  }
  events.push({ type: 'flash', x: r.x, y: r.y, cleared });
}

/* ---------------- the waves ---------------- */

function slotOf(s: GameState, e: Enemy): void {
  if (e.slot < 0) { P.x = e.hx; P.y = e.hy; return; }
  slotAt(s.spec.shape, s.spec.motion, e.slot, s.slots, s.formT, P);
}

/** A cloud that crosses the sky without taking a place: a courier with a gift, a drizzler of a flock, a streaker. */
export function sendAcross(s: GameState, kind: 'courier' | 'drizzler' | 'streaker', y: number, dir: number, gift: GiftSpec | '' = ''): Enemy | null {
  const e = spawnEnemy(s, kind, -1, -1);
  if (!e) return null;
  e.st = 'cross'; e.dir = dir; e.hy = y; e.x = e.px = dir > 0 ? -1 : FIELD.w + 1; e.y = e.py = y;
  e.cx = kind === 'streaker' ? 4.6 : kind === 'courier' ? 2.2 : 2.6;
  e.gift = gift;
  e.fireIn = 50;
  return e;
}

function beginWave(s: GameState): void {
  s.wave++;
  const w = s.cfg.waves ? s.cfg.waves[s.wave]! : endlessWave(s, s.wave, s.cfg.difficulty ?? 'classic');
  s.spec = w;
  s.waveT = 0;
  s.formT = 0;
  s.left = 0;
  s.sent = 0;
  s.sendIn = 40;
  s.windT = 0;
  s.gust = 0;
  if (s.cfg.mode === 'endless') s.sky = endlessSky(s.wave);
  if (w.type === 'form') {
    const places = w.kinds.filter((k) => k !== 'streaker');
    s.slots = places.length;
    let slot = 0;
    w.kinds.forEach((kind, i) => {
      if (kind === 'streaker') { const e = sendAcross(s, 'streaker', 1.2 + (i % 3) * 0.9, i % 2 ? 1 : -1); if (e) e.t = -240 - i * 45; return; }
      const e = spawnEnemy(s, kind, s.wave, slot);
      if (!e) return;
      slotAt(w.shape, w.motion, slot, s.slots, 0, P);
      const left = w.entry === 1 || (w.entry === 3 && slot % 2 === 0);
      e.t = -10 - slot * 7;
      if (w.entry === 0) { e.ax = P.x; e.ay = -1.5; e.bx = P.x + (slot % 2 ? 2 : -2); e.by = 1; }
      else if (w.entry === 2 || !left) { e.ax = FIELD.w + 1.5; e.ay = 2; e.bx = 5.5; e.by = 8.4; }
      else { e.ax = -1.5; e.ay = 2; e.bx = 4.5; e.by = 8.4; }
      e.x = e.px = e.ax; e.y = e.py = e.ay;
      slot++;
      s.left++;
    });
    // the gifts, handed out along the formation
    w.gifts.forEach((g, j) => {
      const at = Math.floor(((j + 0.5) * s.slots) / w.gifts.length);
      const e = s.enemies.find((o) => o.on && o.wave === s.wave && o.slot === at);
      if (e) e.gift = g;
    });
    s.diveIn = w.dive ? (w.dive / paceNow(s)) * 0.8 : 0;
  } else if (w.type === 'boss') startBoss(s);
  // a player down to the last bubble in a game that has eased is sent a shield
  if (s.cfg.ease && s.ease > 0 && s.rocket.bubbles <= 1 && s.easedGift !== s.wave) { s.easedGift = s.wave; sendAcross(s, 'courier', 2.4, s.rocket.x < 5 ? -1 : 1, 'shield'); }
  events.push({ type: 'waveStart', wave: s.wave, kind: w.type, wind: w.wind, boss: w.boss });
}

function endWave(s: GameState): void {
  const bonus = POINTS.wave * Math.min(10, s.wave + 1);
  s.score += bonus;
  events.push({ type: 'wave', wave: s.wave, bonus });
  s.pause = 80;
  s.gust = 0;
  if (s.cfg.waves && s.wave >= s.cfg.waves.length - 1) {
    const won = POINTS.bubble * s.rocket.bubbles;
    s.score += won;
    // the raindrops still falling are the child's too
    for (const p of s.picks) if (p.on && p.kind === 'drop') { p.on = false; s.drops++; events.push({ type: 'pick', kind: 'drop', x: p.x, y: p.y, points: 0, power: s.rocket.power, beam: s.rocket.beam, changed: false }); }
    s.status = 'won';
    events.push({ type: 'won', bonus: won });
  }
}

/** The wind: an arrow first, then a push for three seconds, then calm. */
function wind(s: GameState): void {
  const dir = s.spec.wind || s.gust || (s.blowers > 0 ? s.blowDir : 0);
  if (!dir) { s.push *= 0.9; if (Math.abs(s.push) < 0.05) s.push = 0; s.windT = 0; s.windDir = 0; return; }
  // (a boss's gust is one of its moves, and under the snow globe slow like all of them: half as strong for twice as long)
  const k = s.gust ? slowK(s) : 1;
  if (k < 1 && s.step % 2) return;
  const c = s.windT++ % 420;
  // (the way is chosen with the arrow and kept: windy clouds that cross the middle meanwhile do not turn a wind already told; blowing
  // one way to its end it moves the rocket further, so theirs is softer than a whole sky's)
  if (c === 0) { s.windDir = dir; addMark(s, 'wind', FIELD.w / 2, 8, 0, 110, dir); events.push({ type: 'wind', dir }); }
  if (c >= 110 && c < 290) s.push = s.windDir * k * (s.spec.wind || s.gust ? 3 : 2) * Math.min(1, (c - 110) / 20);
  else { s.push *= 0.9; if (Math.abs(s.push) < 0.05) s.push = 0; }
}

/** Now and then a cloud of the formation swoops down at where the rocket is. */
function dives(s: GameState): void {
  const w = s.spec;
  if (!w.dive || (s.diveIn -= slowK(s)) > 0) return;
  s.diveIn = (w.dive / paceNow(s)) * (0.7 + rand(s) * 0.6);
  let out = 0;
  let total = 0;
  for (const e of s.enemies) {
    if (!e.on) continue;
    if (e.st === 'tell' || e.st === 'dive') out++;
    else if (e.st === 'form' && !e.hid) total += CLOUDS[e.kind].dive;
  }
  if (out >= w.divers || total <= 0) return;
  let roll = rand(s) * total;
  for (const e of s.enemies) {
    if (!e.on || e.st !== 'form' || e.hid) continue;
    roll -= CLOUDS[e.kind].dive;
    if (roll <= 0) { tellDive(s, e); return; }
  }
}

/** A wave with nothing to tickle: shooting stars down lit lanes, a flock of drizzlers, cloud walls with a gap. */
function timed(s: GameState): void {
  const w = s.spec;
  const total = Math.round(w.sec * 60);
  const pace = paceNow(s);
  if (--s.sendIn <= 0) {
    if (w.type === 'meteor' && s.waveT < total - 100) {
      s.sendIn = Math.round(40 / (0.6 + 0.5 * pace));
      // every third one comes for the rocket, so nobody sits a shower out in a corner
      addMark(s, 'lane', s.sent % 3 === 2 ? s.rocket.x : 0.6 + rand(s) * (FIELD.w - 1.2), 0, 0.9, 55, 2);
      s.sent++;
    } else if (w.type === 'bonus' && s.sent < 12 && s.waveT < total - 200) {
      s.sendIn = 30;
      sendAcross(s, 'drizzler', 2 + (s.sent % 3) * 1.4, s.sent % 2 ? 1 : -1);
      s.sent++;
    } else if (w.type === 'gap' && s.waveT < total - 260) {
      s.sendIn = 175;
      const last = s.sent ? s.diveIn : FIELD.w / 2;
      const gapW = Math.max(2.1, 3 - pace * 0.6) + 0.4 * s.ease;
      // (the gap never moves further than the rocket can fly before the wall comes)
      const x = clamp(last + (rand(s) - 0.5) * 7, 1 + gapW / 2, FIELD.w - 1 - gapW / 2);
      s.diveIn = x;
      addWall(s, x, gapW, 2.6 + pace * 0.7);
      s.sent++;
    }
  }
  if (s.waveT >= total) endWave(s);
}

/* ---------------- the clouds ---------------- */

function drop(s: GameState, e: Enemy, kind: HazardKind): void {
  const v = HAZARDS[kind].v * fallK(s);
  const y = e.y + e.r * 0.7;
  if (e.kind === 'aimer') {
    // lobbed at where the rocket is, never flatter than a slant
    const dx = clamp(s.rocket.x - e.x, -(s.rocket.y - y) * 0.8, (s.rocket.y - y) * 0.8);
    const d = Math.hypot(dx, s.rocket.y - y) || 1;
    spawnHazard(s, 'hail', e.x, y, (dx / d) * v, ((s.rocket.y - y) / d) * v);
  } else if (kind === 'snow') {
    spawnHazard(s, 'snow', e.x - 0.25, y, -0.5, v);
    spawnHazard(s, 'snow', e.x + 0.25, y, 0.5, v);
  } else if (kind === 'bolt') {
    // a lane lights up first, then the zigzag comes down it
    addMark(s, 'lane', e.x, e.y, 0.9, 48, 3);
    return;
  } else if (kind === 'pebble') {
    const turn = rand(s) * TAU;
    for (let i = 0; i < 9; i++) spawnHazard(s, 'pebble', e.x, e.y, Math.cos(turn + (i * TAU) / 9) * v, Math.sin(turn + (i * TAU) / 9) * v);
  } else spawnHazard(s, kind, e.x, y, 0, v);
  events.push({ type: 'haz', kind, x: e.x, y });
}

/** How far beside its place a zigzag is; `k`: how much of it, so it neither starts nor stops with a jump. */
const zig = (s: GameState, e: Enemy, k: number): number => Math.sin(s.formT * 0.07 + e.id * 1.3) * 0.55 * k;

/** What a cloud does in its place: drop something now and then, and its own trick. */
function trick(s: GameState, e: Enemy, k: number): void {
  const def = CLOUDS[e.kind];
  if (def.drop && e.y > 0) {
    e.fireIn -= k;
    if (e.fireIn <= 0) {
      e.fireIn = (def.every! / paceNow(s)) * (0.7 + rand(s) * 0.6);
      drop(s, e, def.drop);
    }
  } else if (e.fireIn > 0) e.fireIn -= k;
  switch (e.kind) {
    case 'zigzag': e.x += zig(s, e, Math.min(1, Math.max(0, e.t - TIME.entry) / 40)); break;
    case 'shy': e.aux = (e.aux + k) % SHY.turn; e.hid = e.aux > SHY.hides; break;
    case 'mirror': e.aux = (e.aux + k) % MIRROR.turn; break;
    case 'orbiter': e.aux += 0.045 * k; break;
    case 'windy': s.blowers++; s.blowDir = e.x < FIELD.w / 2 ? 1 : -1; break;
    case 'wisp': {
      const was = e.aux;
      e.aux += k;
      e.hid = e.aux > WISP.fades;
      if (was < WISP.moves && e.aux >= WISP.moves && e.slot >= 0) {
        // it changes places with another cloud of the formation while it is mist
        const others = s.enemies.filter((o) => o.on && o !== e && o.st === 'form' && o.slot >= 0 && o.wave === e.wave);
        const o = others[randInt(s, Math.max(1, others.length))];
        if (o) {
          const slot = e.slot; e.slot = o.slot; o.slot = slot;
          o.st = 'back'; o.t = 0; o.ax = o.x; o.ay = o.y; o.bx = (o.x + e.x) / 2; o.by = Math.min(o.y, e.y) - 0.8;
        }
      }
      if (e.aux >= WISP.back) e.aux = 0;
      break;
    }
    case 'gloomer':
      // (it, too, is slower once the game has eased)
      e.aux += k / (1 + s.ease);
      if (e.aux >= 110) {
        e.aux = 0;
        for (const o of s.enemies) {
          if (!o.on || o === e || o.st === 'happy' || o.kind === 'boss' || o.kind === 'gloomer' || o.hp >= o.hp0) continue;
          if (Math.abs(o.x - e.x) < 1.7 && Math.abs(o.y - e.y) < 1.7) o.hp = Math.min(o.hp0, o.hp + o.hp0 * 0.12);
        }
      }
      break;
    default:
  }
}

function clouds(s: GameState): void {
  const k = slowK(s);
  const r = s.rocket;
  s.blowers = 0;
  for (const e of s.enemies) {
    if (!e.on) continue;
    e.px = e.x;
    e.py = e.y;
    if (e.st === 'happy') {
      e.t++;
      e.y -= 2.2 * DT;
      e.x += Math.sin(e.t * 0.1 + e.id) * 0.012;
      if (e.t > 90) e.on = false;
      continue;
    }
    e.t += k;
    if (e.t < 0) continue;
    switch (e.st) {
      case 'in': {
        slotOf(s, e);
        const u = easeInOut(Math.min(1, e.t / TIME.entry));
        const v = 1 - u;
        e.x = v * v * e.ax + 2 * u * v * e.bx + u * u * P.x;
        e.y = v * v * e.ay + 2 * u * v * e.by + u * u * P.y;
        if (e.t >= TIME.entry) e.st = 'form';
        break;
      }
      case 'form':
        slotOf(s, e);
        e.x = P.x;
        e.y = P.y;
        trick(s, e, k);
        break;
      case 'tell':
        slotOf(s, e);
        e.x = P.x + Math.sin(e.t * 0.9) * 0.07 + (e.kind === 'zigzag' ? zig(s, e, Math.max(0, 1 - e.t / 30)) : 0);
        e.y = P.y;
        if (e.t >= TIME.tell) { e.st = 'dive'; e.t = 0; e.ax = e.x; e.ay = e.y; }
        break;
      case 'dive': {
        const u = Math.min(1, e.t / (TIME.dive / (0.8 + 0.25 * paceNow(s))));
        const v = 1 - u;
        e.x = v * v * v * e.ax + 3 * u * v * v * e.bx + 3 * u * u * v * e.cx + u * u * u * e.dx;
        e.y = v * v * v * e.ay + 3 * u * v * v * e.by + 3 * u * u * v * e.cy + u * u * u * e.dy;
        const near = e.r * 0.75 + ROCKET.r;
        const met = (e.x - r.x) * (e.x - r.x) + (e.y - r.y) * (e.y - r.y) < near * near;
        const touched = met && r.safe <= 0;
        if (touched) bump(s); else if (met) letThrough(r);
        if (touched || u >= 1) {
          // back to its place: from where it bounced, or round from the top
          e.st = 'back'; e.t = 0;
          if (touched) { e.ax = e.x; e.ay = e.y; e.bx = e.x; e.by = e.y - 3; } else { slotOf(s, e); e.ax = P.x; e.ay = -1.6; e.bx = P.x; e.by = 0; e.x = e.px = e.ax; e.y = e.py = e.ay; }
        }
        break;
      }
      case 'back': {
        slotOf(s, e);
        const u = easeInOut(Math.min(1, e.t / TIME.back));
        const v = 1 - u;
        e.x = v * v * e.ax + 2 * u * v * e.bx + u * u * P.x;
        e.y = v * v * e.ay + 2 * u * v * e.by + u * u * P.y;
        if (e.t >= TIME.back) e.st = 'form';
        break;
      }
      case 'cross':
        e.x += e.dir * e.cx * DT * k;
        e.y = e.hy + Math.sin(e.t * 0.05 + e.id) * 0.3;
        if (e.kind === 'streaker' && e.x > 0.5 && e.x < FIELD.w - 0.5 && (e.fireIn -= k) <= 0) {
          e.fireIn = CLOUDS.streaker.every! / Math.max(0.6, paceNow(s));
          spawnHazard(s, 'hail', e.x, e.y + 0.4, 0, HAZARDS.hail.v * fallK(s) * 0.8);
        }
        if (e.x < -1.6 || e.x > FIELD.w + 1.6) e.on = false;
        break;
      default:
    }
  }
}

/* ---------------- beams, what falls, what is gathered ---------------- */

function shots(s: GameState): void {
  for (let i = 0; i < s.shots.length; i++) {
    const sh = s.shots[i]!;
    if (!sh.on) continue;
    sh.px = sh.x;
    sh.py = sh.y;
    if (sh.kind === 'firefly') {
      // a firefly seeks: it picks the nearest cloud now and then and turns towards it
      if ((s.step + i) % 6 === 0 || sh.last < 0) {
        let best = Infinity;
        sh.last = -1;
        for (let j = 0; j < s.enemies.length; j++) {
          const e = s.enemies[j]!;
          if (!ticklish(e) || e.y < 0) continue;
          const d = (e.x - sh.x) * (e.x - sh.x) + (e.y - sh.y) * (e.y - sh.y);
          if (d < best) { best = d; sh.last = j; }
        }
      }
      const e = sh.last >= 0 ? s.enemies[sh.last]! : null;
      if (e && ticklish(e)) {
        const sp = Math.hypot(sh.vx, sh.vy) || 1;
        const want = Math.atan2(e.y - sh.y, e.x - sh.x);
        const now = Math.atan2(sh.vy, sh.vx);
        let turn = want - now;
        while (turn > Math.PI) turn -= TAU;
        while (turn < -Math.PI) turn += TAU;
        const a = now + clamp(turn, -0.12, 0.12);
        sh.vx = Math.cos(a) * sp;
        sh.vy = Math.sin(a) * sp;
      }
    }
    sh.x += sh.vx * DT;
    sh.y += sh.vy * DT;
    // (above the field it only flies on out of sight: nothing up there can be tickled)
    if (--sh.life <= 0 || sh.y < -7 || sh.y > FIELD.h + 0.5 || sh.x < -0.5 || sh.x > FIELD.w + 0.5) { sh.on = false; continue; }
    if (sh.y < -0.6) continue;
    for (const e of s.enemies) {
      if (!e.on || e.st === 'happy' || e.t < 0) continue;
      const dy = e.y - sh.y;
      const dx = e.x - sh.x;
      if (e.kind === 'orbiter' && sh.kind !== 'bubble' && !e.hid && dy > -1.3 && dy < 1.3 && dx > -1.4 && dx < 1.4) {
        // its two pebbles stop a beam (a bubble slips past them)
        let stopped = false;
        for (let j = 0; j < 2 && !stopped; j++) {
          const qx = e.x + Math.cos(e.aux + j * Math.PI) * 0.95 - sh.x;
          const qy = e.y + Math.sin(e.aux + j * Math.PI) * 0.42 - sh.y;
          stopped = qx * qx + qy * qy < (0.24 + sh.r) * (0.24 + sh.r);
        }
        if (stopped) { sh.on = false; if (s.step % 3 === 0) events.push({ type: 'block', x: sh.x, y: sh.y, how: 'pebble' }); break; }
      }
      const rr = e.r + sh.r;
      if (dy > rr || dy < -rr || dx > rr || dx < -rr || dx * dx + dy * dy > rr * rr) continue;
      if (sh.kind === 'bubble' && sh.last === e.id) continue;
      if (!tickle(s, e, sh.dmg, sh.x, sh.y, sh.kind, sh.vx, sh.vy)) continue;
      if (sh.kind === 'bubble') sh.last = e.id; else { sh.on = false; break; }
    }
  }
}

function falling(s: GameState): void {
  const k = slowK(s);
  const r = s.rocket;
  for (const h of s.hazards) {
    if (!h.on) continue;
    h.px = h.x;
    h.py = h.y;
    h.t += k;
    // a star hangs where it was hung until its moment comes
    if (h.kind === 'star' && h.t < FUSE.star) continue;
    if (h.kind === 'puff' && h.t >= FUSE.puff) {
      // the puffball bursts into six flakes, none of them straight down
      h.on = false;
      const v = HAZARDS.flake.v * fallK(s);
      for (let i = 0; i < 6; i++) spawnHazard(s, 'flake', h.x, h.y, Math.cos((i * TAU) / 6) * v, Math.sin((i * TAU) / 6) * v);
      events.push({ type: 'haz', kind: 'puff', x: h.x, y: h.y });
      continue;
    }
    let vx = h.vx;
    if (h.kind === 'snow') vx += Math.sin(h.t * 0.06) * 1.1 * (h.vx < 0 ? -1 : 1);
    // (half a zig first: it winds about the middle of its lane)
    else if (h.kind === 'bolt') vx = (Math.floor((h.t + 4) / 10) % 2 ? 1 : -1) * 2.6;
    h.x += vx * DT * k;
    h.y += h.vy * DT * k;
    if (h.y > FIELD.h + 0.6 || h.y < -1.6 || h.x < -1 || h.x > FIELD.w + 1) { h.on = false; continue; }
    const near = h.r + ROCKET.r;
    if ((h.x - r.x) * (h.x - r.x) + (h.y - r.y) * (h.y - r.y) >= near * near) continue;
    if (r.safe > 0) letThrough(r); else { h.on = false; bump(s); }
  }
  for (const w of s.walls) {
    if (!w.on) continue;
    w.py = w.y;
    w.y += w.vy * DT * k;
    if (w.y > FIELD.h + 1.2) { w.on = false; continue; }
    if (!w.hit && Math.abs(w.y - r.y) < 0.5 && Math.abs(r.x - w.gapX) > w.gapW / 2 - 0.12) { w.hit = true; bump(s); }
  }
  for (const m of s.marks) {
    if (!m.on) continue;
    if ((m.t += m.kind === 'wind' && !s.gust ? 1 : k) < m.dur) continue;
    m.on = false;
    if (m.kind !== 'lane' || !m.dir) continue;
    const kind = LANE_KIND[m.dir]!;
    spawnHazard(s, kind, m.x, m.dir === 3 ? m.y + 0.5 : -0.4, 0, HAZARDS[kind].v * fallK(s));
    events.push({ type: 'haz', kind, x: m.x, y: Math.max(0, m.y) });
  }
}

function take(s: GameState, kind: 'drop' | GiftKind, x: number, y: number): void {
  const r = s.rocket;
  const L = s.cfg.loadout;
  const twice = s.power.double > 0 ? 2 : 1;
  let points = 0;
  let changed = false;
  if (kind === 'drop') {
    s.drops++;
    points = POINTS.drop * twice;
    if (r.flashes < MAX_FLASHES && ++r.charge >= L.need) { r.charge = 0; r.flashes++; events.push({ type: 'charged', flashes: r.flashes }); }
  } else {
    s.gifts++;
    points = POINTS.gift * twice;
    if (kind === 'shield') r.bubbles = Math.min(L.bubbles + 2, r.bubbles + 1);
    else if (kind === 'magnet') s.power.magnet = Math.max(s.power.magnet, POWER_STEPS.magnet);
    else if (kind === 'slow') s.power.slow = Math.max(s.power.slow, POWER_STEPS.slow);
    else if (kind === 'double') s.power.double = Math.max(s.power.double, POWER_STEPS.double);
    else if (kind === r.beam) { if (r.power < MAX_POWER) r.power++; else points = POINTS.full * twice; }
    else { r.beam = kind; r.fireIn = 6; changed = true; }
  }
  s.score += points;
  events.push({ type: 'pick', kind, x, y, points, power: r.power, beam: r.beam, changed });
}

function gathered(s: GameState): void {
  const r = s.rocket;
  const reach = s.power.magnet > 0 ? 30 : s.cfg.loadout.magnet;
  for (const p of s.picks) {
    if (!p.on) continue;
    p.px = p.x;
    p.py = p.y;
    p.t++;
    const dx = r.x - p.x;
    const dy = r.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 0.72) { p.on = false; take(s, p.kind, p.x, p.y); continue; }
    // raindrops are pulled in from the magnet's reach; gifts too while the magnet gift runs
    if (d < reach && (p.kind === 'drop' || s.power.magnet > 0)) { p.x += (dx / d) * 9 * DT; p.y += (dy / d) * 9 * DT; }
    else p.y += p.vy * DT;
    if (p.y > FIELD.h + 0.8) p.on = false;
  }
}

/* ---------------- a step ---------------- */

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.power.magnet > 0) s.power.magnet--;
  if (s.power.slow > 0) s.power.slow--;
  if (s.power.double > 0) s.power.double--;
  if (s.flashIn > 0) s.flashIn--;
  if (s.rocket.safe > 0) s.rocket.safe--;
  if (s.combo > 0 && --s.comboIn <= 0) s.combo = 0;

  moveRocket(s);
  if (s.input.flash) sunFlash(s);
  fire(s);

  // the wave: the next one after a breath, else the one that is on
  if (s.pause > 0) { if (--s.pause === 0) beginWave(s); }
  else {
    s.waveT++;
    s.formT += slowK(s);
    wind(s);
    const w = s.spec;
    if (w.type === 'form') {
      dives(s);
      if (s.waveT === TIME.patience) {
        // nobody waits for ever: the clouds still sulking get bored and drift off
        let any = false;
        for (const e of s.enemies) if (e.on && e.wave === s.wave && e.st !== 'happy') { e.st = 'happy'; e.t = 0; e.bored = true; e.hid = false; s.left--; any = true; }
        if (any) events.push({ type: 'bored' });
      }
    } else if (w.type === 'boss') tickBoss(s);
    else timed(s);
  }

  clouds(s);
  shots(s);
  falling(s);
  gathered(s);

  if (s.pause === 0 && s.status === 'playing' && (s.spec.type === 'form' || s.spec.type === 'boss') && s.left <= 0 && s.waveT > 30) endWave(s);
  if (s.status !== 'playing') settle(s);
  return events;
}

/**
 * The stage is over: the beams still in the air go out, and after a win so does whatever was still falling. Nothing
 * steps after this, so what stayed would hang in the sky behind the result.
 */
function settle(s: GameState): void {
  for (const sh of s.shots) sh.on = false;
  if (s.status === 'won') for (const h of s.hazards) h.on = false;
}
