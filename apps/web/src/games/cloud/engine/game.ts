import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { ALL_POWERS } from './types';
import type { CloudEvent, GameConfig, GameState, Gate, PowerKind } from './types';

/** The simulation's fixed step: 60 a second, whatever the display's rate (the picture is drawn in between). */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;

/** The sky's height in cells, from its top to the grass. */
export const SKY = 9;
/** Nori's radius, how thick a gate's tree is along the sky, and how big a storm cloud may be. */
export const NORI_R = 0.42;
export const GATE_LEN = 0.9;
export const STORM_R = { min: 0.42, max: 0.55 } as const;
/**
 * How he sinks and what a puff does: the pull down (cells a second, each second), the speed up a puff gives, and the
 * fastest he ever sinks. A puff lifts him about a cell; puffs can follow one another as fast as a finger taps.
 */
export const SINK = 13;
export const PUFF = 5.1;
export const SINK_MAX = 6.5;
/** The grass sends him up again at this speed (a soft bounce, not an end), and the top of the sky just stops him. */
export const GRASS_BOUNCE = 3.6;
/** Gates are made this far ahead of him (past the edge of any screen), the first one this far from the start. */
export const SPAWN_AHEAD = 24;
export const FIRST_GATE = 11;
export const POINTS = { drop: 10, golden: 50, gate: 5 } as const;
export const COMBO_MS = 2500;
export const MAX_MULTIPLIER = 5;
export const POWER_MS: Record<PowerKind, number> = { shield: 12000, magnet: 8000, slow: 5000, double: 8000, rain: 9000 };
/** Raining, he weighs less: this much less of the sinking and of a puff's push, so he floats, and a puff still lifts him about a cell. */
export const LIGHT = { sink: 0.3, puff: 0.15 } as const;
export const sinkNow = (s: GameState): number => SINK * (1 - LIGHT.sink * s.light);
export const puffNow = (s: GameState): number => PUFF * (1 - LIGHT.puff * s.light);
/** A flower comes up under the rain every so many cells: worth more, and bigger, from under so many cells over the grass. */
export const FLOWER = { every: 1.5, ahead: 1.8, points: [5, 10, 20], under: [99, 5.2, 2.9] } as const;
/** The swallows (D-253): how long their stretch of open sky is, how far apart they come by and when first, and how their line of raindrops winds. */
export const FLOCK = { long: 24, every: 190, first: 75, wave: 1.15, turn: 2.6, drops: 1.7 } as const;
/** Where the swallows' line runs at `x`: from where he comes out of the last opening to the middle of the sky, winding. */
export function flockLine(f: { x0: number; x1: number; y: number }, x: number): number {
  const u = clamp((x - f.x0) / 8, 0, 1);
  const out = clamp((f.x1 - x) / 4, 0, 1);
  return f.y + (SKY / 2 - f.y) * u + FLOCK.wave * Math.sin((x - f.x0) / FLOCK.turn) * u * out;
}
export const SLOW_FACTOR = 0.6;
export const MAGNET_RADIUS = 2.6;
/** After a shield breaks nothing can hit him for this long. */
export const SAFE_MS = 1300;
/** How much smaller than the drawings things are when they meet: a near miss is a miss. */
const FORGIVE = 0.12;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function createGame(cfg: GameConfig): GameState {
  const mid = SKY / 2;
  return {
    cfg, status: 'playing', cause: null,
    rng: cfg.seed | 0, tick: 0, timeMs: 0, pace: 1, flowMs: 0,
    dist: 0, speed: cfg.speed.start, y: mid, vy: 0, puff: false, puffedMs: -1e9, puffs: 0,
    gates: [], storms: [], items: [], nextId: 1, flowers: [], nextFlowerX: 0, light: 0, flock: null, nextFlockAt: cfg.mode === 'endless' ? FLOCK.first : Infinity,
    nextGateX: FIRST_GATE, prevGateX: 0, prevMid: mid, spawnDone: false,
    nextPowerAt: cfg.powerEvery * 0.6,
    score: 0, drops: 0, passed: 0, hurt: 0, bumps: 0, powerUpsUsed: 0, powersDue: [],
    combo: 0, maxCombo: 0, comboUntilMs: 0,
    power: { shield: 0, magnet: 0, slow: 0, double: 0, rain: 0 },
    powerFrom: { shield: 0, magnet: 0, slow: 0, double: 0, rain: 0 },
    safeUntilMs: 0, spare: 0, fresh: true, ease: 0, calm: 0, lentMs: 0,
  };
}

/** The boosts Norișor sells for an endless run (D-174): power-ups of its own from the start, and one more chance. */
export const BOOSTS: readonly BoostKind[] = ['shield', 'slow', 'magnet', 'chance'];

/**
 * A run's boosts, put in before its first step (D-174): a power-up runs from the start for its usual time, as if it had
 * been picked up on the starting line (it is not counted as picked up); one more chance forgives the first crash, as a shield would. Nothing
 * else of the run changes: the same course for the same seed.
 */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  for (const b of boosts) {
    if (b === 'chance') s.spare++;
    else if (b === 'shield' || b === 'magnet' || b === 'slow' || b === 'double') {
      s.power[b] = s.timeMs + POWER_MS[b];
      s.powerFrom[b] = s.timeMs;
    }
  }
}

/**
 * The help of a level lost before (kit/help.ts, D-239), beside its chances: a sky that lets go. A bump on such a try
 * makes the rest of it calmer, a step for each and as many at once as there were losses: the world runs slower and the
 * openings still ahead part. One more chance alone was no help to a small child: it met the same tight opening
 * with the same hands. Nothing changes before the first bump, and the third star asks for none, so a level lost on
 * purpose is not a hair easier for whoever wants that star.
 */
export function ease(s: GameState, help: number): void { s.ease = clamp(help, 0, CALM_PACE.length - 1); }
/** The world's pace at each step of calm, and how much wider the openings stand for a step. */
export const CALM_PACE: readonly number[] = [1, 0.88, 0.78, 0.7];
export const CALM_WIDER = 0.12;
/** Under his rain (D-253) the trees he comes to draw back by this share. */
export const RAIN_WIDER = 0.25;
/** How fast an opening parts, in cells a second: seen, and never a jump. */
const PARTING = 1.6;

/** The opening a gate comes to in a calm sky: never past the edges, nor out of the room its swing needs. */
function parted(s: GameState, g: Gate, wider = CALM_WIDER * s.calm): number {
  const most = 2 * (Math.min(g.mid, SKY - g.mid) - 0.3 - g.amp);
  return Math.max(g.open, Math.min(most, (g.built ??= g.open) * (1 + wider)));
}

/** A bump of a helped run: the rest is a step calmer. False where there is no help, or no calmer to go. */
function calmDown(s: GameState): boolean {
  if (!s.ease || s.calm >= CALM_PACE.length - 1) return false;
  s.calm = Math.min(CALM_PACE.length - 1, Math.max(s.calm + 1, s.ease));
  for (const g of s.gates) if (!g.passed) g.wide = parted(s, g);
  return true;
}

/** Asks for a puff: the next step gives it. True while the sky is live. */
export function puff(s: GameState): boolean {
  if (s.status !== 'playing') return false;
  s.puff = true;
  return true;
}

export const powerOn = (s: GameState, p: PowerKind) => s.power[p] > s.timeMs;
/** The share of a power-up still left (1 just taken, 0 gone). */
export function powerLeft(s: GameState, p: PowerKind): number {
  if (!powerOn(s, p)) return 0;
  return (s.power[p] - s.timeMs) / Math.max(1, s.power[p] - s.powerFrom[p]);
}

/** The world's own clock at a frame, `share` of the way from the last step to this one (for the picture between two steps). */
export const flowAt = (s: GameState, share: number) => s.flowMs - (1 - share) * STEP_MS * s.pace;

/** The speed the level asks for now, before slow-motion. */
function skySpeed(s: GameState): number {
  const { start, max, accel } = s.cfg.speed;
  return Math.min(max, start + accel * (s.timeMs / 1000));
}

/** How much the sky has tightened (endless): 1 at the start, less with the distance. */
const tight = (s: GameState) => Math.max(0, 1 - s.cfg.tighten * (s.dist / 100));
const gapNow = (s: GameState) => Math.max(s.cfg.gapMin, s.cfg.course.gap * tight(s));

/** Where a gate's opening is at `timeMs` of the world's own clock (`flowMs`). */
export function openingAt(g: Gate, timeMs: number): { lo: number; hi: number } {
  const half = g.open / 2;
  const mid = g.amp ? clamp(g.mid + g.amp * Math.sin(g.phase + (g.rate * timeMs) / 1000), half + 0.3, SKY - half - 0.3) : g.mid;
  return { lo: mid - half, hi: mid + half };
}

/**
 * How far up or down he can get between two gates, at the fastest the sky gets: climbing is the slower of the two
 * (a puff's worth again and again), so the room is reckoned for the climb, less a margin for a child's hands.
 */
export function reachBetween(cfg: GameConfig, gap: number): number {
  const time = (gap - GATE_LEN - NORI_R * 2) / cfg.speed.max - 0.3;
  return Math.max(0, time) * (PUFF * 0.5) * 0.62;
}

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(s, s.powersDue.length), 1)[0]!;
}

/** The swallows' stretch: no gate and no storm in it, only their winding row of raindrops, the last one golden. */
function layFlock(s: GameState) {
  const x0 = s.prevGateX + 2;
  const f = { x0, x1: x0 + FLOCK.long, y: s.prevMid };
  s.flock = f;
  for (let x = x0 + 2; x <= f.x1; x += FLOCK.drops) s.items.push({ id: s.nextId++, kind: x + FLOCK.drops > f.x1 ? 'golden' : 'drop', x, y: flockLine(f, x), bornMs: s.timeMs });
  s.prevGateX = f.x1;
  s.prevMid = flockLine(f, f.x1);
  s.nextGateX = f.x1 + gapNow(s);
  s.nextFlockAt = x0 + FLOCK.every;
}

/** The next gate, its opening no further above or below the last one's than he can get in the room between the two. */
function spawnGate(s: GameState) {
  const { cfg } = s;
  const { course } = cfg;
  const x = s.nextGateX;
  const gap = gapNow(s);
  const [from, to] = course.open;
  const open = Math.max(cfg.openMin, (from + rand(s) * (to - from)) * (0.6 + 0.4 * tight(s)));
  const half = open / 2;
  const slides = rand(s) < course.sliders;
  // a sliding opening keeps clear of the top and of the grass through its whole swing
  const amp = slides ? Math.max(0, Math.min(0.5, open * 0.2, (SKY - open) / 2 - 0.4)) : 0;
  const reach = Math.max(0, Math.min(course.swing * SKY, reachBetween(cfg, x - s.prevGateX)) - amp * 1.2);
  const room = half + 0.4 + amp;
  // The opening never lies level with the last one: it stands at least so far above or below that a cloud flying
  // level meets the tree or the bough (as far as the sky and the room between the gates allow).
  const least = Math.min(reach, half - NORI_R + 0.3);
  const far = least + rand(s) * Math.max(0, reach - least);
  const side = rand(s) < 0.5 ? -1 : 1;
  const one = clamp(s.prevMid + side * far, room, SKY - room);
  const other = clamp(s.prevMid - side * far, room, SKY - room);
  const mid = Math.abs(one - s.prevMid) >= Math.abs(other - s.prevMid) - 0.01 ? one : other;
  const gate: Gate = { id: s.nextId++, x, mid, open, amp, rate: 0.7 + rand(s) * 0.3, phase: rand(s) * Math.PI * 2, lo: mid - half, hi: mid + half, passed: false };
  if (s.calm) { gate.open = parted(s, gate); gate.lo = mid - gate.open / 2; gate.hi = mid + gate.open / 2; }
  s.gates.push(gate);

  const along = x - s.prevGateX;
  // a storm cloud between the two gates, on the side the straight way does not take
  if (along > 6 && rand(s) < course.storms) {
    const at = s.prevGateX + along * (0.42 + rand(s) * 0.16);
    const way = s.prevMid + (mid - s.prevMid) * ((at - s.prevGateX) / along);
    const r = STORM_R.min + rand(s) * (STORM_R.max - STORM_R.min);
    // well clear of the way: a puff's arc swings a cell above the straight line
    const clear = NORI_R + r + 1.6;
    const sideOf = way > SKY / 2 ? -1 : 1;
    const y = clamp(way + sideOf * (clear + rand(s) * 0.5), r + 0.2, SKY - r - 0.6);
    if (Math.abs(y - way) >= clear) s.storms.push({ id: s.nextId++, x: at, y, r, passed: false });
  }

  // raindrops along the way through: two between the gates, one in the opening itself
  const place = (at: number, y: number, chance: number) => {
    if (s.dist >= s.nextPowerAt && cfg.powerUps.length) {
      const power = nextPower(s);
      s.items.push({ id: s.nextId++, kind: 'power', power, x: at, y, bornMs: s.timeMs });
      s.nextPowerAt = s.dist + cfg.powerEvery * (0.8 + rand(s) * 0.4);
      return;
    }
    if (rand(s) >= chance) return;
    s.items.push({ id: s.nextId++, kind: rand(s) < cfg.goldenChance ? 'golden' : 'drop', x: at, y, bornMs: s.timeMs });
  };
  if (along > 5) {
    place(s.prevGateX + along * 0.36, s.prevMid + (mid - s.prevMid) * 0.36, cfg.drops);
    place(s.prevGateX + along * 0.68, s.prevMid + (mid - s.prevMid) * 0.68, cfg.drops);
  }
  if (!gate.amp) place(x, mid, cfg.drops * 0.75);

  s.prevGateX = x;
  s.prevMid = mid;
  s.nextGateX = x + gap;
}

/** One step of the simulation. Returns what happened, for the picture and the sound. */
export function tick(s: GameState): CloudEvent[] {
  const ev: CloudEvent[] = [];
  if (s.status !== 'playing') return ev;
  const { cfg } = s;
  s.tick++;
  s.timeMs += STEP_MS;

  for (const p of ALL_POWERS) {
    if (s.power[p] && s.power[p] <= s.timeMs) { s.power[p] = 0; ev.push({ type: 'powerEnd', power: p }); }
  }
  const was = s.pace;
  s.pace += ((powerOn(s, 'slow') ? SLOW_FACTOR : 1) * CALM_PACE[s.calm]! - was) * Math.min(1, DT * 4);
  // (the time a calm sky takes longer is lent: neither the clock nor the star of time counts it)
  s.lentMs += STEP_MS * (1 - CALM_PACE[s.calm]!);
  const slow = s.pace;
  s.speed *= slow / was;
  s.flowMs += STEP_MS * slow;
  // (the next drop is as many cells away as ever and longer on its way: the combo waits for it)
  if (s.combo) s.comboUntilMs += STEP_MS * (1 - slow);
  if (s.combo && s.timeMs > s.comboUntilMs) { s.combo = 0; ev.push({ type: 'comboEnd' }); }

  // along the sky: the speed eases towards what the level asks for
  const want = skySpeed(s) * slow;
  s.speed += (want - s.speed) * Math.min(1, DT * 4);
  s.dist += s.speed * DT;

  // up and down: he sinks; a puff lifts him (slow-motion slows the sinking as well, so the timing stays the same to the eye)
  s.light += clamp((powerOn(s, 'rain') ? 1 : 0) - s.light, -2.5 * DT, 2.5 * DT);
  if (s.puff) {
    s.puff = false;
    s.vy = -puffNow(s);
    s.puffedMs = s.timeMs;
    s.puffs++;
    ev.push({ type: 'puff', x: s.dist, y: s.y });
  }
  s.vy = Math.min(SINK_MAX, s.vy + sinkNow(s) * slow * DT);
  s.y += s.vy * slow * DT;
  if (s.y < NORI_R) { s.y = NORI_R; if (s.vy < 0) s.vy = 0; }
  if (s.y > SKY - NORI_R) {
    // the grass: a soft bounce, counted
    s.y = SKY - NORI_R;
    s.vy = -GRASS_BOUNCE;
    s.bumps++;
    ev.push({ type: 'grass', x: s.dist, y: SKY });
  }

  for (const g of s.gates) {
    // the trees his rain comes to draw back a little
    if (!g.passed && !g.drank && g.x - s.dist < 10 && powerOn(s, 'rain')) { g.drank = true; g.wide = parted(s, g, RAIN_WIDER + CALM_WIDER * s.calm); }
    if (g.wide && g.open < g.wide) { g.open = Math.min(g.wide, g.open + PARTING * DT); g.lo = g.mid - g.open / 2; g.hi = g.mid + g.open / 2; }
    if (!g.amp) continue;
    const o = openingAt(g, s.flowMs);
    g.lo = o.lo; g.hi = o.hi;
  }
  if (powerOn(s, 'magnet')) {
    for (const it of s.items) {
      if (it.kind === 'power') continue;
      const mx = s.dist - it.x;
      const my = s.y - it.y;
      const d = Math.hypot(mx, my);
      if (d < MAGNET_RADIUS && d > 0.01) { const pull = Math.min(d, 12 * DT); it.x += (mx / d) * pull; it.y += (my / d) * pull; }
    }
  }

  if (!s.spawnDone) {
    while (s.nextGateX - s.dist < SPAWN_AHEAD) {
      if (cfg.goal?.kind === 'distance' && s.nextGateX > cfg.goal.cells - 4) { s.spawnDone = true; break; }
      if (s.nextGateX >= s.nextFlockAt) layFlock(s); else spawnGate(s);
    }
  }
  if (s.flock && !s.flock.on && s.dist >= s.flock.x0) {
    s.flock.on = true;
    ev.push({ type: 'flock', x: s.dist, y: s.y });
  }

  // gather
  const double = powerOn(s, 'double') ? 2 : 1;
  // his rain falls, and flowers come up where it does
  if (powerOn(s, 'rain') && s.dist >= s.nextFlowerX) {
    const high = SKY - s.y;
    const size = high < FLOWER.under[2] ? 2 : high < FLOWER.under[1] ? 1 : 0;
    const points = FLOWER.points[size] * double;
    s.score += points;
    s.flowers.push({ id: s.nextId++, x: s.dist + FLOWER.ahead, size, bornMs: s.timeMs });
    s.nextFlowerX = s.dist + FLOWER.every;
    ev.push({ type: 'flower', x: s.dist, size, points });
  }
  while (s.flowers.length && s.flowers[0]!.x < s.dist - 8) s.flowers.shift();
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    if (it.x < s.dist - 6) { s.items.splice(i, 1); continue; }
    if (Math.abs(it.x - s.dist) > 0.8 || Math.abs(it.y - s.y) > 0.8) continue;
    s.items.splice(i, 1);
    if (it.kind === 'power') {
      const p = it.power!;
      s.power[p] = s.timeMs + POWER_MS[p];
      s.powerFrom[p] = s.timeMs;
      s.powerUpsUsed++;
      ev.push({ type: 'power', power: p, x: it.x, y: it.y });
      continue;
    }
    const multiplier = s.combo && s.timeMs <= s.comboUntilMs ? Math.min(MAX_MULTIPLIER, s.combo + 1) : 1;
    s.combo = multiplier;
    s.maxCombo = Math.max(s.maxCombo, multiplier);
    s.comboUntilMs = s.timeMs + COMBO_MS;
    const golden = it.kind === 'golden';
    const points = (golden ? POINTS.golden : POINTS.drop) * multiplier * double;
    s.score += points;
    s.drops++;
    ev.push({ type: 'drop', golden, x: it.x, y: it.y, points, multiplier });
  }

  // pass, or meet: a gate's tree or bough, a storm cloud
  const safe = s.timeMs < s.safeUntilMs;
  // let through: the mercy lasts until he is out of it again
  const wait = () => { s.safeUntilMs = Math.max(s.safeUntilMs, s.timeMs + 2 * STEP_MS); };
  const meet = (x: number, y: number): boolean => {
    // the last thing asked for came in this very step: that is what counts
    if (goalMet(s)) return false;
    // (the first bump of an endless run does not count when it comes this early; the pace and the road are as they were)
    const first = s.fresh && s.timeMs < (cfg.freshMs ?? 0);
    if (powerOn(s, 'shield') || s.spare > 0 || first) {
      // the shield takes the bump first, then the early one is let go; one more chance (D-174) is kept for a later one
      const spare = !powerOn(s, 'shield');
      if (!spare) s.power.shield = 0; else if (first) s.fresh = false; else s.spare--;
      s.hurt++;
      s.safeUntilMs = s.timeMs + SAFE_MS;
      const calmer = calmDown(s) ? { calmer: true } : {};
      if (spare) ev.push({ type: 'shieldBreak', x, y, spare, ...(first ? { first } : {}), ...calmer });
      else ev.push({ type: 'shieldBreak', x, y, ...calmer }, { type: 'powerEnd', power: 'shield' });
      return false;
    }
    s.status = 'lost';
    s.cause = 'obstacle';
    ev.push({ type: 'crash', cause: 'obstacle', x, y }, { type: 'lose', cause: 'obstacle' });
    return true;
  };
  for (let i = s.gates.length - 1; i >= 0; i--) {
    const g = s.gates[i]!;
    if (g.x < s.dist - 7) { s.gates.splice(i, 1); continue; }
    if (g.passed) continue;
    if (g.x + GATE_LEN / 2 < s.dist - NORI_R) {
      g.passed = true;
      s.passed++;
      const points = POINTS.gate * double;
      s.score += points;
      ev.push({ type: 'gate', x: g.x, y: (g.lo + g.hi) / 2, points });
      continue;
    }
    if (Math.abs(g.x - s.dist) >= GATE_LEN / 2 + NORI_R - FORGIVE) continue;
    if (s.y - NORI_R >= g.lo - FORGIVE && s.y + NORI_R <= g.hi + FORGIVE) continue;
    if (safe) { wait(); continue; }
    g.passed = true;
    if (meet(s.dist + NORI_R, s.y)) return ev;
    s.passed++;
    break;
  }
  for (let i = s.storms.length - 1; i >= 0; i--) {
    const r = s.storms[i]!;
    if (r.x < s.dist - 7) { s.storms.splice(i, 1); continue; }
    if (r.passed) continue;
    if (r.x + r.r < s.dist - NORI_R) { r.passed = true; continue; }
    if (Math.hypot(r.x - s.dist, r.y - s.y) >= NORI_R + r.r - FORGIVE) continue;
    if (s.timeMs < s.safeUntilMs) { wait(); continue; }
    r.passed = true;
    if (meet((r.x + s.dist) / 2, (r.y + s.y) / 2)) return ev;
    break;
  }

  if (goalMet(s)) { s.status = 'won'; ev.push({ type: 'win' }); return ev; }
  if (cfg.timeLimitMs && s.timeMs - s.lentMs >= cfg.timeLimitMs) {
    s.status = 'lost';
    s.cause = 'time';
    ev.push({ type: 'lose', cause: 'time' });
  }
  return ev;
}

export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  switch (g.kind) {
    case 'distance': return s.dist >= g.cells;
    case 'drops': return s.drops >= g.count;
    case 'gates': return s.passed >= g.count;
    case 'score': return s.score >= g.score;
  }
}
