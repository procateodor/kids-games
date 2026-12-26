import { randInt } from '../../kit/rng';
import { CAST, FOODS, STAGE, TOOLS, type Bubble, type Dirt, type Fluff, type Food, type Friend, type FriendPlan, type GameConfig, type GameEvent, type GameState, type Shows, type Spot, type Standing, type Tool, type Where, type Who } from './types';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;

/** A stage of a spot, a treat given, a friend looked after, a bubble popped, a bubble with a gem. */
export const POINTS = { stage: 10, feed: 20, friend: 50, bubble: 5, gem: 25 } as const;
/** The multiplier grows by one for every four things done right in a row, up to five. */
export const MAX_MULT = 5;
export const COMBO_STEP = 4;
/** How far past a spot's edge a tool still reaches it (a small finger need not be exact). */
export const REACH = 0.2;
/** Work on a spot: a little for every step the tool is held on it, more for every unit it is rubbed, a third for a tap. */
const HOLD = 1 / 72;
const RUB = 0.5;
const TAP = 0.34;
export const ARRIVE_STEPS = 42;
export const GLAD_STEPS = 96;
/** Wrong picks closer together than this count as one (a child who taps twice in surprise). */
const NOPE_STEPS = 36;
/** The sizes of spots, in the friend's units. */
export const SIZE = { big: 0.3, mid: 0.24, small: 0.19 } as const;
const BUBBLE_R = 0.22;
const MAX_BUBBLES = 4;

/**
 * Where a spot may lie on each friend: its middle and the largest it may be there, in the friend's units, chosen on
 * the body as kit/cast.ts draws it (the belly and the sides first: the big, easy places; ears and cheeks later).
 */
export const SLOTS: Record<Who, ReadonlyArray<readonly [x: number, y: number, r: number]>> = {
  tup: [[0, 0.5, 0.3], [-0.55, 0.12, 0.28], [0.55, 0.12, 0.28], [0, -0.68, 0.28], [-0.38, -1.42, 0.2], [0.38, -1.42, 0.2], [-0.42, 0.7, 0.22], [0.42, 0.7, 0.22], [-0.6, -0.5, 0.2], [0.6, -0.5, 0.2]],
  martinel: [[0, 0.74, 0.24], [-0.56, 0.3, 0.28], [0.56, 0.3, 0.28], [0, -0.72, 0.26], [-0.66, -0.92, 0.22], [0.66, -0.92, 0.22], [-0.7, -0.2, 0.2], [0.7, -0.2, 0.2], [-0.42, 0.74, 0.2], [0.42, 0.74, 0.2]],
  oac: [[0, 0.5, 0.3], [-0.62, 0.22, 0.26], [0.62, 0.22, 0.26], [0, -0.48, 0.2], [-0.4, 0.74, 0.2], [0.4, 0.74, 0.2], [-0.72, -0.26, 0.18], [0.72, -0.26, 0.18], [-0.46, -1.06, 0.16], [0.46, -1.06, 0.16]],
  mimi: [[0, 0.58, 0.24], [-0.62, 0, 0.26], [0.62, 0, 0.26], [-0.55, -0.62, 0.24], [0.56, -0.56, 0.2], [-0.4, 0.36, 0.2], [0.4, 0.36, 0.2], [0, -0.3, 0.16]],
  ilinca: [[-0.2, 0.56, 0.26], [-0.82, 0, 0.22], [-0.2, -0.66, 0.26], [0.62, 0.58, 0.26], [1.02, 0.66, 0.2], [0.4, -0.42, 0.2], [-0.72, -0.56, 0.2], [-0.68, 0.44, 0.2]],
};
/** The most spots any friend can carry (what lies under a leaf, and what a meal leaves, come on top). */
export const MAX_SPOTS = 8;
/** The one large spot: its size, and how much slower it is to work. */
const GIANT = { r: 0.5, work: 0.45 } as const;
/** Where the jam lands: beside the mouth and under it (each friend's mouth is at its own height, kit/cast.ts). */
const MOUTH: Record<Who, number> = { tup: 0.12, martinel: 0.08, oac: -0.02, mimi: 0.24, ilinca: 0.22 };
const JAM = [[-0.27, 0.02], [0.27, 0.02], [0, 0.25]] as const;
const JAM_R = 0.17;

/** The spots of a friend's plan by what they are, as the game lays them (the mud first, the leaves in the room left). */
export function layOf(f: FriendPlan): { mud: number; leaves: number; under: number; crumbs: number; all: number } {
  const mud = Math.min(MAX_SPOTS, f.mud + (f.hidden ?? 0));
  const leaves = Math.min(MAX_SPOTS - mud, f.leaves ?? 0);
  const under = Math.min(leaves, f.under ?? 0);
  const crumbs = f.foods?.length || f.wants ? Math.min(JAM.length, f.crumbs ?? 0) : 0;
  return { mud, leaves, under, crumbs, all: mud + leaves + under + crumbs };
}

const newSpot = (): Spot => ({ kind: 'mud', x: 0, y: 0, r: 0, stage: 0, hidden: false, tough: false, work: 0, at: -1000, workAt: -1000, shows: 'rinse', under: -1, dirt: 'mud', fromX: 0, fromY: 0 });

/** The tool a spot needs now. */
export const needOf = (sp: Spot): Tool => (sp.kind === 'leaf' ? 'brush' : sp.stage === STAGE.mud ? 'sponge' : sp.stage === STAGE.foam ? 'shower' : 'towel');
/** A spot the level asks no more of: mud at the level's last stage, leaves brushed out. */
export const spotDone = (s: GameState, sp: Spot): boolean => sp.stage >= (sp.kind === 'leaf' ? STAGE.clean : s.cfg.last);
/** A spot that is there to work on. */
export const spotOpen = (s: GameState, sp: Spot): boolean => !sp.hidden && !spotDone(s, sp);
export const multiplier = (s: { combo: number }): number => Math.min(MAX_MULT, 1 + Math.floor(s.combo / COMBO_STEP));

/** Spots still to clean on the friend in the tub (the hidden ones too). */
export function spotsLeft(s: GameState): number {
  let n = 0;
  for (const sp of s.friend.spots) if (!spotDone(s, sp)) n++;
  return n;
}

/** Spots still to clean that show: what a hidden one is told by is the rinse, not the count before it. */
export const spotsSeen = (s: GameState): number => s.friend.spots.reduce((n, sp) => n + (spotOpen(s, sp) ? 1 : 0), 0);

/** What the spots that show all are (paint, feathers…), or null: plain mud and leaves, or a mix. */
function allOf(s: GameState): Dirt | Fluff | null {
  let what: Dirt | Fluff | null = null;
  for (const sp of s.friend.spots) {
    if (sp.hidden) continue;
    const it = sp.kind === 'leaf' ? s.friend.fluff : sp.dirt;
    if (what && what !== it) return null;
    what = it;
  }
  return what === 'mud' ? null : what;
}

/** How the friend in the tub stands once it is looked after: a level may stop at the foam or the rinse, or ask for no treat. */
export const standing = (s: GameState): Standing =>
  s.friend.wants.length ? 'full' : s.cfg.last === STAGE.foam ? 'foam' : s.cfg.last === STAGE.wet ? 'rinsed' : 'clean';

/** The first tool, in the bath's order, that some open spot needs (null: nothing to wash). */
export function lowest(s: GameState): Tool | null {
  let best = TOOLS.length;
  for (const sp of s.friend.spots) if (spotOpen(s, sp)) best = Math.min(best, TOOLS.indexOf(needOf(sp)));
  return TOOLS[best] ?? null;
}

const ONE: Tool[] = ['sponge'];
/** The tools on the tray now (the list is reused: read it, do not keep it). */
export function trayTools(s: GameState): readonly Tool[] {
  if (s.cfg.tray === 'all') return TOOLS;
  if (s.cfg.tray === 'needed') return s.cfg.tools;
  ONE[0] = s.tool;
  return ONE;
}

/** Whether some open spot can be worked with the tool in hand. */
export function toolFits(s: GameState): boolean {
  for (const sp of s.friend.spots) if (spotOpen(s, sp) && needOf(sp) === s.tool) return true;
  return false;
}

/** The tool to take, once the player has been quiet for a while with a tool that fits nothing (null: no hint). */
export function hintTool(s: GameState): Tool | null {
  if (s.status !== 'playing' || s.phase !== 'wash' || s.quiet < s.cfg.hintSec * 60 || toolFits(s)) return null;
  const t = lowest(s);
  return t && trayTools(s).includes(t) ? t : null;
}
/** The treat to give, once the player has waited twice as long over the tray (-1: no hint). */
export function hintFood(s: GameState): number {
  if (s.status !== 'playing' || s.phase !== 'feed' || s.quiet < s.cfg.hintSec * 120) return -1;
  return s.friend.choices.indexOf(s.friend.wants[s.friend.fed]!);
}

/* ---------------- a friend comes in ---------------- */

const PICK: number[] = [];

const SIDE: Record<Where, (x: number, y: number) => number> = { head: (_x, y) => y, belly: (_x, y) => -y, left: (x) => x, right: (x) => -x };

/** The next friend, from the level's plan and the seed: who it is, where its spots lie, what it will ask for. */
function bring(s: GameState, plan: FriendPlan): Friend {
  let who = plan.again ? s.friend.who : plan.who;
  if (!who) {
    // never the friend who has just left
    do who = CAST[randInt(s, CAST.length)]!; while (CAST.length > 1 && s.friend && who === s.friend.who);
  }
  const slots = SLOTS[who];
  const mud = plan.mud;
  const hidden = plan.hidden ?? 0;
  const lay = layOf(plan);
  // the large spot has the belly, the jam the mouth: the others lie clear of both
  const bellyX = slots[0]![0];
  const bellyY = Math.min(0.5, slots[0]![1]);
  const free = (k: number): boolean => {
    const [x, y] = slots[k]!;
    if (plan.giant && Math.hypot(x - bellyX, y - bellyY) < GIANT.r + 0.1) return false;
    for (let i = 0; i < lay.crumbs; i++) if (Math.hypot(x - JAM[i]![0], y - MOUTH[who] - JAM[i]![1]) < 0.3) return false;
    return true;
  };
  PICK.length = 0;
  for (let i = 0; i < slots.length; i++) if (free(i)) PICK.push(i);
  // (a friend with too few places left takes those by the mouth as well: washed there before the jam comes)
  if (PICK.length < lay.mud + lay.leaves && !plan.giant) for (let i = 0; i < slots.length; i++) if (!PICK.includes(i)) PICK.push(i);
  // (the large spot takes no place of the list: the first one drawn stands for it)
  const n = Math.min(MAX_SPOTS, PICK.length, lay.mud + lay.leaves);
  // from the easy places first: a few more than are needed, so the spots move between plays. A level that keeps to one
  // part of the body takes the places nearest to it.
  if (plan.at) { const far = SIDE[plan.at]; PICK.sort((a, b) => far(slots[a]![0], slots[a]![1]) - far(slots[b]![0], slots[b]![1])); }
  const pool = plan.at ? n : Math.min(PICK.length, Math.max(n + 2, 5));
  for (let i = 0; i < n; i++) {
    const j = i + randInt(s, pool - i);
    const t = PICK[i]!; PICK[i] = PICK[j]!; PICK[j] = t;
  }
  const size = plan.r ?? SIZE.mid;
  const spots: Spot[] = [];
  for (let i = 0; i < n; i++) {
    const [x, y, max] = slots[PICK[i]!]!;
    const sp = newSpot();
    sp.kind = i < mud + hidden ? 'mud' : 'leaf';
    sp.x = x; sp.y = y; sp.r = Math.min(size, max);
    if (plan.giant && i === 0) { sp.x = bellyX; sp.y = bellyY; sp.r = GIANT.r; }
    sp.fromX = sp.x; sp.fromY = sp.y;
    sp.dirt = plan.dirt ?? 'mud';
    sp.stage = sp.kind === 'mud' ? s.cfg.first : 0;
    sp.hidden = sp.kind === 'mud' && i >= mud;
    sp.tough = i < (plan.tough ?? 0);
    if (plan.started && sp.kind === 'mud' && !sp.hidden) {
      const [foam, wet] = plan.started;
      if (i < foam) sp.stage = STAGE.foam; else if (i < foam + wet) sp.stage = STAGE.wet;
    }
    spots.push(sp);
  }
  // what lies under a leaf, and what the meal will leave
  for (let i = 0, k = spots.findIndex((sp) => sp.kind === 'leaf'); i < lay.under; i++, k++) {
    const leaf = spots[k]!;
    spots.push({ ...newSpot(), x: leaf.x, y: leaf.y, fromX: leaf.x, fromY: leaf.y, r: leaf.r * 0.85, stage: s.cfg.first, hidden: true, shows: 'leaf', under: k, dirt: plan.dirt ?? 'mud' });
  }
  for (let i = 0; i < lay.crumbs; i++) {
    const [dx, dy] = JAM[i]!;
    const x = dx;
    const y = MOUTH[who] + dy;
    spots.push({ ...newSpot(), x, y, fromX: x, fromY: y, r: JAM_R, stage: s.cfg.first, hidden: true, shows: 'meal', dirt: 'jam' });
  }
  // what it asks for, and what else lies on the tray
  const wants: Food[] = [];
  const choices: Food[] = [];
  const asks = Math.min(2, plan.foods?.length ?? plan.wants ?? 0);
  if (asks) {
    const order = [...FOODS];
    for (let i = order.length - 1; i > 0; i--) {
      const j = randInt(s, i + 1);
      const t = order[i]!; order[i] = order[j]!; order[j] = t;
    }
    if (plan.foods) order.sort((a, b) => Number(plan.foods!.includes(b)) - Number(plan.foods!.includes(a)));
    for (let i = 0; i < asks; i++) wants.push(plan.foods?.[i] ?? order[i]!);
    const count = Math.max(asks, Math.min(FOODS.length, plan.choices ?? 1));
    // on the tray in the foods' own order, so the treat asked for is not always the first
    for (const f of FOODS) if (order.indexOf(f) < count) choices.push(f);
  }
  return { who, spots, wants, fed: 0, choices, party: !!plan.party, revealed: false, early: !!plan.early && asks > 0, hop: !!plan.hop, fluff: plan.fluff ?? 'leaf' };
}

function enter(s: GameState): void {
  s.friend = bring(s, s.cfg.friends[s.index]!);
  s.phase = 'arrive';
  s.timer = ARRIVE_STEPS;
  s.fresh = true;
  s.ring = -1;
  s.quiet = 0;
  s.warned = false;
  const tray = trayTools(s);
  if (s.cfg.tray === 'next') s.tool = lowest(s) ?? s.tool;
  else if (!tray.includes(s.tool)) s.tool = tray[0]!;
}

export function createGame(cfg: GameConfig): GameState {
  const bubbles: Bubble[] = [];
  for (let i = 0; i < MAX_BUBBLES; i++) bubbles.push({ on: false, id: i, x: 0, y: 0, px: 0, py: 0, gem: false });
  let spotsTotal = 0;
  for (const f of cfg.friends) spotsTotal += layOf(f).all;
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    phase: 'arrive', timer: ARRIVE_STEPS, index: 0, done: 0,
    friend: undefined as unknown as Friend, fresh: true,
    tool: cfg.tray === 'all' ? TOOLS[0]! : cfg.tools[0] ?? TOOLS[0]!,
    input: { x: 0, y: -2.4, way: [], idle: 0, down: false, tap: false, seen: false, food: -1, picked: false },
    hand: { x: 0, y: -2.4, px: 0, py: -2.4 },
    ring: -1, ringOn: false,
    score: 0, combo: 0, maxCombo: 0, misses: 0, quiet: 0, nopeAt: -1000, warned: false,
    bubbles, bubbleIn: 2, blown: 0,
    sunLeft: Math.round(cfg.sunSec * 60),
    spotsDone: 0, spotsTotal, stages: 0, fed: 0, popped: 0, gems: 0,
  };
  enter(s);
  return s;
}

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** Takes a tool from the tray. False when it is not there. */
export function pickTool(s: GameState, tool: Tool): boolean {
  if (s.status !== 'playing' || !trayTools(s).includes(tool)) return false;
  if (s.tool !== tool) { s.tool = tool; s.input.picked = true; s.warned = false; }
  return true;
}
/** The next tool on the tray, or the one before (a gamepad's key). */
export function cycleTool(s: GameState, dir: number): void {
  const tray = trayTools(s);
  const i = tray.indexOf(s.tool);
  pickTool(s, tray[(i + dir + tray.length) % tray.length]!);
}
/** A finger or the mouse: the tool goes to (x, y), in the friend's units about its middle. */
export function pointAt(s: GameState, x: number, y: number): void {
  s.input.x = Math.max(-4, Math.min(4, x));
  s.input.y = Math.max(-4, Math.min(4, y));
  s.input.seen = true;
  s.ringOn = false;
}
/** The finger passed here on its way to where it is now: a quick wipe is told of between two pictures too, and leaves no spot out. */
export function passBy(s: GameState, x: number, y: number): void {
  if (s.input.down && s.input.way.length < 64) s.input.way.push(x, y);
}
/** The tool pressed on the friend, or lifted. A press that begins is a pass over what lies under it. */
export function press(s: GameState, down: boolean): void {
  if (down && !s.input.down) s.input.tap = true;
  s.input.down = down;
}
/** Whether a touch at `x`, `y` lands on the friend where nothing asks for a tool: it is tickled, and that is all. */
export const tickles = (s: GameState, x: number, y: number): boolean =>
  s.status === 'playing' && Math.hypot(x, y) < 1.1 && !s.bubbles.some((b) => b.on && Math.hypot(b.x - x, b.y - y) <= BUBBLE_R + REACH) && !(s.phase === 'wash' && s.friend.spots.some((sp) => spotOpen(s, sp) && Math.hypot(sp.x - x, sp.y - y) <= sp.r + REACH));
/** The pointer is gone: the tool goes back to the tray. */
export function leave(s: GameState): void {
  s.input.down = false;
  s.input.seen = false;
  s.input.way.length = 0;
}
/** Gives the friend the treat at place `i` of the tray. */
export function feed(s: GameState, i: number): void {
  if (s.status === 'playing' && s.phase === 'feed') s.input.food = i;
}

/** Puts the ring back on a spot worth working: the nearest open one, one the tool in hand fits before any other. */
function keepRing(s: GameState): void {
  if (s.phase !== 'wash') { if (s.phase !== 'feed') s.ring = -1; return; }
  const spots = s.friend.spots;
  const now = spots[s.ring];
  if (now && spotOpen(s, now) && (needOf(now) === s.tool || !toolFits(s))) return;
  const fx = now ? now.x : s.hand.x;
  const fy = now ? now.y : s.hand.y;
  let best = -1;
  let cost = Infinity;
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i]!;
    if (!spotOpen(s, sp)) continue;
    const c = Math.hypot(sp.x - fx, sp.y - fy) + (needOf(sp) === s.tool ? 0 : 100);
    if (c < cost) { cost = c; best = i; }
  }
  s.ring = best;
}
function aimAtRing(s: GameState): boolean {
  const sp = s.friend.spots[s.ring];
  if (!sp) return false;
  s.input.x = sp.x; s.input.y = sp.y; s.input.seen = true;
  return true;
}

/** Keys and a gamepad: the ring goes to the nearest open spot that way (across the tray of treats while feeding). */
export function moveRing(s: GameState, dx: number, dy: number): void {
  if (s.status !== 'playing') return;
  s.ringOn = true;
  if (s.phase === 'feed') {
    const n = s.friend.choices.length;
    s.ring = ((s.ring < 0 ? 0 : s.ring + (dx || dy)) + n) % n;
    return;
  }
  if (s.phase !== 'wash') return;
  const spots = s.friend.spots;
  const from = spots[s.ring];
  if (!from || !spotOpen(s, from)) { keepRing(s); aimAtRing(s); return; }
  let best = -1;
  let cost = Infinity;
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i]!;
    if (i === s.ring || !spotOpen(s, sp)) continue;
    const vx = sp.x - from.x;
    const vy = sp.y - from.y;
    const along = vx * dx + vy * dy;
    if (along < 0.08) continue;
    const c = along + 2 * Math.abs(vx * dy - vy * dx);
    if (c < cost) { cost = c; best = i; }
  }
  if (best >= 0) s.ring = best;
  aimAtRing(s);
}
/** Space, Enter or a gamepad's A: a pass with the tool on the spot under the ring, or the treat under it given. */
export function act(s: GameState): void {
  if (s.status !== 'playing') return;
  s.ringOn = true;
  if (s.phase === 'feed') { feed(s, Math.max(0, s.ring)); return; }
  if (s.phase !== 'wash') return;
  keepRing(s);
  if (aimAtRing(s)) s.input.tap = true;
}
/** The key kept down: the tool stays on the spot under the ring and works on; the ring moves on as spots come clean. */
export function holdRing(s: GameState, on: boolean): void {
  if (!on) { s.input.down = false; return; }
  if (s.status !== 'playing' || s.phase !== 'wash') return;
  s.ringOn = true;
  keepRing(s);
  s.input.down = aimAtRing(s);
}

/* ---------------- a step ---------------- */

const events: GameEvent[] = [];

function finish(s: GameState): void {
  const fr = s.friend;
  s.done++;
  const bonus = POINTS.friend * (fr.party ? 2 : 1);
  s.score += bonus;
  s.phase = 'glad';
  s.timer = GLAD_STEPS;
  s.ring = -1;
  events.push({ type: 'friend', who: fr.who, bonus, last: s.done >= s.cfg.friends.length });
}

/** Brings out the hidden spots that wait for this; how many they were. */
function show(s: GameState, by: Shows, under = -1): number {
  let count = 0;
  for (const sp of s.friend.spots) if (sp.hidden && sp.shows === by && sp.under === under) { sp.hidden = false; sp.at = s.step; count++; }
  return count;
}
function reveal(s: GameState): void {
  s.friend.revealed = true;
  const count = show(s, 'rinse');
  if (count) events.push({ type: 'reveal', count });
}

/** A spot that plays tag: it hops to a free place of the body, clear of the others. */
function hopAway(s: GameState, sp: Spot): void {
  const slots = SLOTS[s.friend.who];
  PICK.length = 0;
  slots.forEach(([x, y], k) => {
    if (Math.hypot(x - sp.x, y - sp.y) < 0.4) return;
    for (const o of s.friend.spots) if (o !== sp && spotOpen(s, o) && Math.hypot(x - o.x, y - o.y) < 0.35) return;
    PICK.push(k);
  });
  if (!PICK.length) return;
  const [x, y] = slots[PICK[randInt(s, PICK.length)]!]!;
  sp.fromX = sp.x; sp.fromY = sp.y;
  sp.x = x; sp.y = y;
}

function advance(s: GameState, i: number): void {
  const fr = s.friend;
  const sp = fr.spots[i]!;
  sp.work = 0;
  sp.stage = sp.kind === 'leaf' ? STAGE.clean : sp.stage + 1;
  sp.at = s.step;
  s.stages++;
  s.combo++;
  if (s.combo > s.maxCombo) s.maxCombo = s.combo;
  const done = spotDone(s, sp);
  if (done) s.spotsDone++;
  const points = POINTS.stage * multiplier(s) * (fr.party ? 2 : 1);
  s.score += points;
  events.push({ type: 'stage', i, x: sp.x, y: sp.y, kind: sp.kind, to: sp.stage, done, points, combo: s.combo });
  if (sp.kind === 'mud' && sp.stage === STAGE.foam && s.cfg.bubbles && --s.bubbleIn <= 0) {
    for (const b of s.bubbles) {
      if (b.on) continue;
      b.on = true; b.x = b.px = sp.x; b.y = b.py = sp.y - sp.r;
      b.gem = ++s.blown % 4 === 0;
      s.bubbleIn = s.cfg.rain ? 1 : 2 + randInt(s, 2);
      events.push({ type: 'bubble', x: b.x, y: b.y });
      break;
    }
  }
  // the first rinse washes the mud off what was hidden under it
  if (sp.stage === STAGE.wet && !fr.revealed) reveal(s);
  if (sp.kind === 'leaf' && show(s, 'leaf', i)) events.push({ type: 'under', x: sp.x, y: sp.y });
  if (fr.hop && !done && sp.kind === 'mud') hopAway(s, sp);
}

/** Whether anything is left to wash before the meal (or, once it has eaten, at all). */
function washing(s: GameState): boolean {
  for (const sp of s.friend.spots) if (!spotDone(s, sp) && !(sp.hidden && sp.shows === 'meal')) return true;
  return false;
}
function askFood(s: GameState): void {
  const fr = s.friend;
  s.phase = 'feed';
  s.ring = 0;
  s.quiet = 0;
  events.push({ type: 'ask', who: fr.who, food: fr.wants[0]!, ...(fr.early ? { early: true as const } : {}) });
}

/** How much of the finger's way since the last step (from where the tool was, by `way`, to where it is) lay within `reach` of a place. */
function rubbed(s: GameState, x: number, y: number, reach: number): number {
  const { way } = s.input;
  const h = s.hand;
  let sum = 0;
  let ax = h.px;
  let ay = h.py;
  for (let i = 0; i <= way.length; i += 2) {
    const bx = way[i] ?? h.x;
    const by = way[i + 1] ?? h.y;
    const far = Math.hypot(bx - ax, by - ay);
    const n = Math.ceil(far / 0.05);
    for (let k = 1; k <= n; k++) if (Math.hypot(ax + ((bx - ax) * (k - 0.5)) / n - x, ay + ((by - ay) * (k - 0.5)) / n - y) <= reach) sum += far / n;
    ax = bx;
    ay = by;
  }
  return sum;
}

function wash(s: GameState, popped: boolean): void {
  const fr = s.friend;
  const inp = s.input;
  const h = s.hand;
  if (s.cfg.tray === 'next') {
    const t = lowest(s);
    if (t && t !== s.tool) { s.tool = t; s.warned = false; events.push({ type: 'tool', tool: t, auto: true }); }
  }
  if (inp.down || inp.tap || inp.way.length) {
    // (a step takes so much rubbing and no more; where a picture lasts several steps, the first has the way of them all)
    const most = 0.4 * (1 + inp.idle);
    let worked = popped;
    let wrong: Tool | null = null;
    for (let i = 0; i < fr.spots.length; i++) {
      const sp = fr.spots[i]!;
      if (!spotOpen(s, sp)) continue;
      const on = Math.hypot(sp.x - h.x, sp.y - h.y) <= sp.r + REACH;
      const rub = inp.down || inp.way.length ? Math.min(most, rubbed(s, sp.x, sp.y, sp.r + REACH)) : 0;
      if (!on && !rub) continue;
      const base = (on && inp.down ? HOLD : 0) + rub * RUB + (on && inp.tap ? TAP : 0);
      const need = needOf(sp);
      if (need !== s.tool) { wrong = need; continue; }
      worked = true;
      sp.workAt = s.step;
      sp.work += base * (fr.party ? 3 : sp.r >= GIANT.r ? GIANT.work : sp.tough && sp.stage === STAGE.mud ? 0.5 : 1);
      if (sp.work >= 1) advance(s, i);
    }
    if (worked) {
      s.quiet = 0;
      s.warned = false;
      if (s.step % 9 === 0) events.push({ type: 'work', tool: s.tool });
    } else if (wrong && inp.tap && s.step - s.nopeAt > NOPE_STEPS && trayTools(s).includes(wrong)) {
      s.nopeAt = s.step;
      if (toolFits(s)) {
        // the tool still has spots of its own and landed on another's: a small hand's aim, not a wrong pick. The
        // picture shows where the tool does go, and that is all.
        events.push({ type: 'elsewhere', tool: s.tool });
      } else {
        // A tool that fits nothing here, pressed on a spot: the friend shakes its head, and that is all. It is one
        // wrong pick however often the tool is tried, and the tool to take pulses on the tray at once.
        if (!s.warned) { s.warned = true; s.misses++; s.combo = 0; }
        s.quiet = Math.max(s.quiet, s.cfg.hintSec * 60);
        events.push({ type: 'nope', tool: s.tool, need: wrong });
      }
    }
  }
  if (washing(s)) {
    // nothing left to see, yet something hidden: it shows now
    if (!fr.revealed && lowest(s) === null) reveal(s);
    return;
  }
  if (fr.fed < fr.wants.length) askFood(s);
  else finish(s);
}

function serve(s: GameState): void {
  const fr = s.friend;
  const i = s.input.food;
  const food = fr.choices[i];
  if (!food) return;
  const want = fr.wants[fr.fed]!;
  if (food === want) {
    fr.fed++;
    s.fed++;
    s.combo++;
    if (s.combo > s.maxCombo) s.maxCombo = s.combo;
    s.quiet = 0;
    const points = POINTS.feed * multiplier(s) * (fr.party ? 2 : 1);
    s.score += points;
    events.push({ type: 'fed', i, food, points, next: fr.wants[fr.fed] ?? null });
    if (fr.fed < fr.wants.length) return;
    // the jam is on its whiskers now; and whoever ate first is washed after
    const count = show(s, 'meal');
    if (count) events.push({ type: 'crumbs', count });
    if (washing(s)) { s.phase = 'wash'; s.ring = -1; s.quiet = 0; } else finish(s);
  } else if (s.step - s.nopeAt > NOPE_STEPS) {
    s.nopeAt = s.step;
    s.misses++;
    s.combo = 0;
    // the treat asked for pulses on the tray at once
    s.quiet = Math.max(s.quiet, s.cfg.hintSec * 120);
    events.push({ type: 'refuse', i, food, want });
  }
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  s.step++;
  s.timeMs += STEP_MS;
  const inp = s.input;
  const h = s.hand;
  const fr = s.friend;
  if (s.fresh) {
    s.fresh = false;
    events.push({ type: 'arrive', who: fr.who, party: fr.party, index: s.index, spots: spotsSeen(s), what: allOf(s), again: !!s.cfg.friends[s.index]!.again });
  }
  if (inp.picked) { inp.picked = false; events.push({ type: 'tool', tool: s.tool, auto: false }); }
  if (s.sunLeft > 0 && --s.sunLeft === 0) events.push({ type: 'sunset' });

  // the tool follows the pointer; a press somewhere new is no rubbing
  h.px = h.x; h.py = h.y;
  h.x = inp.x; h.y = inp.y;
  if (inp.tap || !inp.seen) { h.px = h.x; h.py = h.y; inp.way.length = 0; }
  const moves = inp.way.length > 0 || h.x !== h.px || h.y !== h.py;

  // the bubbles float up and sway; a tool pressed on one pops it
  let popped = false;
  for (const b of s.bubbles) {
    if (!b.on) continue;
    b.px = b.x; b.py = b.y;
    b.y -= 0.011;
    b.x += Math.sin((s.step + b.id * 40) / 22) * 0.004;
    if (b.y < -2.6) { b.on = false; continue; }
    if (((inp.down || inp.tap) && Math.hypot(b.x - h.x, b.y - h.y) <= BUBBLE_R + REACH) || ((inp.down || inp.way.length > 0) && rubbed(s, b.x, b.y, BUBBLE_R + REACH) > 0)) {
      b.on = false;
      popped = true;
      const points = b.gem ? POINTS.gem : POINTS.bubble;
      s.score += points;
      s.popped++;
      if (b.gem) s.gems++;
      events.push({ type: 'pop', x: b.x, y: b.y, points, gem: b.gem });
    }
  }

  s.quiet++;
  if (s.phase === 'arrive') {
    if (--s.timer <= 0) { if (fr.early) askFood(s); else { s.phase = 'wash'; s.quiet = 0; } }
  } else if (s.phase === 'wash') wash(s, popped);
  else if (s.phase === 'feed') { if (inp.food >= 0) serve(s); }
  else if (--s.timer <= 0) {
    if (s.index + 1 >= s.cfg.friends.length) {
      s.status = 'won';
      events.push({ type: 'won' });
    } else {
      s.index++;
      enter(s);
    }
  }
  inp.tap = false;
  inp.food = -1;
  inp.way.length = 0;
  inp.idle = moves ? 0 : Math.min(3, inp.idle + 1);
  if (s.ringOn && s.phase === 'wash') keepRing(s);
  return events;
}
