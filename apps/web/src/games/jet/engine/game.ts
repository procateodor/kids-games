import { rand, randInt } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { ALL_POWERS } from './types';
import type { GameConfig, GameState, Gate, JetEvent, PowerKind } from './types';

/** The simulation's fixed step: 60 a second, whatever the display's rate (the picture is drawn in between). */
export const STEP_MS = 1000 / 60;
const DT = STEP_MS / 1000;

/** The car, in cells: its length along the road and its width across. */
export const PLAYER = { len: 1.35, wid: 0.74 } as const;
/** How thick a gate's barrier is along the road, and how big a rock may be. */
export const GATE_LEN = 0.5;
export const ROCK_R = { min: 0.34, max: 0.46 } as const;
/**
 * A thruster alone turns the car (radians a second, each second), what calms a turn, the pull back to straight with
 * both thrusters or none, and the furthest its nose may point from the road's line (past that it would be driving
 * across the road, not along it).
 */
export const TURN = 4.4;
export const TURN_CALM = 2.8;
export const STRAIGHTEN = 2.2;
export const NOSE_MAX = 1.05;
/** How much of its speed the car takes across the road for the way its nose points, and how fast it comes to that (it slides a little). */
export const ACROSS = 1.25;
export const SLIDE = 10;
/**
 * A thruster alone also shoves the car straight across (cells a second, to the side the nose is turning to), at once
 * (D-162). Without it the car answered a press through three delays in a row, the turn, then the nose, then the slide,
 * and had not moved a fiftieth of a cell a quarter of a second after the press. The shove ends with the press; what
 * the nose has turned by then stays and has to be steered back, so the two thrusters are still to be balanced.
 */
export const PUSH = 1.1;
/** The lean a careful driver crosses the road at (the autopilot's, and what the room between two gates is reckoned for). */
export const LEAN = 0.5;
/** Both thrusters together push the car on: this much faster than the road asks. */
export const BOOST = 1.3;
/** For two on one road: the share of its lead or its lag that a car gives back with every cell of road. */
export const TOGETHER = 0.2;
/** A kerb sends the car back at this share of the speed it met it with. */
export const KERB_BOUNCE = 0.45;
/** Gates are made this far ahead of the car (past the edge of any screen), the first one this far from the start. */
export const SPAWN_AHEAD = 24;
export const FIRST_GATE = 13;
export const POINTS = { berry: 10, golden: 50, gate: 5, splash: 25, star: 5 } as const;
export const COMBO_MS = 2500;
export const MAX_MULTIPLIER = 5;
export const POWER_MS: Record<PowerKind, number> = { shield: 12000, magnet: 8000, slow: 5000, double: 8000, jelly: 8000 };
/** When the jelly is over nothing hits the car for so long: it may be inside a barrier. */
export const JELLY_AFTER = 900;
/** The star road: how long it is, how far apart two of them are and where the first is laid, how far apart its stars, and how it winds. */
export const STAR_ROAD = { long: 30, every: 260, first: 110, stars: 1.5, wave: 1.15, turn: 4.6 } as const;
/** Where the star road runs at `x`: from the last opening to the road's middle, winding about it. */
export function starLine(r: { x0: number; x1: number; y: number }, x: number, width: number): number {
  const u = clamp((x - r.x0) / 7, 0, 1);
  return r.y + (width / 2 - r.y) * u + STAR_ROAD.wave * Math.sin((x - r.x0) / STAR_ROAD.turn) * u;
}
export const SLOW_FACTOR = 0.6;
export const MAGNET_RADIUS = 2.6;
/** After a shield breaks nothing can hit the car for this long. */
export const SAFE_MS = 1300;
/** How much smaller than the drawings things are when they meet: a near miss is a miss. */
const FORGIVE = 0.1;

const HALF = PLAYER.wid / 2;
/** The car as things meet it: half its length and half its width, less what is forgiven. */
const NOSE = PLAYER.len / 2 - FORGIVE;
const FLANK = HALF - FORGIVE;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function createGame(cfg: GameConfig): GameState {
  const mid = cfg.width / 2;
  return {
    cfg, status: 'playing', cause: null,
    rng: cfg.seed | 0, tick: 0, timeMs: 0, pace: 1, flowMs: 0,
    dist: 0, par: 0, speed: cfg.speed.start, y: mid, vy: 0, a: 0, w: 0, left: false, right: false,
    gates: [], rocks: [], items: [], nextId: 1, starRoad: null, nextStarsAt: cfg.mode === 'endless' ? STAR_ROAD.first : Infinity,
    nextGateX: FIRST_GATE, prevGateX: 0, prevMid: mid, middleOpen: false, asideTo: 1, spawnDone: false,
    nextPowerAt: cfg.powerEvery * 0.6,
    score: 0, berries: 0, passed: 0, hurt: 0, kerbs: 0, powerUpsUsed: 0, powersDue: [],
    combo: 0, maxCombo: 0, comboUntilMs: 0,
    power: { shield: 0, magnet: 0, slow: 0, double: 0, jelly: 0 },
    powerFrom: { shield: 0, magnet: 0, slow: 0, double: 0, jelly: 0 },
    safeUntilMs: 0, spare: 0, fresh: true, ease: 0, calm: 0, lentMs: 0,
  };
}

/** The boosts the Jet sells for an endless run (D-174): power-ups of its own from the start, and one more chance. */
export const BOOSTS: readonly BoostKind[] = ['shield', 'magnet', 'double', 'chance'];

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
 * The help of a level lost before (kit/help.ts, D-239), beside its chances: a road that lets go. A bump on such a try
 * makes the rest of it calmer, a step for each and as many at once as there were losses: the world runs slower and the
 * openings still ahead part. One more chance alone was no help to a small child: it met the same tight opening
 * with the same hands. Nothing changes before the first bump, and the third star asks for none, so a level lost on
 * purpose is not a hair easier for whoever wants that star.
 */
export function ease(s: GameState, help: number): void { s.ease = clamp(help, 0, CALM_PACE.length - 1); }
/** The world's pace at each step of calm, and how much wider the openings stand for a step. */
export const CALM_PACE: readonly number[] = [1, 0.88, 0.78, 0.7];
export const CALM_WIDER = 0.12;
/** How fast an opening parts, in cells a second: seen, and never a jump. */
const PARTING = 1.6;

/** How far from the road's middle an opening `half` wide must stand for a car that nobody steers to meet the barrier. */
const clearOf = (half: number) => half - HALF + FORGIVE + 0.06;

/**
 * The opening a gate comes to on a calm road: inside the kerbs, with the room its swing needs. One that shut the middle
 * of the road still shuts it, or a car nobody steers would win the levels it had lost (`spawnGate`): it grows to its
 * own side (`part`), and no wider than half the road.
 */
function parted(s: GameState, g: Gate): number {
  const { width } = s.cfg;
  g.built ??= g.open;
  const off = Math.abs(g.mid - width / 2);
  g.shut ??= off - g.amp >= clearOf(g.open / 2) - 0.001;
  const most = g.shut ? width / 2 - 0.15 - 2 * g.amp - clearOf(0) : 2 * (width / 2 - off - 0.15 - g.amp);
  return Math.max(g.open, Math.min(most, g.built * (1 + CALM_WIDER * s.calm)));
}
/** Sets a gate's opening to `open`. */
function part(s: GameState, g: Gate, open: number): void {
  const middle = s.cfg.width / 2;
  g.open = open;
  if (g.shut) g.mid = middle + Math.sign(g.mid - middle) * Math.max(Math.abs(g.mid - middle), clearOf(open / 2) + g.amp);
  g.lo = g.mid - open / 2;
  g.hi = g.mid + open / 2;
}

/** A bump of a helped run: the rest is a step calmer. False where there is no help, or no calmer to go. */
function calmDown(s: GameState): boolean {
  if (!s.ease || s.calm >= CALM_PACE.length - 1) return false;
  s.calm = Math.min(CALM_PACE.length - 1, Math.max(s.calm + 1, s.ease));
  for (const g of s.gates) if (!g.passed) g.wide = parted(s, g);
  return true;
}

/** Which thrusters fire from now on. True when that changed. */
export function setThrust(s: GameState, left: boolean, right: boolean): boolean {
  if (s.status !== 'playing' || (s.left === left && s.right === right)) return false;
  s.left = left;
  s.right = right;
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

/** The speed the level asks for now, before slow-motion and the thrusters' push. */
function roadSpeed(s: GameState): number {
  const { start, max, accel } = s.cfg.speed;
  return Math.min(max, start + accel * (s.timeMs / 1000));
}

/** How far the car is as the next gate is made. For two on one road (`shared`) by the gate's own place, a step of one of them being longer than the other's. */
const here = (s: GameState) => (s.cfg.shared ? Math.max(0, s.nextGateX - SPAWN_AHEAD) : s.dist);
/** How much the road has tightened (endless): 1 at the start, less with the distance. */
const tight = (s: GameState) => Math.max(0, 1 - s.cfg.tighten * (here(s) / 100));
/** Cells between gates now. */
const gapNow = (s: GameState) => Math.max(s.cfg.gapMin, s.cfg.course.gap * tight(s));

/** Where a gate's opening is at `timeMs` of the world's own clock (`flowMs`). */
export function openingAt(g: Gate, timeMs: number, width: number): { lo: number; hi: number } {
  const half = g.open / 2;
  const mid = g.amp ? clamp(g.mid + g.amp * Math.sin(g.phase + (g.rate * timeMs) / 1000), half + 0.1, width - half - 0.1) : g.mid;
  return { lo: mid - half, hi: mid + half };
}

/**
 * How far the car can get across between two gates and be straight again: it turns in, crosses at a careful lean and
 * turns back, at the fastest the road itself gets, less a margin for a child's hands. (Both thrusters together make
 * the car faster than that: a push on is for a straight stretch, and costs the room to cross.)
 */
export function reachAcross(cfg: GameConfig, gap: number): number {
  const time = (gap - GATE_LEN - PLAYER.len) / cfg.speed.max - 0.55;
  return Math.max(0, time) * cfg.speed.max * Math.sin(LEAN) * ACROSS * 0.5;
}

/** The next power-up: each kind the run has comes once before any comes again (left to chance, a road with a shield and a magnet showed four magnets). */
function nextPower(s: GameState): PowerKind {
  if (!s.powersDue.length) s.powersDue = [...s.cfg.powerUps];
  return s.powersDue.splice(randInt(s, s.powersDue.length), 1)[0]!;
}

/** The star road: no barrier and no rock on it, a winding line of stars painted along it, and a golden strawberry at its end. */
function layStars(s: GameState) {
  const { width } = s.cfg;
  const x0 = s.prevGateX + 2;
  const r = { x0, x1: x0 + STAR_ROAD.long, y: s.prevMid };
  s.starRoad = r;
  let x = x0 + 1;
  for (; x < r.x1 - 1; x += STAR_ROAD.stars) s.items.push({ id: s.nextId++, kind: 'star', x, y: starLine(r, x, width), bornMs: s.timeMs });
  s.items.push({ id: s.nextId++, kind: 'golden', x, y: starLine(r, x, width), bornMs: s.timeMs });
  s.prevGateX = r.x1;
  s.prevMid = starLine(r, r.x1, width);
  s.middleOpen = true;
  s.nextGateX = r.x1 + gapNow(s);
  s.nextStarsAt = x0 + STAR_ROAD.every;
}

/**
 * The next gate: a barrier with one opening. The opening stands no further from the last one than the car can get
 * across in the room between the two, so every road can be driven; strawberries mark the way from one to the next.
 */
function spawnGate(s: GameState) {
  const { cfg } = s;
  const { course, width } = cfg;
  const x = s.nextGateX;
  const gap = gapNow(s);
  const [from, to] = course.open;
  const asked = Math.max(cfg.openMin, (from + rand(s) * (to - from)) * (0.55 + 0.45 * tight(s)));
  const slides = rand(s) < course.sliders;
  // The middle of the road, where a car nobody steers stays, never leads through two gates running: after one that let
  // it through comes one that does not, now on one side, now on the other. (Every opening of a narrow road could take
  // in the middle, and with its two chances such a car won „Căpșuni” by itself.) On a narrow road that opening is a
  // little less wide, or it could not stand clear of the middle.
  const aside = s.middleOpen && !slides;
  const open = aside ? Math.min(asked, width / 2 - 0.15 + HALF - FORGIVE - 0.06) : asked;
  const half = open / 2;
  // a sliding opening keeps clear of the kerbs through its whole swing, and swings no wider than a third of its own width
  const amp = slides ? Math.max(0, Math.min(0.7, open * 0.33, (width - open) / 2 - 0.15)) : 0;
  // (what a sliding opening may be further away by comes off the reach)
  const reach = Math.max(0, Math.min(course.swing * width, reachAcross(cfg, x - s.prevGateX)) - amp * 1.2);
  const room = half + 0.15 + amp;
  // The opening never lies straight ahead of the last one: it stands at least so far to a side that a car that does
  // nothing meets the barrier (as far as the road and the room between the gates allow), on the side with more road.
  const least = Math.min(reach, half - HALF + 0.35);
  const far = least + rand(s) * Math.max(0, reach - least);
  const side = rand(s) < 0.5 ? -1 : 1;
  const one = clamp(s.prevMid + side * far, room, width - room);
  const other = clamp(s.prevMid - side * far, room, width - room);
  let mid = Math.abs(one - s.prevMid) >= Math.abs(other - s.prevMid) - 0.01 ? one : other;
  if (aside && Math.abs(mid - width / 2) < clearOf(half)) mid = clamp(width / 2 + s.asideTo * clearOf(half), s.prevMid - reach, s.prevMid + reach);
  s.middleOpen = Math.abs(mid - width / 2) - amp < clearOf(half) - 0.001;
  if (!s.middleOpen) s.asideTo = mid > width / 2 ? -1 : 1;
  const gate: Gate = { id: s.nextId++, x, mid, open, amp, rate: 0.9 + rand(s) * 0.4, phase: rand(s) * Math.PI * 2, lo: mid - half, hi: mid + half, passed: false };
  if (s.calm) part(s, gate, parted(s, gate));
  s.gates.push(gate);

  const along = x - s.prevGateX;
  // a rock between the two gates, on the side the straight way does not take
  if (along > 6 && rand(s) < course.rocks) {
    const at = s.prevGateX + along * (0.42 + rand(s) * 0.16);
    const way = s.prevMid + (mid - s.prevMid) * ((at - s.prevGateX) / along);
    const r = ROCK_R.min + rand(s) * (ROCK_R.max - ROCK_R.min);
    // well clear of the way: a car that turns runs a little wide of the straight line
    const clear = HALF + r + 0.9;
    const side = way > width / 2 ? -1 : 1;
    const y = clamp(way + side * (clear + rand(s) * 0.5), r + 0.1, width - r - 0.1);
    if (Math.abs(y - way) >= clear) s.rocks.push({ id: s.nextId++, x: at, y, r, passed: false });
  }

  // strawberries along the way through: two between the gates, one in the opening itself
  const place = (at: number, y: number, chance: number) => {
    if (here(s) >= s.nextPowerAt && cfg.powerUps.length) {
      const power = nextPower(s);
      s.items.push({ id: s.nextId++, kind: 'power', power, x: at, y, bornMs: s.timeMs });
      s.nextPowerAt = here(s) + cfg.powerEvery * (0.8 + rand(s) * 0.4);
      return;
    }
    if (rand(s) >= chance) return;
    s.items.push({ id: s.nextId++, kind: rand(s) < cfg.goldenChance ? 'golden' : 'berry', x: at, y, bornMs: s.timeMs });
  };
  if (along > 5) {
    place(s.prevGateX + along * 0.36, s.prevMid + (mid - s.prevMid) * 0.36, cfg.berries);
    place(s.prevGateX + along * 0.68, s.prevMid + (mid - s.prevMid) * 0.68, cfg.berries);
  }
  // (a sliding opening has none in it: it would be inside the barrier half the time)
  if (!gate.amp) place(x, mid, cfg.berries * 0.75);

  s.prevGateX = x;
  s.prevMid = mid;
  s.nextGateX = x + gap;
}

/**
 * Whether the car, turned as it is drawn, touches a barrier whose opening lies between `lo` and `hi` about `x`: the
 * part of the car that is over the barrier's own stretch of road must be inside the opening.
 */
function inBarrier(s: GameState, x: number, lo: number, hi: number): boolean {
  const cos = Math.cos(s.a);
  const sin = Math.sin(s.a);
  const x0 = x - GATE_LEN / 2 - s.dist;
  const x1 = x + GATE_LEN / 2 - s.dist;
  for (let i = 0; i < 4; i++) {
    // one side of the car, from a corner to the next, cut to the barrier's stretch
    const a = i < 2 ? NOSE : -NOSE;
    const b = i === 1 || i === 2 ? FLANK : -FLANK;
    const c = i === 0 || i === 3 ? NOSE : -NOSE;
    const d = i < 2 ? FLANK : -FLANK;
    const px = cos * a - sin * b;
    const py = sin * a + cos * b;
    const qx = cos * c - sin * d;
    const qy = sin * c + cos * d;
    const from = Math.max(x0, Math.min(px, qx));
    const to = Math.min(x1, Math.max(px, qx));
    if (from >= to) continue;
    const slope = (qy - py) / (qx - px);
    const y0 = s.y + py + slope * (from - px);
    const y1 = s.y + py + slope * (to - px);
    if (Math.min(y0, y1) < lo || Math.max(y0, y1) > hi) return true;
  }
  return false;
}

/** Whether the car, turned as it is drawn, touches a round thing of radius `r` at (x, y). */
function onRock(s: GameState, x: number, y: number, r: number): boolean {
  const cos = Math.cos(s.a);
  const sin = Math.sin(s.a);
  const dx = x - s.dist;
  const dy = y - s.y;
  return Math.hypot(Math.max(0, Math.abs(cos * dx + sin * dy) - NOSE), Math.max(0, Math.abs(cos * dy - sin * dx) - FLANK)) < r;
}

/** A catch in the combo: the multiplier it earned. */
function chain(s: GameState): number {
  const multiplier = s.combo && s.timeMs <= s.comboUntilMs ? Math.min(MAX_MULTIPLIER, s.combo + 1) : 1;
  s.combo = multiplier;
  s.maxCombo = Math.max(s.maxCombo, multiplier);
  s.comboUntilMs = s.timeMs + COMBO_MS;
  return multiplier;
}

/** One step of the simulation. Returns what happened, for the picture and the sound. */
export function tick(s: GameState): JetEvent[] {
  const ev: JetEvent[] = [];
  if (s.status !== 'playing') return ev;
  const { cfg } = s;
  s.tick++;
  s.timeMs += STEP_MS;

  // power-ups that ran out, and a combo that did
  for (const p of ALL_POWERS) {
    if (s.power[p] && s.power[p] <= s.timeMs) { s.power[p] = 0; if (p === 'jelly') s.safeUntilMs = Math.max(s.safeUntilMs, s.timeMs + JELLY_AFTER); ev.push({ type: 'powerEnd', power: p }); }
  }
  const was = s.pace;
  s.pace += ((powerOn(s, 'slow') ? SLOW_FACTOR : 1) * CALM_PACE[s.calm]! - was) * Math.min(1, DT * 4);
  // (the time a calm road takes longer is lent: neither the clock nor the star of time counts it)
  s.lentMs += STEP_MS * (1 - CALM_PACE[s.calm]!);
  const slow = s.pace;
  s.speed *= slow / was;
  s.vy *= slow / was;
  const flow = DT * slow;
  s.flowMs += STEP_MS * slow;
  // (the next strawberry is as many cells away as ever and longer on its way: the combo waits for it)
  if (s.combo) s.comboUntilMs += STEP_MS * (1 - slow);
  if (s.combo && s.timeMs > s.comboUntilMs) { s.combo = 0; ev.push({ type: 'comboEnd' }); }

  // the nose: a thruster alone turns it (the left one to the right) and keeps turning it; both, or none, let it come
  // back to the road's line
  const both = s.left && s.right;
  const turn = s.left !== s.right ? TURN * (s.left ? 1 : -1) : -STRAIGHTEN * (both ? 2 : 1) * s.a;
  s.w = (s.w + turn * flow) * (1 - TURN_CALM * flow);
  s.a += s.w * flow;
  if (Math.abs(s.a) > NOSE_MAX) { s.a = Math.sign(s.a) * NOSE_MAX; s.w = 0; }

  // along the road: the speed eases towards what the level asks for, and both thrusters push the car on; a car that
  // points across the road gets on less
  const want = roadSpeed(s) * slow * (both ? BOOST : 1);
  s.speed += (want - s.speed) * Math.min(1, DT * 4);
  s.dist += s.speed * Math.cos(s.a) * DT;
  // (two on one road stay together: whoever pushes on comes a length ahead of the road's own pace, whoever turns a lot falls
  // as little behind, and no more; without it the two were out of each other's sight within ten seconds)
  if (cfg.shared) {
    const pace = roadSpeed(s) * slow * DT;
    s.par += pace;
    s.dist += (s.par - s.dist) * TOGETHER * pace;
  }

  // across it: where the nose points, with a little slide, and a thruster's own shove
  const push = s.left !== s.right ? PUSH * slow * (s.left ? 1 : -1) : 0;
  s.vy += (s.speed * Math.sin(s.a) * ACROSS + push - s.vy) * Math.min(1, SLIDE * flow);
  s.y += s.vy * DT;
  const lowest = HALF + 0.06;
  const highest = cfg.width - HALF - 0.06;
  if (s.y < lowest || s.y > highest) {
    const hard = Math.abs(s.vy) > 1.2;
    s.y = clamp(s.y, lowest, highest);
    // the kerb sends the car back and turns its nose away from it
    s.vy = -s.vy * KERB_BOUNCE;
    s.a = -s.a * 0.5;
    s.w = 0;
    if (hard) { s.kerbs++; ev.push({ type: 'kerb', x: s.dist, y: s.y < cfg.width / 2 ? 0 : cfg.width }); }
  }

  // the gates' openings, where they slide
  for (const g of s.gates) {
    if (g.wide && g.open < g.wide) part(s, g, Math.min(g.wide, g.open + PARTING * DT));
    if (!g.amp) continue;
    const o = openingAt(g, s.flowMs, cfg.width);
    g.lo = o.lo; g.hi = o.hi;
  }
  if (powerOn(s, 'magnet')) {
    for (const it of s.items) {
      if (it.kind === 'power' || it.kind === 'star') continue;
      const mx = s.dist - it.x;
      const my = s.y - it.y;
      const d = Math.hypot(mx, my);
      if (d < MAGNET_RADIUS && d > 0.01) { const pull = Math.min(d, 12 * DT); it.x += (mx / d) * pull; it.y += (my / d) * pull; }
    }
  }

  // new gates, until the finish is near
  if (!s.spawnDone) {
    while (s.nextGateX - s.dist < SPAWN_AHEAD) {
      if (cfg.goal?.kind === 'distance' && s.nextGateX > cfg.goal.cells - 4) { s.spawnDone = true; break; }
      if (s.nextGateX >= s.nextStarsAt) layStars(s); else spawnGate(s);
    }
  }
  if (s.starRoad && !s.starRoad.on && s.dist >= s.starRoad.x0) { s.starRoad.on = true; ev.push({ type: 'starRoad' }); }

  // gather
  const double = powerOn(s, 'double') ? 2 : 1;
  for (let i = s.items.length - 1; i >= 0; i--) {
    const it = s.items[i]!;
    if (it.x < s.dist - 6) { s.items.splice(i, 1); continue; }
    if (Math.abs(it.x - s.dist) > 0.9 || Math.abs(it.y - s.y) > 0.62) continue;
    s.items.splice(i, 1);
    if (it.kind === 'power') {
      const p = it.power!;
      s.power[p] = s.timeMs + POWER_MS[p];
      s.powerFrom[p] = s.timeMs;
      s.powerUpsUsed++;
      ev.push({ type: 'power', power: p, x: it.x, y: it.y });
      continue;
    }
    const multiplier = chain(s);
    if (it.kind === 'star') {
      const points = POINTS.star * multiplier * double;
      s.score += points;
      ev.push({ type: 'star', x: it.x, y: it.y, points, multiplier });
      continue;
    }
    const golden = it.kind === 'golden';
    const points = (golden ? POINTS.golden : POINTS.berry) * multiplier * double;
    s.score += points;
    s.berries++;
    ev.push({ type: 'berry', golden, x: it.x, y: it.y, points, multiplier });
  }

  // pass, or meet: a gate's barrier on either side of its opening, a rock
  const safe = s.timeMs < s.safeUntilMs;
  // let through: the mercy lasts until the car is out of it again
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
  // through something that is jelly now: points, and nothing is hurt
  const splash = (x: number, y: number) => {
    const multiplier = chain(s);
    const points = POINTS.splash * multiplier * double;
    s.score += points;
    ev.push({ type: 'splash', x, y, points, multiplier });
  };
  const jelly = powerOn(s, 'jelly');
  for (let i = s.gates.length - 1; i >= 0; i--) {
    const g = s.gates[i]!;
    if (g.x < s.dist - 7) { s.gates.splice(i, 1); continue; }
    if (g.passed) continue;
    if (g.x + GATE_LEN / 2 < s.dist - PLAYER.len / 2) {
      g.passed = true;
      s.passed++;
      const points = POINTS.gate * double;
      s.score += points;
      ev.push({ type: 'gate', x: g.x, y: (g.lo + g.hi) / 2, points });
      continue;
    }
    if (!inBarrier(s, g.x, g.lo, g.hi)) continue;
    if (jelly) { g.passed = true; g.hole = s.y; s.passed++; splash(g.x, s.y); continue; }
    if (safe) { wait(); continue; }
    // through the barrier with a shield: the gate counts as passed, and nothing else can hit for a moment
    g.passed = true;
    if (meet(s.dist + PLAYER.len / 2, s.y)) return ev;
    s.passed++;
    break;
  }
  for (let i = s.rocks.length - 1; i >= 0; i--) {
    const r = s.rocks[i]!;
    if (r.x < s.dist - 7) { s.rocks.splice(i, 1); continue; }
    if (r.passed) continue;
    if (r.x + r.r < s.dist - PLAYER.len / 2) { r.passed = true; continue; }
    if (!onRock(s, r.x, r.y, r.r)) continue;
    if (jelly) { r.passed = true; r.burst = true; splash(r.x, r.y); continue; }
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
    case 'berries': return s.berries >= g.count;
    case 'gates': return s.passed >= g.count;
    case 'score': return s.score >= g.score;
  }
}
