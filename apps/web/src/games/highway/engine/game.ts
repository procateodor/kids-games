import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { ALL_POWERS, type GameConfig, type GameState, type HighwayEvent, type PowerKind, type Vehicle } from './types';

/** The simulation's fixed step: 60 a second, whatever the display's rate (the picture is drawn in between). */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;

/** The player's car, in cells. */
export const PLAYER = { len: 1.5, wid: 0.7 } as const;
export const LENGTH = { car: 1.5, truck: 2.6, mover: 1.5 } as const;
/** Lanes a second when the player changes lane (a ninth of a second for one), and when a mover does. */
export const LANE_SPEED = 9;
export const MOVER_SPEED = 1.7;
/** A mover's indicator comes on this far ahead of the player, and it starts across this far ahead. */
export const BLINK_AT = 10.5;
export const MOVE_AT = 7;
/** Waves are made this far ahead of the player (past the edge of any screen), the first one this far from the start. */
export const SPAWN_AHEAD = 26;
export const FIRST_WAVE = 15;
/** How far a vehicle may stand off its wave's line. */
export const JITTER = 0.45;
export const POINTS = { carrot: 10, golden: 50, pass: 5, gave: 10 } as const;
export const COMBO_MS = 2500;
export const MAX_MULTIPLIER = 5;
export const POWER_MS: Record<PowerKind, number> = { shield: 12000, magnet: 8000, slow: 5000, double: 8000, siren: 7000 };
export const SLOW_FACTOR = 0.6;
/**
 * The siren (D-253): whatever is in the player's lane this far ahead moves over (near enough to be seen doing so), as quickly as the player's own car
 * does, so the busy lane is the one to be in while it sounds.
 */
export const WAY_AT = 6.5;
/** The carrot truck: how far ahead it drives, how many carrots it brings (the last one golden), how often one falls, and how many in a lane. */
export const VISIT = { ahead: 5, carrots: 11, everyMs: 560, inLane: 3, speed: 11 } as const;
export const MAGNET_RADIUS = 2.6;
/** After a shield breaks nothing can hit the car for this long. */
export const SAFE_MS = 1300;
/** How much smaller than the drawings the cars are when they meet: a near miss is a miss. */
const FORGIVE_X = 0.14;
const HIT_Y = 0.66;

export function createGame(cfg: GameConfig): GameState {
  const lane = Math.floor((cfg.lanes - 1) / 2);
  return {
    cfg, status: 'playing', cause: null, crashId: -1,
    rng: cfg.seed | 0, tick: 0, timeMs: 0, pace: 1,
    dist: 0, speed: cfg.speed.start, lane, y: lane, vy: 0,
    vehicles: [], items: [], nextId: 1,
    nextWaveX: FIRST_WAVE, prevWaveX: 0, freeLane: lane, spawnDone: false,
    nextPowerAt: cfg.powerEvery * 0.6,
    score: 0, carrots: 0, passed: 0, hurt: 0, powerUpsUsed: 0, powersDue: [],
    combo: 0, maxCombo: 0, comboUntilMs: 0,
    power: { shield: 0, magnet: 0, slow: 0, double: 0, siren: 0 },
    powerFrom: { shield: 0, magnet: 0, slow: 0, double: 0, siren: 0 },
    safeUntilMs: 0, spare: 0,
    visit: null, nextVisitAt: (cfg.visitEvery ?? Infinity) * 0.6,
  };
}

/** The boosts the Highway sells for an endless run (D-174): three of its power-ups from the start, and one more chance. */
export const BOOSTS: readonly BoostKind[] = ['shield', 'slow', 'double', 'chance'];

/**
 * A run's boosts, put in before its first step (D-174): a power-up runs from the start for its usual time, as if it had
 * been picked up on the starting line (it is not counted as picked up); one more chance forgives the first crash, as a
 * shield would. Nothing else of the run changes: the same road for the same seed.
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

/** A lane up (-1) or down (1). True when the car has somewhere to go. A second press before it arrives adds a lane. */
export function steer(s: GameState, dir: -1 | 1): boolean {
  if (s.status !== 'playing') return false;
  const next = s.lane + dir;
  if (next < 0 || next >= s.cfg.lanes) return false;
  s.lane = next;
  return true;
}

export const powerOn = (s: GameState, p: PowerKind) => s.power[p] > s.timeMs;
/** The share of a power-up still left (1 just taken, 0 gone). */
export function powerLeft(s: GameState, p: PowerKind): number {
  if (!powerOn(s, p)) return 0;
  return (s.power[p] - s.timeMs) / Math.max(1, s.power[p] - s.powerFrom[p]);
}

/** The speed the level asks for now, before slow-motion. */
function roadSpeed(s: GameState): number {
  const { start, max, accel } = s.cfg.speed;
  return Math.min(max, start + accel * (s.timeMs / 1000));
}

/** Cells between waves now (endless brings them closer with the distance). */
function gapNow(s: GameState): number {
  const { gap } = s.cfg.traffic;
  return Math.max(s.cfg.gapMin, gap * (1 - s.cfg.tighten * (s.dist / 100)));
}

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(s, s.powersDue.length), 1)[0]!;
}

/**
 * The next wave: some lanes taken, one always open. The open lane moves from the last wave's by no more lanes than
 * the car can cross in the room between the two, at the fastest the road gets, so every road can be driven.
 */
function spawnWave(s: GameState) {
  const { cfg } = s;
  const x = s.nextWaveX;
  const gap = gapNow(s);
  const closing = cfg.speed.max * (1 - cfg.ratio);
  const room = gap - LENGTH.truck - PLAYER.len - JITTER * 2 - 0.5;
  const reach = Math.max(0, Math.min(2, Math.floor(room / (closing / LANE_SPEED))));
  const prevFree = s.freeLane;
  const free = Math.max(0, Math.min(cfg.lanes - 1, prevFree + randInt(s, reach * 2 + 1) - reach));

  // which lanes the wave takes: a shuffle of the others
  const others: number[] = [];
  for (let l = 0; l < cfg.lanes; l++) if (l !== free) others.push(l);
  for (let i = others.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    [others[i], others[j]] = [others[j]!, others[i]!];
  }
  const [lo, hi] = cfg.traffic.block;
  const count = Math.min(others.length, lo + randInt(s, hi - lo + 1));
  const taken = new Set<number>();
  for (let i = 0; i < count; i++) {
    const lane = others[i]!;
    if (taken.has(lane)) continue;
    taken.add(lane);
    let kind: Vehicle['kind'] = rand(s) < cfg.traffic.trucks ? 'truck' : 'car';
    let to = -1;
    if (kind === 'car' && rand(s) < cfg.traffic.movers) {
      // a mover takes its own lane and the one it is going to: neither is the open one
      const side = rand(s) < 0.5 ? -1 : 1;
      const target = [lane + side, lane - side].find((t) => t >= 0 && t < cfg.lanes && t !== free && !taken.has(t) && !others.slice(0, count).includes(t));
      if (target !== undefined) { kind = 'mover'; to = target; taken.add(target); }
    }
    s.vehicles.push({ id: s.nextId++, kind, x: x + (rand(s) * 2 - 1) * JITTER, y: lane, len: LENGTH[kind], paint: randInt(s, 5), to, vy: 0, passed: false });
  }

  // carrots along the open way, from the last wave's lane to this one's, and one in the gap itself
  const place = (at: number, lane: number, chance: number) => {
    if (s.dist >= s.nextPowerAt && cfg.powerUps.length) {
      const power = nextPower(s);
      s.items.push({ id: s.nextId++, kind: 'power', power, x: at, y: lane, bornMs: s.timeMs });
      s.nextPowerAt = s.dist + cfg.powerEvery * (0.8 + rand(s) * 0.4);
      return;
    }
    if (rand(s) >= chance) return;
    s.items.push({ id: s.nextId++, kind: rand(s) < cfg.goldenChance ? 'golden' : 'carrot', x: at, y: lane, bornMs: s.timeMs });
  };
  const from = s.prevWaveX;
  if (x - from > 5) {
    place(from + (x - from) * 0.34, prevFree, cfg.carrots);
    place(from + (x - from) * 0.6, free, cfg.carrots);
  }
  place(x, free, cfg.carrots * 0.75);

  s.prevWaveX = x;
  s.freeLane = free;
  s.nextWaveX = x + gap;
}

/** The lane a vehicle is in, or is on its way to (-1 and `lanes`: the grass on either side). */
const laneOf = (v: Vehicle): number => Math.round(v.aside ?? (v.to >= 0 ? v.to : v.y));
/** How far into the grass a car pulls over: clear of the lane beside it, and most of it still on a narrow screen. */
const VERGE = 0.86;

/**
 * The siren sounds: whoever is ahead in the player's lane moves over, and those beside move up for them, as far as the
 * first free lane or, with none, the grass. A car right beside the player never crosses in front of it.
 */
function makeWay(s: GameState, ev: HighwayEvent[]) {
  const { lanes } = s.cfg;
  for (const v of s.vehicles) {
    const ahead = v.x - s.dist;
    if (v.passed || ahead > WAY_AT || laneOf(v) !== s.lane) continue;
    const beside = Math.abs(ahead) < (v.len + PLAYER.len) / 2 + 0.8;
    const row = s.vehicles.filter((u) => u !== v && Math.abs(u.x - v.x) < (u.len + v.len) / 2 + 0.6);
    let best: Vehicle[] = [];
    let dir = 0;
    let least = Infinity;
    for (const d of v.id % 2 ? [1, -1] : [-1, 1]) {
      const line = [v];
      let l = s.lane + d;
      for (; l >= 0 && l < lanes; l += d) {
        const next = row.find((u) => laneOf(u) === l);
        if (!next) break;
        line.push(next);
      }
      const grass = l < 0 || l >= lanes;
      const cost = line.length + (grass ? (row.some((u) => laneOf(u) === l) ? 5 : 1.5) : 0) + (beside && (v.y - s.y) * d < 0 ? 10 : 0);
      if (cost < least) { least = cost; best = line; dir = d; }
    }
    if (v.aside === undefined) ev.push({ type: 'way', x: v.x, y: v.y });
    for (const u of best) {
      const l = laneOf(u) + dir;
      u.aside = l < 0 ? -VERGE : l >= lanes ? lanes - 1 + VERGE : l;
      u.to = -1;
    }
  }
}

/** How many cells a second the player closes on the traffic. */
const closingNow = (s: GameState): number => Math.max(1, s.speed * (1 - s.cfg.ratio));

/** The carrot truck's visit, a step of it. */
function visitStep(s: GameState, ev: HighwayEvent[]) {
  const every = s.cfg.visitEvery;
  if (!every) return;
  if (!s.visit) {
    if (s.dist < s.nextVisitAt) return;
    s.nextVisitAt = s.dist + every;
    s.visit = { phase: 'soon', ahead: SPAWN_AHEAD, y: s.freeLane, lane: s.freeLane, left: VISIT.carrots, nextMs: 0 };
  }
  const v = s.visit;
  const step = LANE_SPEED * 0.35 * s.pace * DT;
  v.y += Math.max(-step, Math.min(step, v.lane - v.y));
  if (v.phase === 'soon') {
    // (nobody is left between it and the player)
    if (s.vehicles.some((c) => !c.passed && c.x - s.dist > 1)) return;
    v.phase = 'here';
    v.y = v.lane = s.lane;
    v.nextMs = s.timeMs + 1500;
    ev.push({ type: 'visit' });
  }
  if (v.phase === 'off') {
    v.ahead += VISIT.speed * DT;
    if (v.ahead > SPAWN_AHEAD) s.visit = null;
    return;
  }
  v.ahead += (VISIT.ahead - v.ahead) * Math.min(1, DT * 3.2);
  if (s.timeMs < v.nextMs) return;
  v.left--;
  s.items.push({ id: s.nextId++, kind: v.left ? 'carrot' : 'golden', x: s.dist + v.ahead - 1.6, y: v.lane, bornMs: s.timeMs });
  v.nextMs = s.timeMs + VISIT.everyMs / s.pace;
  if (!v.left) { v.phase = 'off'; return; }
  if ((VISIT.carrots - v.left) % VISIT.inLane === 0) {
    const side = rand(s) < 0.5 ? -1 : 1;
    v.lane += v.lane + side >= 0 && v.lane + side < s.cfg.lanes ? side : -side;
    // (a little longer for the way across)
    v.nextMs += 260;
  }
}

/** While the truck is about no wave comes: the next is made only when it would arrive after the truck has left. */
function roadHeld(s: GameState): boolean {
  const v = s.visit;
  if (!v || v.phase === 'off') return false;
  if (v.phase === 'here' && (v.left * (VISIT.everyMs + 100)) / 1000 < (SPAWN_AHEAD - 12) / closingNow(s)) return false;
  // (what comes next stands just past the edge of the screen when the road is let go)
  s.nextWaveX = Math.max(s.nextWaveX, s.dist + SPAWN_AHEAD);
  s.prevWaveX = s.nextWaveX - gapNow(s);
  return true;
}

/** One step of the simulation. Returns what happened, for the picture and the sound. */
export function tick(s: GameState): HighwayEvent[] {
  const ev: HighwayEvent[] = [];
  if (s.status !== 'playing') return ev;
  const { cfg } = s;
  s.tick++;
  s.timeMs += STEP_MS;

  // power-ups that ran out, and a combo that did
  for (const p of ALL_POWERS) {
    if (s.power[p] && s.power[p] <= s.timeMs) { s.power[p] = 0; ev.push({ type: 'powerEnd', power: p }); }
  }
  const was = s.pace;
  s.pace += ((powerOn(s, 'slow') ? SLOW_FACTOR : 1) - was) * Math.min(1, DT * 4);
  const slow = s.pace;
  s.speed *= slow / was;
  // (the next carrot is as many cells away as ever and longer on its way: the combo waits for it)
  if (s.combo) s.comboUntilMs += STEP_MS * (1 - slow);
  if (s.combo && s.timeMs > s.comboUntilMs) { s.combo = 0; ev.push({ type: 'comboEnd' }); }

  // the road: the speed eases towards what the level asks for (slow-motion is a soft brake, not a jolt)
  const want = roadSpeed(s) * slow;
  s.speed += (want - s.speed) * Math.min(1, DT * 4);
  const drive = s.speed * DT;
  const drift = drive * cfg.ratio;
  s.dist += drive;
  s.nextWaveX += drift;
  s.prevWaveX += drift;

  // the car across the lanes
  const dy = s.lane - s.y;
  const stepY = LANE_SPEED * DT;
  if (Math.abs(dy) <= stepY) { s.y = s.lane; s.vy = 0; } else { s.vy = dy > 0 ? 1 : -1; s.y += s.vy * stepY; }

  // the traffic
  if (powerOn(s, 'siren')) makeWay(s, ev);
  for (const v of s.vehicles) {
    v.x += drift;
    if (v.aside !== undefined) {
      const d = v.aside - v.y;
      v.vy = Math.abs(d) <= stepY ? 0 : Math.sign(d);
      v.y = v.vy ? v.y + v.vy * stepY : v.aside;
      continue;
    }
    if (v.to < 0) continue;
    const ahead = v.x - s.dist;
    if (v.vy === 0 && v.y !== v.to && ahead < MOVE_AT) { v.vy = v.to > v.y ? 1 : -1; }
    if (v.vy !== 0) {
      v.y += v.vy * MOVER_SPEED * slow * DT;
      if ((v.vy > 0 && v.y >= v.to) || (v.vy < 0 && v.y <= v.to)) { v.y = v.to; v.vy = 0; v.to = -1; }
    }
  }
  const magnet = powerOn(s, 'magnet');
  for (const it of s.items) {
    it.x += drift;
    if (!magnet || it.kind === 'power') continue;
    const mx = s.dist - it.x;
    const my = s.y - it.y;
    const d = Math.hypot(mx, my);
    if (d < MAGNET_RADIUS && d > 0.01) { const pull = Math.min(d, 12 * DT); it.x += (mx / d) * pull; it.y += (my / d) * pull; }
  }

  // new waves, until the finish is near
  visitStep(s, ev);
  if (!s.spawnDone && !roadHeld(s)) {
    while (s.nextWaveX - s.dist < SPAWN_AHEAD) {
      if (cfg.goal?.kind === 'distance') {
        // where along the road the car would meet this wave: past the line there is nothing to meet
        const meet = s.dist + (s.nextWaveX - s.dist) / (1 - cfg.ratio);
        if (meet > cfg.goal.cells - 3) { s.spawnDone = true; break; }
      }
      spawnWave(s);
    }
  }

  // gather
  const double = powerOn(s, 'double') ? 2 : 1;
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    if (it.x < s.dist - 6) { s.items.splice(i, 1); continue; }
    if (Math.abs(it.x - s.dist) > 0.95 || Math.abs(it.y - s.y) > 0.6) continue;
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
    const points = (golden ? POINTS.golden : POINTS.carrot) * multiplier * double;
    s.score += points;
    s.carrots++;
    ev.push({ type: 'carrot', golden, x: it.x, y: it.y, points, multiplier });
  }

  // pass (all of them first: the last one asked for counts, whatever is met in the same step)
  for (let i = s.vehicles.length - 1; i >= 0; i--) {
    const v = s.vehicles[i]!;
    if (v.x < s.dist - 7) { s.vehicles.splice(i, 1); continue; }
    if (v.passed || v.x + v.len / 2 >= s.dist - PLAYER.len / 2) continue;
    v.passed = true;
    s.passed++;
    const points = (v.aside !== undefined ? POINTS.gave : POINTS.pass) * double;
    s.score += points;
    ev.push({ type: 'pass', x: v.x, y: v.y, points });
  }

  // or meet
  const safe = s.timeMs < s.safeUntilMs;
  for (let i = s.vehicles.length - 1; i >= 0; i--) {
    const v = s.vehicles[i]!;
    if (v.passed) continue;
    if (Math.abs(v.x - s.dist) >= (v.len + PLAYER.len) / 2 - FORGIVE_X || Math.abs(v.y - s.y) >= HIT_Y) continue;
    // let through: the mercy lasts until the car is out of it again
    if (safe) { s.safeUntilMs = Math.max(s.safeUntilMs, s.timeMs + 2 * STEP_MS); continue; }
    // the last thing asked for came in this very step: that is what counts
    if (goalMet(s)) break;
    if (powerOn(s, 'shield') || s.spare > 0) {
      // the shield takes the bump first; one more chance (D-174) is kept for a bump with no shield on
      const spare = !powerOn(s, 'shield');
      if (spare) s.spare--; else s.power.shield = 0;
      s.hurt++;
      s.safeUntilMs = s.timeMs + SAFE_MS;
      s.vehicles.splice(i, 1);
      if (spare) ev.push({ type: 'shieldBreak', x: v.x, y: v.y, spare });
      else ev.push({ type: 'shieldBreak', x: v.x, y: v.y }, { type: 'powerEnd', power: 'shield' });
      break;
    }
    s.status = 'lost';
    s.cause = 'traffic';
    s.crashId = v.id;
    ev.push({ type: 'crash', cause: 'traffic', x: (v.x + s.dist) / 2, y: (v.y + s.y) / 2 }, { type: 'lose', cause: 'traffic' });
    return ev;
  }

  if (goalMet(s)) { s.status = 'won'; ev.push({ type: 'win' }); return ev; }
  if (cfg.timeLimitMs && s.timeMs >= cfg.timeLimitMs) {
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
    case 'carrots': return s.carrots >= g.count;
    case 'pass': return s.passed >= g.count;
    case 'score': return s.score >= g.score;
  }
}
