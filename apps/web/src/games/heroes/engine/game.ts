import { randInt } from '../../kit/rng';
import { AFTER_K, AFTER_STEPS, BACK_KINDS, BIG_TELL, BOSSES, GREAT_HUFF, GRUMPS, GRUMP_IDS, HEROES, HINT_AFTER, HEART, HEART_BOSS, HUFF, HUFF_BIG, HUFF_BOSS, HUFF_GREAT, MIDDLING, OPEN_K, OPEN_STEPS, TAKE_HEART, TEAM_SIZE, ROLES, T, TELL_MIN, THRILL, WASTED_K, bigMove, cheersBest, freeCell, heroPower, heroStats } from './data';
import type { Caught, Family, GameConfig, GameEvent, GameState, GrumpId, HeroId, Op, RivalSpec, Role, Unit, Who } from './types';

/**
 * The rules of Heroes of the Meadow (D-197). A run begins on the grid (`place`, `bestTeam`, `ready`); then the match
 * plays by itself, sixty steps a second: everyone walks into reach of whom the rules give them (the nearest; a helper
 * the friend with the least pep; a Grump the nearest hero, a guard counting as nearer) and makes a move at their own
 * pace. A hero's moves fill its spark; a full spark waits for the player (`release`) or, on `auto`, goes at once.
 * When to release is the player's skill: a boss, and from the second land one ordinary Grump of a stage, tells its
 * big move before it lands; a shield in that time halves it, a dazzle stops it, a restore right after it gives more,
 * and a special released into nothing does half (`goodMoment`, `wasted`).
 * Pure and seeded: the same seed and the same inputs give the same match.
 */
export const STEP_MS = 1000 / 60;
export const FIELD = { w: 12, lanes: 3 } as const;
/** Where the columns stand: the heroes' from the back to the front, the rivals' from their front to their back. */
export const HERO_X = [1.2, 2.6, 4] as const;
export const RIVAL_X = [8, 9.4, 10.8] as const;
/** A row counts for this much of a step across when distances are measured. */
const LANE_K = 0.8;
/** The steps between a move's start and its landing. */
export const WINDUP = 14;
/** What fills a spark: a move made, a sulk taken. */
const SPARK = { move: 9, sulked: 4 } as const;
/** How much nearer a guard seems to a Grump than it is, how much further a row away counts, and the share of a sulk a guard shrugs off. */
const GUARD_DRAW = 1;
const ROW_DRAW = 1.5;
const GUARD_SHRUG = 0.2;
/** How much of its size a told move has, land by land: gentler while the moments are new, a little bigger in the seventh land (where a second one comes) and in the last (where the teams are at their best). */
const EASE: readonly number[] = [0.5, 0.7, 0.9, 1, 1, 1, 1.1, 1, 1, 1, 1, 1.4];
const HUFF_LEAVES = 0.12;
const HEART_MOST = 4;
const HUFF_REST = 240;
let huffing = false;
/** When a stage's ordinary Grumps tell their big moves, in steps from its start (the second only from the seventh land on). */
export const BIG_AT: readonly number[] = [600, 1380];
/** The steps a Grump takes to dance off, and the steps of the walk between two floors. */
export const GONE_STEPS = 80;
export const WALK_STEPS = 110;
const MAX_UNITS = 16;
/** How long the glad team is seen before the stage counts as won (the result comes 1.2 s after that). */
export const FEAST_STEPS = 60;
/** How many are on the meadow: one that danced off no longer takes up a place (a caller's call would come to nothing). */
const about = (s: GameState): number => { let n = 0; for (const u of s.units) if (u.alive) n++; return n; };
/** In the tower a boss has this share of its sulk: a floor among others, not a land's last stage. */
const TOWER_BOSS = 0.6;
/** A hero that sat down gets up after this many steps (and so many more each further time) with this share of its pep. */
export const REST_STEPS = 300;
const REST_MORE = 120;
const REST_GIVES = 0.5;
/** A helper's move gives back this much of its strength. */
const HELP_K = 1;
/** A mirror copies a special this many steps after it. */
export const MIRROR_STEPS = 72;

const EVENTS: GameEvent[] = [];
const SEL: Unit[] = [];

export const cellOf = (i: number): { col: number; lane: number } => ({ col: i % 3, lane: Math.floor(i / 3) });
export const cellIndex = (col: number, lane: number): number => lane * 3 + col;

function unit(s: GameState, side: 0 | 1, x: number, y: number, max: number, pow: number, pace: number, range: number, speed: number, fam: Family, role: Role): Unit {
  const u: Unit = {
    id: s.nextId++, side, hero: '', grump: '', boss: -1, fam, role, slot: -1, x, y, px: x, py: y, hx: x, hy: y, hp: max, max, pow, pace, range, speed,
    cd: 30 + ((s.nextId * 7) % 20), act: 0, target: -1, spark: 0, shield: 0, shieldT: 0, slowT: 0, dazeT: 0, gloomT: 0, markT: 0, boostT: 0, hasteT: 0, hideT: 0,
    alive: true, goneT: 0, moves: 0, stack: 0, timer: 0, tell: 0, pattern: 0, tellAt: -1, soft: 1, great: false, heart: 0, trait: false, hitAt: -99,
  };
  s.units.push(u);
  return u;
}

function addGrump(s: GameState, kind: GrumpId, x: number, y: number, k: number): Unit {
  const d = GRUMPS[kind];
  const b = kind === 'boss' ? BOSSES[s.cfg.boss] ?? BOSSES[0]! : null;
  const u = unit(s, 1, x, y, Math.round(d.hp * k * (s.cfg.heft ?? 1) * (b ? b.hp * (s.cfg.mode === 'endless' ? TOWER_BOSS : 1) : 1)), d.pow * k * s.cfg.sulkK * Math.sqrt(s.cfg.heft ?? 1) * (b ? b.pow : 1), d.pace, d.range, d.speed, b ? b.fam : d.fam, 'cheer');
  u.grump = kind;
  if (b) { u.boss = s.cfg.boss; u.timer = 300; }
  if (kind === 'puf') u.timer = 240;
  if (kind === 'umbra') u.timer = 300;
  return u;
}

function addRivals(s: GameState, rivals: readonly RivalSpec[], k: number): void {
  for (const r of rivals) addGrump(s, r.kind, RIVAL_X[r.col] ?? RIVAL_X[0], r.lane, k);
  s.total = rivals.length;
  s.cheered = 0;
  // the stage's good moments among its ordinary Grumps: none in the first land or beside a boss (which tells its own)
  const land = s.cfg.mode === 'endless' ? (s.floor >= 3 ? 2 : 1) : s.cfg.land + 1;
  s.bigs = land < 2 || rivals.some((r) => r.kind === 'boss') ? [] : land < 7 ? [s.step + BIG_AT[0]!] : [s.step + BIG_AT[0]!, s.step + BIG_AT[1]!];
  s.afterAt = -1;
  s.greatDone = false;
}

/** Endless: a floor's rivals, dealt by the run's dice: more of them and later kinds the higher the floor, a boss on every fifth. */
export function floorRivals(s: GameState, floor: number): RivalSpec[] {
  const out: RivalSpec[] = [];
  const kinds = Math.min(GRUMP_IDS.length, 2 + floor);
  const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const boss = floor % 5 === 0;
  if (boss) { out.push({ kind: 'boss', col: 1, lane: 1 }); cells.splice(4, 1); }
  const n = Math.min(boss ? 4 : 7, 2 + Math.ceil(floor / 3)) + (boss ? -1 : 0);
  for (let i = 0; i < n; i++) {
    const kind = GRUMP_IDS[randInt(s, kinds)]!;
    // those that reach across stand at the back, the others in front, where a cell is still free
    const want = BACK_KINDS.includes(kind) ? 2 : 0;
    let pick = cells.findIndex((c) => c % 3 === want);
    if (pick < 0) pick = randInt(s, cells.length);
    else { const same = cells.filter((c) => c % 3 === want); pick = cells.indexOf(same[randInt(s, same.length)]!); }
    const c = cells.splice(pick, 1)[0]!;
    out.push({ kind, col: c % 3, lane: Math.floor(c / 3) });
  }
  return out;
}

export function createGame(cfg: GameConfig): GameState {
  const s: GameState = {
    cfg, status: 'playing', stage: 'place', step: 0, timeMs: 0, rng: cfg.seed | 0, grid: ['', '', '', '', '', '', '', '', ''], units: [], nextId: 1, team: [],
    clock: cfg.clockSec * 60, feast: 0, score: 0, cheered: 0, total: 0, all: 0, rested: 0, specials: 0, caught: 0, wasted: 0, bigs: [], greatDone: false, afterAt: -1, auto: false, speed: 1, lastKind: 'cheer', lastAt: -1, wind: !!cfg.team.talents[T.wind],
    floor: 1, walk: 0, bonus: { trio: false, full: false, rainbow: false }, edge: cfg.team.talents[T.edge] ? 1.35 : 1.25, pending: [],
  };
  if (cfg.mode === 'endless') s.cfg = { ...cfg, boss: 0 };
  addRivals(s, cfg.rivals ?? floorRivals(s, 1), cfg.rivalK);
  setLineup(s, cfg.team.lineup);
  return s;
}

/** The grid as a lineup gives it: only heroes of the roster, each once, five at most; with nobody on it, the best team. */
export function setLineup(s: GameState, lineup: readonly (HeroId | '')[]): void {
  const seen = new Set<HeroId>();
  for (let i = 0; i < 9; i++) {
    const id = lineup[i] ?? '';
    const ok = id !== '' && !seen.has(id) && seen.size < TEAM_SIZE && s.cfg.team.roster.some((r) => r.id === id);
    s.grid[i] = ok ? id : '';
    if (ok) seen.add(id);
  }
  if (!seen.size) bestTeam(s);
}

/* ---------------- the grid ---------------- */

export const placed = (s: GameState): number => s.grid.reduce((n, id) => n + (id ? 1 : 0), 0);

/**
 * Puts a hero on a cell. A hero already on the grid moves there (the two swap); a new one takes the place of whoever
 * stood there, or an empty cell while fewer than five are on the grid. False when it cannot be done.
 */
export function place(s: GameState, id: HeroId, cell: number): boolean {
  if (s.stage !== 'place' || cell < 0 || cell > 8 || !s.cfg.team.roster.some((r) => r.id === id)) return false;
  const from = s.grid.indexOf(id);
  const there = s.grid[cell]!;
  if (from === cell) return true;
  if (from >= 0) { s.grid[from] = there; s.grid[cell] = id; return true; }
  if (!there && placed(s) >= TEAM_SIZE) return false;
  s.grid[cell] = id;
  return true;
}

/** Takes whoever stands on a cell off the grid. */
export function unplace(s: GameState, cell: number): boolean {
  if (s.stage !== 'place' || !s.grid[cell]) return false;
  s.grid[cell] = '';
  return true;
}

/**
 * The „best team” key: the strongest hero of each role (those who cheer the stage's rivals best count for more), then
 * the strongest of the rest; guards and cheerers in the front column, tricksters in the middle, tossers and helpers at
 * the back.
 */
export function bestTeam(s: GameState): void {
  if (s.stage !== 'place') return;
  const team = s.cfg.team;
  const rivals = s.units.filter((u) => u.side === 1);
  const worth = (id: HeroId, stars: number): number => {
    const good = rivals.filter((r) => r.fam === cheersBest(HEROES[id].fam)).length / Math.max(1, rivals.length);
    return heroPower(id, stars, team) * (1 + 0.25 * good);
  };
  const pool = team.roster.map((r) => ({ id: r.id, role: HEROES[r.id].role, w: worth(r.id, r.stars) })).sort((a, b) => b.w - a.w);
  const picked: typeof pool = [];
  const take = (role?: Role) => {
    const i = pool.findIndex((p) => !role || p.role === role);
    if (i >= 0 && picked.length < TEAM_SIZE) picked.push(pool.splice(i, 1)[0]!);
  };
  // one of each role while there is one, then the strongest of whoever is left (never a third guard or helper)
  for (const role of ROLES) take(role);
  while (picked.length < TEAM_SIZE && pool.length) {
    const i = pool.findIndex((p) => (p.role !== 'guard' && p.role !== 'help') || picked.filter((q) => q.role === p.role).length < 2);
    if (i < 0) break;
    picked.push(pool.splice(i, 1)[0]!);
  }
  s.grid.fill('');
  for (const p of picked) s.grid[freeCell(s.grid, p.id)] = p.id;
}

/** „Go!”: the heroes on the grid step on to the field and the match begins. False with nobody on the grid. */
export function ready(s: GameState): boolean {
  if (s.stage !== 'place' || !placed(s)) return false;
  const team = s.cfg.team;
  const t = team.talents;
  const fams = [0, 0, 0, 0];
  // the portraits' order: the front column first, each column from the top row down
  for (let col = 2; col >= 0; col--) for (let lane = 0; lane < 3; lane++) {
    const id = s.grid[cellIndex(col, lane)];
    if (!id) continue;
    const d = HEROES[id];
    const st = heroStats(id, team.roster.find((r) => r.id === id)?.stars ?? 1, team);
    const u = unit(s, 0, HERO_X[col]!, lane, st.max, st.pow, st.pace, st.range, st.speed, d.fam, d.role);
    u.hero = id;
    u.slot = s.team.length;
    u.trait = team.level >= d.traitAt;
    s.team.push(u.id);
    fams[d.fam]!++;
  }
  const n = s.team.length;
  s.bonus = { trio: fams.some((c) => c >= 3), full: n === TEAM_SIZE && fams.some((c) => c === TEAM_SIZE), rainbow: fams.every((c) => c > 0) };
  const pep = s.bonus.full ? 1.2 : s.bonus.trio ? 1.12 : 1;
  const pow = (s.bonus.full ? 1.12 : 1) * (s.bonus.rainbow ? 1.1 : 1);
  let pufi = false;
  for (const u of s.units) {
    if (u.side) continue;
    u.max = Math.round(u.max * pep); u.hp = u.max; u.pow *= pow;
    u.spark = Math.max(t[T.start] ? 30 : 0, (s.cfg.lead ?? 0) * (u.role === 'cheer' ? 1 : 0.5));
    if (t[T.shield]) { u.shield = u.max * 0.12; u.shieldT = 600; }
    if (u.trait && u.hero === 'testi') { u.shield = u.max * 0.2; u.shieldT = 900; }
    if (u.trait && u.hero === 'rica') u.cd = 0;
    if (u.trait && u.hero === 'pufi') pufi = true;
  }
  if (pufi) for (const u of s.units) if (!u.side) u.spark += 10;
  s.stage = 'match';
  s.lastAt = -1;
  return true;
}

/* ---------------- who is where ---------------- */

const byId = (s: GameState, id: number): Unit | null => { for (const u of s.units) if (u.id === id) return u; return null; };
const dist = (a: Unit, b: Unit): number => Math.hypot(a.x - b.x, (a.y - b.y) * LANE_K);
const seen = (u: Unit): boolean => u.alive && u.hideT <= 0;

/**
 * The nearest of a side. A hero measures as the field lies; a Grump counts rows for more than columns (it goes for
 * whoever stands in its own row before it crosses to another) and a guard for nearer than it is.
 */
function nearest(s: GameState, u: Unit, side: number): Unit | null {
  let best: Unit | null = null;
  let d = Infinity;
  for (const o of s.units) {
    if (o.side !== side || !seen(o) || o === u) continue;
    const v = u.side === 1 ? Math.abs(u.x - o.x) + ROW_DRAW * Math.abs(u.y - o.y) - (o.role === 'guard' ? GUARD_DRAW : 0) : dist(u, o);
    if (v < d) { d = v; best = o; }
  }
  return best;
}
function lowest(s: GameState, side: number, under: number, but?: Unit): Unit | null {
  let best: Unit | null = null;
  let share = under;
  for (const o of s.units) {
    if (o.side !== side || !o.alive || o === but) continue;
    const v = o.hp / o.max;
    if (v < share) { share = v; best = o; }
  }
  return best;
}

/** Whom a move reaches, into `SEL`. */
function select(s: GameState, u: Unit, who: Who): void {
  SEL.length = 0;
  const other = u.side ? 0 : 1;
  const own = who === 'self' || who === 'team' || who === 'low' || who === 'low2' || who === 'down';
  if (who === 'self') { SEL.push(u); return; }
  if (who === 'down') { for (const o of s.units) if (o.side === u.side && !o.alive && o.hero) { SEL.push(o); return; } return; }
  if (who === 'low' || who === 'low2') {
    const a = lowest(s, u.side, 2);
    if (a) SEL.push(a);
    if (who === 'low2') { const b = lowest(s, u.side, 2, a ?? undefined); if (b) SEL.push(b); }
    return;
  }
  const faced = byId(s, u.target);
  const tgt = faced && faced.side === other && seen(faced) ? faced : nearest(s, u, other);
  if (who === 'tgt') { if (tgt) SEL.push(tgt); return; }
  let pick: Unit | null = null;
  for (const o of s.units) {
    if (o.side !== (own ? u.side : other) || !o.alive || (!own && o.hideT > 0)) continue;
    if (who === 'all' || who === 'team' || who === 'r3' || who === 'near3') SEL.push(o);
    else if (who === 'area') { if (tgt && dist(o, tgt) <= 1.8) SEL.push(o); }
    else if (who === 'lane') { if (tgt && Math.abs(o.y - tgt.y) < 0.6) SEL.push(o); }
    else if (who === 'far') { if (!pick || (u.side ? o.x < pick.x : o.x > pick.x)) pick = o; }
    else if (who === 'big') { if (!pick || o.hp > pick.hp) pick = o; }
    else if (who === 'full') { if (!pick || o.spark > pick.spark) pick = o; }
    else if (who === 'weak') { if (!pick || o.hp < pick.hp) pick = o; }
  }
  if (pick) SEL.push(pick);
  if (who === 'near3') { SEL.sort((a, b) => dist(u, a) - dist(u, b)); SEL.length = Math.min(3, SEL.length); }
  if (who === 'r3' && SEL.length) {
    const a = SEL[randInt(s, SEL.length)]!; const b = SEL[randInt(s, SEL.length)]!; const c = SEL[randInt(s, SEL.length)]!;
    SEL.length = 0; SEL.push(a, b, c);
  }
}

/* ---------------- cheering, sulking, restoring ---------------- */

function soak(t: Unit, amount: number): number {
  if (t.shield <= 0) return amount;
  const took = Math.min(t.shield, amount);
  t.shield -= took;
  if (t.shield <= 0) t.shieldT = 0;
  return amount - took;
}

function gone(s: GameState, t: Unit): void {
  t.alive = false; t.hp = 0; t.goneT = GONE_STEPS; t.tell = 0;
  const points = t.boss >= 0 ? 100 : t.grump === 'mini' ? 5 : 10;
  s.score += points;
  s.all++;
  if (t.grump !== 'mini') s.cheered++;
  EVENTS.push({ type: 'gone', id: t.id, x: t.x, y: t.y, grump: t.grump as GrumpId, boss: t.boss, fam: t.fam, points });
  // a Twin leaves two little ones behind
  if (t.grump === 'geaman' && about(s) < MAX_UNITS - 1) {
    const k = t.max / GRUMPS.geaman.hp / (s.cfg.heft ?? 1);
    for (const dy of [-0.45, 0.45]) { const m = addGrump(s, 'mini', t.x + 0.2, Math.max(0, Math.min(2, t.y + dy)), k); m.cd = 40; }
  }
}

/** A hero cheers a Grump: the family's edge, the clouds and gifts on both, a shield first. */
function cheer(s: GameState, u: Unit, t: Unit, amount: number): void {
  if (!t.alive) return;
  let a = amount;
  const edge = cheersBest(u.fam) === t.fam;
  if (edge) a *= s.edge + (u.trait && u.hero === 'sori' ? 0.15 : 0);
  if (u.gloomT > 0) a *= 0.7;
  if (u.boostT > 0) a *= 1.2;
  if (t.markT > 0) a *= OPEN_K;
  if (u.trait) {
    if (u.hero === 'zuzu' && t.slowT > 0) a *= 1.15;
    else if (u.hero === 'roni' && t.hp > t.max * 0.7) a *= 1.2;
    else if (u.hero === 'oac' && u.hp > u.max * 0.6) a *= 1.2;
    else if (u.hero === 'lici' && t.dazeT > 0) a *= 1.25;
  }
  a = soak(t, a);
  t.hp -= a;
  t.hitAt = s.step;
  EVENTS.push({ type: 'cheer', to: t.id, x: t.x, y: t.y, amount: Math.round(a), fam: u.fam, edge });
  if (t.hp <= 0) gone(s, t);
}

function rest(s: GameState, t: Unit): void {
  if (s.wind) {
    // the second wind (a talent): the first friend to run out of pep gets up at once
    s.wind = false;
    t.hp = t.max * 0.35;
    EVENTS.push({ type: 'wake', slot: t.slot, hero: t.hero as HeroId, x: t.x, y: t.y });
    return;
  }
  t.alive = false; t.hp = 0; t.act = 0; t.shield = 0; t.slowT = t.dazeT = t.gloomT = t.boostT = t.hasteT = 0;
  // it gets up by itself after a breather, a longer one each time (a short one when a huff sat it down)
  t.timer = huffing ? HUFF_REST : REST_STEPS + REST_MORE * t.pattern++;
  s.rested++;
  EVENTS.push({ type: 'rest', slot: t.slot, hero: t.hero as HeroId, x: t.x, y: t.y });
}

/** A Grump sulks at a hero. */
function sulk(s: GameState, u: Unit, t: Unit, amount: number): void {
  if (!t.alive) return;
  let a = amount * (u.gloomT > 0 ? 0.7 : 1) * (t.role === 'guard' ? 1 - GUARD_SHRUG : 1);
  if (t.trait && t.hero === 'martinel') a *= 0.85;
  const left = soak(t, a);
  t.hp -= left;
  t.hitAt = s.step;
  gain(s, t, SPARK.sulked);
  EVENTS.push({ type: 'sulk', to: t.id, x: t.x, y: t.y, amount: Math.round(left), soaked: left < a });
  // the hedgehog's prickles tickle back whoever stands close
  if (t.trait && t.hero === 'ghimpi' && u.alive && u.range < 2) cheer(s, t, u, t.pow * 0.25);
  if (t.hp <= 0) rest(s, t);
}

function restore(s: GameState, u: Unit, t: Unit, amount: number): void {
  if (!t.alive) return;
  const a = Math.min(t.max - t.hp, amount * (u.side === 0 && s.cfg.team.talents[T.restore] ? 1.15 : 1));
  t.hp += a;
  t.hitAt = s.step;
  EVENTS.push({ type: 'restore', to: t.id, x: t.x, y: t.y, amount: Math.round(a) });
}

function gain(s: GameState, u: Unit, n: number): void {
  if (u.side || !u.alive || u.spark >= 100) return;
  const k = (s.cfg.team.talents[T.fill] ? 1.15 : 1) * (s.bonus.rainbow ? 1.1 : 1) * (u.trait && u.hero === 'ula' ? 1.2 : 1);
  u.spark = Math.min(100, u.spark + n * k);
  if (u.spark >= 100) EVENTS.push({ type: 'ready', slot: u.slot, hero: u.hero as HeroId });
}

const cloud = (t: Unit, what: Extract<GameEvent, { type: 'cloud' }>['what']): void => { EVENTS.push({ type: 'cloud', to: t.id, x: t.x, y: t.y, what }); };

/** A cloud's steps on someone: a boss shakes it off in half the time. */
const steps = (t: Unit, sec: number): number => Math.round(sec * 60 * (t.boss >= 0 ? 0.5 : 1));

/** Makes a move's rows happen, one after another. `k`: how strong (a special's talent; a Grump's told move softened by a shield). */
function run(s: GameState, u: Unit, ops: readonly Op[], k: number): void {
  // (a softened move's clouds are as much shorter as its sulk is weaker)
  const side = u.side ? k : 1;
  for (const [op, who, amount, sec = 0] of ops) {
    if (op === 'call') {
      for (let i = 0; i < amount && about(s) < MAX_UNITS; i++) {
        // (late in a long match the caller is short of breath: whoever comes then is small and soon merry)
        const late = s.units.length < MAX_UNITS ? 1 : 0.15;
        const m = addGrump(s, 'mini', u.x - 0.9, i ? 2 : 0, late * (u.max / (GRUMPS.boss.hp * (BOSSES[u.boss]?.hp ?? 1))) * 1.6);
        m.cd = 50;
      }
      continue;
    }
    select(s, u, who);
    for (let i = 0; i < SEL.length; i++) {
      const t = SEL[i]!;
      switch (op) {
        case 'hit': if (u.side) sulk(s, u, t, u.pow * amount * k); else cheer(s, u, t, u.pow * amount * k); break;
        case 'heal': restore(s, u, t, u.pow * amount * k); break;
        case 'regain': {
          // it takes heart: that much more sulk, on top of what it has (one with little sulk left takes none, and nobody
          // takes heart more than four times: the end of a stage is never put off for long)
          if (t.hp <= t.max * 0.3 || t.heart >= HEART_MOST) break;
          t.heart++;
          const a = Math.round(t.max * amount * k);
          t.max += a; t.hp += a; t.hitAt = s.step;
          EVENTS.push({ type: 'restore', to: t.id, x: t.x, y: t.y, amount: a });
          break;
        }
        case 'huff': {
          // (the huff at everyone never takes a hero's last pep: only the one it singles out can be made to sit down)
          const a = (MIDDLING * u.pow * amount * k) / (GRUMPS[u.grump as GrumpId].pow * (BOSSES[u.boss]?.pow ?? 1));
          const most = who === 'all' ? t.hp + t.shield - t.max * HUFF_LEAVES : a;
          huffing = true;
          if (most > 0) sulk(s, u, t, Math.min(a, most));
          huffing = false;
          break;
        }
        case 'shield': t.shield = Math.max(t.shield, u.max * amount); t.shieldT = sec * 60; cloud(t, 'shield'); break;
        case 'slow': t.slowT = Math.max(t.slowT, steps(t, sec * side)); cloud(t, 'slow'); break;
        case 'daze': t.dazeT = Math.max(t.dazeT, steps(t, sec * side + (u.trait && u.hero === 'libi' ? 1 : 0))); cloud(t, 'daze'); break;
        case 'gloom': t.gloomT = Math.max(t.gloomT, steps(t, sec * side)); cloud(t, 'gloom'); break;
        case 'mark': t.markT = Math.max(t.markT, sec * 60); cloud(t, 'mark'); break;
        case 'push': if (t.boss < 0) { t.x = t.side ? Math.min(FIELD.w - 0.6, t.x + amount) : Math.max(0.6, t.x - amount * side); cloud(t, 'push'); } break;
        case 'pull': if (t.boss < 0) { t.x = t.side ? 6.4 : 5.4; cloud(t, 'push'); } break;
        case 'haste': t.hasteT = sec * 60; cloud(t, 'haste'); break;
        case 'boost': t.boostT = sec * 60; cloud(t, 'boost'); break;
        case 'clean': if (t.slowT + t.gloomT + t.dazeT > 0) { t.slowT = t.gloomT = t.dazeT = 0; cloud(t, 'clean'); } break;
        case 'spark': gain(s, t, amount); break;
        case 'drain': t.spark = Math.max(0, t.spark - amount * side); break;
        case 'wake': t.alive = true; t.hp = t.max * amount; t.cd = 30; EVENTS.push({ type: 'wake', slot: t.slot, hero: t.hero as HeroId, x: t.x, y: t.y }); break;
        default:
      }
    }
  }
}

/* ---------------- what the player does during the match ---------------- */

/** Whether a portrait's special can go now. */
export function canRelease(s: GameState, slot: number): boolean {
  const u = byId(s, s.team[slot] ?? -1);
  return !!u && s.status === 'playing' && s.stage === 'match' && s.walk === 0 && !s.feast && u.alive && u.spark >= 100 && u.dazeT <= 0;
}

/** Releases the special of the hero at a portrait. True when it went. */
export function release(s: GameState, slot: number, auto = false): boolean {
  if (!canRelease(s, slot)) return false;
  const u = byId(s, s.team[slot]!)!;
  const d = HEROES[u.hero as HeroId];
  const t = s.cfg.team.talents;
  const weak = wasted(s, slot);
  u.spark = t[T.keep] ? 20 : 0;
  u.act = 0;
  u.cd = Math.max(u.cd, 24);
  u.hitAt = s.step;
  s.specials++;
  s.lastKind = d.kind;
  s.lastAt = s.step;
  s.pending.push({ type: 'special', slot, hero: u.hero as HeroId, x: u.x, y: u.y, fam: u.fam, weak: false });
  const told = s.pending.at(-1) as Extract<GameEvent, { type: 'special' }>;
  const from = EVENTS.length;
  // the moment: a shield while a Grump tells halves its move, a dazzle stops it; a restore right after a move that landed gives more
  let how: Caught | '' = '';
  let k = t[T.special] ? 1.12 : 1;
  if (auto) how = ''; // (the auto switch never catches a moment)
  else if (d.kind === 'shield' || d.kind === 'trick') {
    for (const g of s.units) {
      if (g.side !== 1 || !g.alive || g.tell <= 0) continue;
      if (d.kind === 'shield') { if (g.soft === 1) { g.soft = 0.5; how = 'soft'; } }
      else { hush(s, g); g.markT = Math.max(g.markT, OPEN_STEPS); cloud(g, 'mark'); how = 'stop'; }
    }
  } else if (d.kind === 'restore' && s.afterAt >= 0 && s.step - s.afterAt <= AFTER_STEPS && !weak) { k *= AFTER_K; how = 'after'; }
  if (how) {
    s.caught++; s.score += 15;
    EVENTS.push({ type: 'caught', slot, hero: u.hero as HeroId, how, x: u.x, y: u.y });
    // (the team is thrilled: a little spark for everyone else)
    for (const o of s.units) if (o.side === 0 && o !== u) gain(s, o, THRILL);
  }
  else if (weak) { s.wasted++; k *= WASTED_K; told.weak = true; EVENTS.push({ type: 'weak', slot, hero: u.hero as HeroId, x: u.x, y: u.y }); }
  run(s, u, d.special, k);
  // (what the special did is told with the next step's events)
  for (let i = from; i < EVENTS.length; i++) s.pending.push(EVENTS[i]!);
  EVENTS.length = from;
  return true;
}

/** Whether a Grump is telling a move (so a shield or a dazzle would be well caught). */
export const telling = (s: GameState): Unit | null => { for (const g of s.units) if (g.side === 1 && g.alive && g.tell > 0) return g; return null; };

/**
 * Whether the special at a portrait would go into nothing now: one that cheers with no Grump in sight within the
 * hero's reach (it is still on its way, or the only one left hides), one that restores a team that has all its pep, a
 * dazzle with nobody to dazzle. Such a special does half.
 */
export function wasted(s: GameState, slot: number): boolean {
  const u = byId(s, s.team[slot] ?? -1);
  if (!u || !u.alive) return false;
  const kind = HEROES[u.hero as HeroId].kind;
  if (kind === 'restore') {
    let missing = 0;
    let all = 0;
    for (const o of s.units) { if (o.side) continue; if (!o.alive) return false; missing += o.max - o.hp; all += o.max; }
    return missing < all * 0.08;
  }
  if (kind === 'shield') return false;
  for (const o of s.units) if (o.side === 1 && seen(o) && (kind === 'trick' || dist(u, o) <= u.range + 1.5)) return false;
  return true;
}

/**
 * Whether now is a good moment for the special at a portrait, as its little hint mark says: a shield or a dazzle
 * while a Grump tells, a restore right after a told move landed. The hint comes a second into the moment: whoever
 * watches the field is there before it.
 */
export function goodMoment(s: GameState, slot: number): boolean {
  if (!canRelease(s, slot)) return false;
  const u = byId(s, s.team[slot]!)!;
  const kind = HEROES[u.hero as HeroId].kind;
  if (kind === 'restore') return s.afterAt >= 0 && s.step - s.afterAt >= HINT_AFTER && s.step - s.afterAt <= AFTER_STEPS && !wasted(s, slot);
  if (kind === 'cheer') return false;
  for (const g of s.units) if (g.side === 1 && g.alive && g.tell > 0 && s.step - g.tellAt >= HINT_AFTER && (kind === 'trick' || g.soft === 1)) return true;
  return false;
}

export function setAuto(s: GameState, on: boolean): void { s.auto = on; }
export function setSpeed(s: GameState, speed: 1 | 2): void { s.speed = speed; }

/* ---------------- a step ---------------- */

function retarget(s: GameState, u: Unit): void {
  const other = u.side ? 0 : 1;
  let t: Unit | null = null;
  if (u.role === 'help' && !u.side) t = lowest(s, 0, 0.92);
  else if (u.grump === 'bocet') t = lowest(s, 1, 0.95, u);
  else if (u.grump === 'iute') {
    // the Sprinter runs for whoever stands furthest back
    for (const o of s.units) if (o.side === 0 && o.alive && (!t || o.hx < t.hx || (o.hx === t.hx && dist(u, o) < dist(u, t)))) t = o;
  } else if (!u.side && u.range > 2) {
    // whoever cheers from afar helps finish the Grump that is nearest to smiling, of those within reach
    let share = 2;
    for (const o of s.units) if (o.side === 1 && seen(o) && dist(u, o) <= u.range + 0.5 && o.hp / o.max < share) { share = o.hp / o.max; t = o; }
  }
  u.target = (t ?? nearest(s, u, other))?.id ?? -1;
}

/** A hero's move lands. */
function heroMove(s: GameState, u: Unit, t: Unit): void {
  const id = u.hero as HeroId;
  u.moves++;
  EVENTS.push({ type: 'move', from: u.id, to: t.id, x: u.x, y: u.y, tx: t.x, ty: t.y, fam: u.fam, role: u.role });
  if (t.side === 0) {
    // a helper restores a friend and lifts the clouds off it
    restore(s, u, t, u.pow * HELP_K * (u.trait && id === 'bubu' && t.hp < t.max * 0.5 ? 1.25 : 1));
    if (t.slowT + t.gloomT > 0) { t.slowT = t.gloomT = 0; cloud(t, 'clean'); }
    if (u.trait && id === 'ilinca') { t.shield = Math.max(t.shield, t.max * 0.08); t.shieldT = 240; }
    if (u.trait && id === 'mimi') gain(s, t, 5);
  } else if (u.role === 'help') cheer(s, u, t, u.pow * 0.7);
  else if (u.role === 'toss') {
    cheer(s, u, t, u.pow);
    // it lands on the ones beside too
    let more = u.trait && id === 'lulu' ? 3 : 2;
    for (const o of s.units) if (more > 0 && o.side === 1 && seen(o) && o !== t && dist(o, t) <= 1.8) { cheer(s, u, o, u.pow * 0.6); more--; }
  } else if (u.role === 'trick') {
    cheer(s, u, t, u.pow * 0.85);
    if (t.alive) {
      if (id === 'ula') t.markT = Math.max(t.markT, 150);
      else if (id === 'tibi') { if (t.boss < 0) t.x = Math.min(FIELD.w - 0.6, t.x + 0.4); }
      else if (id === 'lici') { const f = lowestSpark(s); if (f) gain(s, f, 4); }
      else t.slowT = Math.max(t.slowT, steps(t, 1.5));
      if (u.trait && id === 'tibi' && u.moves % 4 === 0) { t.dazeT = Math.max(t.dazeT, steps(t, 1)); cloud(t, 'daze'); }
    }
  } else {
    let k = 1;
    if (u.trait && id === 'tup' && u.moves % 3 === 0) k = 2;
    if (u.trait && id === 'rica' && u.moves === 1) k = 2;
    if (u.trait && id === 'cioc') { k = 1 + 0.06 * Math.min(5, u.stack); u.stack++; }
    cheer(s, u, t, u.pow * k);
  }
  gain(s, u, SPARK.move);
}
function lowestSpark(s: GameState): Unit | null {
  let best: Unit | null = null;
  for (const o of s.units) if (o.side === 0 && o.alive && o.spark < 100 && (!best || o.spark < best.spark)) best = o;
  return best;
}

/** A Grump's move lands: its sulk, and its habit. */
function grumpMove(s: GameState, u: Unit, t: Unit): void {
  u.moves++;
  EVENTS.push({ type: 'move', from: u.id, to: t.id, x: u.x, y: u.y, tx: t.x, ty: t.y, fam: u.fam, role: 'grump' });
  if (t.side === 1) { restore(s, u, t, u.pow * 2.2); return; }
  switch (u.grump) {
    case 'tuna':
      if (u.moves % 3 === 0) { for (const o of s.units) if (o.side === 0 && o.alive && o !== t && dist(o, t) <= 1.7) sulk(s, u, o, u.pow * 0.8); }
      break;
    case 'ploaie': t.slowT = Math.max(t.slowT, 150); cloud(t, 'slow'); break;
    case 'ceata': t.gloomT = Math.max(t.gloomT, 240); cloud(t, 'gloom'); break;
    case 'gheata': if (u.moves % 4 === 0) { t.dazeT = Math.max(t.dazeT, 60); cloud(t, 'daze'); } break;
    case 'vartej': t.x = Math.max(0.6, t.x - 0.9); cloud(t, 'push'); break;
    case 'stea': t.spark = Math.max(0, t.spark - 12); break;
    default:
  }
  sulk(s, u, t, u.pow);
}

/**
 * A told move lands: what it does by its habit, its huff, and, when no shield went up in time, the heart the Grumps
 * take again. A shield that went up while it was told halves all of it.
 */
function landed(s: GameState, u: Unit, ops: readonly Op[], huff: readonly Op[], units: number, heart: number): void {
  const ease = s.cfg.mode === 'endless' ? 1 : EASE[s.cfg.land] ?? 1;
  units *= ease; heart *= ease;
  const soft = u.soft;
  u.soft = 1;
  s.afterAt = s.step;
  // only a shield that went up while the move was told stands against it: the huff blows the older ones away
  if (soft === 1) for (const o of s.units) if (o.side === 0 && o.shield > 0) { o.shield = 0; o.shieldT = 0; }
  run(s, u, ops, soft);
  run(s, u, huff, units * soft);
  if (heart > 0 && soft === 1 && s.status === 'playing') run(s, u, TAKE_HEART, heart);
}

/** A told move that never comes: the Grump was dazzled while it puffed up. */
function hush(s: GameState, u: Unit): void {
  u.tell = 0;
  u.soft = 1;
  if (u.boss >= 0) u.timer = BOSSES[u.boss]!.every;
  EVENTS.push({ type: 'hush', boss: u.boss, grump: u.grump as GrumpId, x: u.x, y: u.y });
}

/** One of the stage's ordinary Grumps begins to tell its big move: the one in sight with the most sulk left. */
function beginBig(s: GameState): void {
  let pick: Unit | null = null;
  let any = false;
  for (const o of s.units) {
    if (o.side !== 1 || !o.alive || o.boss >= 0 || o.grump === 'mini') continue;
    any = true;
    if (o.hideT <= 0 && o.dazeT <= 0 && o.tell === 0 && (!pick || o.hp > pick.hp)) pick = o;
  }
  // (with nobody to tell it the moment is gone; with someone who hides, it waits)
  if (!pick) { if (!any) s.bigs.shift(); return; }
  s.bigs.shift();
  pick.tell = BIG_TELL; pick.tellAt = s.step; pick.soft = 1; pick.act = 0;
  // (a great one only once a stage: the second, in the later lands, is a plain big move)
  pick.great = !!s.cfg.great && !s.greatDone;
  if (pick.great) s.greatDone = true;
  EVENTS.push({ type: 'tell', boss: -1, grump: pick.grump as GrumpId, id: pick.id, pattern: 0, great: pick.great, x: pick.x, y: pick.y });
}

function update(s: GameState, u: Unit): void {
  u.px = u.x; u.py = u.y;
  if (!u.alive) {
    if (u.goneT > 0) { u.goneT--; u.x += 0.025; }
    else if (u.side === 0 && --u.timer <= 0) { u.alive = true; u.hp = u.max * REST_GIVES; u.cd = 30; EVENTS.push({ type: 'wake', slot: u.slot, hero: u.hero as HeroId, x: u.x, y: u.y }); }
    return;
  }
  if (u.shieldT > 0 && --u.shieldT === 0) {
    // a boss that curled up and kept its shield whole bursts into a big sulk
    if (u.boss >= 0 && BOSSES[u.boss]!.curl && u.shield > 0) { EVENTS.push({ type: 'pattern', boss: u.boss, grump: 'boss', pattern: 1, soft: false, heart: false, x: u.x, y: u.y }); run(s, u, [['hit', 'all', 1.9]], 1); s.afterAt = s.step; }
    u.shield = 0;
  }
  if (u.slowT > 0) u.slowT--;
  if (u.gloomT > 0) u.gloomT--;
  if (u.markT > 0) u.markT--;
  if (u.boostT > 0) u.boostT--;
  if (u.hasteT > 0) u.hasteT--;
  if (u.hideT > 0) u.hideT--;
  if (u.trait && u.hero === 'nori' && s.step % 120 === 0 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.02);
  if (u.dazeT > 0) {
    u.dazeT--;
    u.act = 0;
    if (u.tell > 0) hush(s, u);
    return;
  }
  // an ordinary Grump's big move, told: it stands and puffs up, then the move lands
  if (u.tell > 0 && u.boss < 0) {
    if (--u.tell === 0) {
      EVENTS.push({ type: 'pattern', boss: -1, grump: u.grump as GrumpId, pattern: 0, soft: u.soft < 1, heart: u.great && u.soft === 1, x: u.x, y: u.y });
      landed(s, u, bigMove(u.grump as GrumpId), u.great ? GREAT_HUFF : HUFF, u.great ? HUFF_GREAT : HUFF_BIG, u.great ? HEART : 0);
      u.cd = u.pace;
    }
    return;
  }
  // habits that run on a clock of their own
  if (u.grump === 'puf' && --u.timer <= 0) {
    u.timer = 360;
    let n = 2;
    for (const o of s.units) if (n > 0 && o.side === 1 && o.alive && o !== u && dist(o, u) <= 2.6) { o.shield = Math.max(o.shield, u.max * 0.14); o.shieldT = 240; cloud(o, 'shield'); n--; }
  } else if (u.grump === 'umbra' && --u.timer <= 0) { u.timer = 480; u.hideT = 170; }
  else if (u.boss >= 0) {
    const b = BOSSES[u.boss]!;
    if (u.tell > 0) {
      if (--u.tell === 0) {
        const n = u.pattern % b.patterns.length;
        EVENTS.push({ type: 'pattern', boss: u.boss, grump: 'boss', pattern: n, soft: u.soft < 1, heart: !b.mirror && u.soft === 1, x: u.x, y: u.y });
        // (a boss that tells seldom tells a bigger one: its huff and the heart it takes go by the time between two tellings;
        // the one that copies every special takes heart that way already)
        const span = (b.every + Math.max(b.tell, TELL_MIN)) / 600;
        landed(s, u, b.patterns[n]!, GREAT_HUFF, HUFF_BOSS * span, b.mirror ? 0 : HEART_BOSS * span);
        u.pattern++;
        u.timer = b.every;
      }
      return;
    }
    if (--u.timer <= 0) { u.tell = Math.max(b.tell, TELL_MIN); u.tellAt = s.step; u.soft = 1; EVENTS.push({ type: 'tell', boss: u.boss, grump: 'boss', id: u.id, pattern: u.pattern % b.patterns.length, great: true, x: u.x, y: u.y }); return; }
  }

  let t = byId(s, u.target);
  if (u.act > 0) {
    if (--u.act === 0) {
      if (!t || !t.alive || (t.side !== u.side && t.hideT > 0)) { retarget(s, u); t = byId(s, u.target); }
      if (t && t.alive) { if (u.side) grumpMove(s, u, t); else heroMove(s, u, t); }
    }
    return;
  }
  let rate = (u.slowT > 0 ? 0.6 : 1) * (u.hasteT > 0 ? 1.35 : 1);
  // the Echo hurries as its friends dance off
  if (u.grump === 'ecou') rate *= 1 + 0.5 * (s.cheered / Math.max(1, s.total));
  if (u.cd > 0) u.cd -= rate;
  if (!t || !t.alive || (t.side !== u.side && t.hideT > 0) || (s.step + u.id) % 12 === 0) {
    const was = u.target;
    retarget(s, u);
    if (u.target !== was) u.stack = 0;
    t = byId(s, u.target);
  }
  if (!t) return;
  const dx = t.x - u.x;
  const dy = t.y - u.y;
  const d = Math.hypot(dx, dy * LANE_K);
  if (d > u.range) {
    const v = (u.speed * (u.slowT > 0 ? 0.6 : 1) * (u.trait && u.hero === 'rica' ? 1.6 : 1)) / 60;
    const k = Math.min(1, v / Math.max(0.001, d));
    u.x += dx * k;
    // (those who cheer from close keep a little apart in their rows, so two of them are both seen)
    if (Math.abs(dy) > 0.4 || u.range > 2) u.y += dy * k;
    u.x = Math.max(0.5, Math.min(FIELD.w - 0.5, u.x));
  } else if (u.cd <= 0) {
    u.act = WINDUP;
    u.cd = u.pace;
  }
}

/** A mirror (the Mirror Grump, or the boss that mirrors) copies the last special in kind. */
function mirror(s: GameState): void {
  for (const u of s.units) {
    if (u.side !== 1 || !u.alive || !(u.grump === 'oglinda' || (u.boss >= 0 && BOSSES[u.boss]!.mirror))) continue;
    EVENTS.push({ type: 'mirror', x: u.x, y: u.y, kind: s.lastKind });
    if (s.lastKind === 'cheer') run(s, u, [['hit', 'all', 0.6]], 1);
    else if (s.lastKind === 'restore') { for (const o of s.units) if (o.side === 1 && o.alive) restore(s, u, o, o.max * 0.08); }
    else if (s.lastKind === 'shield') { for (const o of s.units) if (o.side === 1 && o.alive) { o.shield = Math.max(o.shield, o.max * 0.1); o.shieldT = 240; cloud(o, 'shield'); } }
    else run(s, u, [['daze', 'near3', 0, 1.5]], 1);
  }
}

/** A press ends the feast (not one that was still meant for a portrait as it began). */
export function skipFeast(s: GameState): void { if (s.feast > 1 && s.feast < (FEAST_STEPS - 18) * s.speed) s.feast = 1; }

function end(s: GameState, status: 'won' | 'lost', cause?: 'rest' | 'clock'): void {
  s.status = status;
  if (status === 'won') {
    s.score += 50 + Math.floor(s.clock / 60) + (s.rested === 0 ? 50 : 0);
    EVENTS.push({ type: 'won' });
  } else { s.cause = cause; EVENTS.push({ type: 'lost', cause: cause! }); }
}

/** Endless: the floor is clear. The team walks on; every fifth floor it rests a little, and whoever sat down gets up. */
function nextFloor(s: GameState): void {
  const cfg = s.cfg;
  s.score += 100 + (heroesUp(s) === s.team.length ? 30 : 0) + Math.min(40, Math.floor(s.clock / 120));
  const pause = s.floor % 5 === 0;
  EVENTS.push({ type: 'floor', floor: s.floor, rest: pause });
  for (const u of s.units) {
    if (u.side) continue;
    if (pause) {
      if (!u.alive) { u.alive = true; u.hp = 0; }
      u.hp = Math.min(u.max, u.hp + u.max * (cfg.rest ?? 0.35));
    }
    u.slowT = u.dazeT = u.gloomT = 0; u.target = -1; u.act = 0;
  }
  s.floor++;
  s.walk = WALK_STEPS;
}

export const heroesUp = (s: GameState): number => { let n = 0; for (const u of s.units) if (u.side === 0 && u.alive) n++; return n; };
export const grumpsUp = (s: GameState): number => { let n = 0; for (const u of s.units) if (u.side === 1 && u.alive) n++; return n; };

export function tick(s: GameState): readonly GameEvent[] {
  EVENTS.length = 0;
  if (s.status !== 'playing' || s.stage !== 'match') return EVENTS;
  if (s.pending.length) { for (const e of s.pending) EVENTS.push(e); s.pending.length = 0; }
  if (s.step === 0) EVENTS.push({ type: 'go' });
  s.step++;
  if (s.feast > 0) {
    // (no time, no points and no harm any more: only the last ones cheered up dance off)
    for (const u of s.units) { u.px = u.x; u.py = u.y; if (u.goneT > 0) { u.goneT--; u.x += 0.025; } }
    if (--s.feast === 0) end(s, 'won');
    return EVENTS;
  }
  s.timeMs += STEP_MS;

  if (s.walk > 0) {
    // between two floors: the heroes walk back to their places, the Grumps that danced off are gone
    for (const u of s.units) {
      u.px = u.x; u.py = u.y;
      if (u.side === 0) { u.x += (u.hx - u.x) * 0.06; u.y += (u.hy - u.y) * 0.06; }
    }
    if (--s.walk === 0) {
      s.units = s.units.filter((u) => u.side === 0);
      s.cfg = { ...s.cfg, boss: Math.floor(s.floor / 5 - 1 + 12) % 12 };
      addRivals(s, floorRivals(s, s.floor), s.cfg.rivalK * Math.pow(s.cfg.climb ?? 1.1, s.floor - 1));
      s.clock = s.cfg.clockSec * 60;
      s.lastAt = -1;
    }
    return EVENTS;
  }

  s.clock--;
  if (s.bigs.length && s.step >= s.bigs[0]!) beginBig(s);
  const n = s.units.length;
  for (let i = 0; i < n; i++) update(s, s.units[i]!);
  if (s.lastAt >= 0 && s.step - s.lastAt === MIRROR_STEPS) mirror(s);
  if (s.auto) {
    // on auto a full meter goes at once, and never at a good moment: while a Grump tells, the shields and dazzles wait for it to pass
    const busy = telling(s) !== null;
    for (let slot = 0; slot < s.team.length; slot++) {
      if ((s.step + slot * 7) % 20 !== 0 || !canRelease(s, slot)) continue;
      const kind = HEROES[byId(s, s.team[slot]!)!.hero as HeroId].kind;
      if (busy && (kind === 'shield' || kind === 'trick')) continue;
      release(s, slot, true);
    }
  }

  if (grumpsUp(s) === 0) {
    if (s.cfg.mode === 'endless') nextFloor(s); else { s.feast = FEAST_STEPS * s.speed; EVENTS.push({ type: 'clear' }); }
  } else if (heroesUp(s) === 0) end(s, 'lost', 'rest');
  else if (s.clock <= 0) end(s, 'lost', 'clock');
  return EVENTS;
}

/** The rivals' power in one number, as the start panel shows it beside the team's. */
export function rivalPower(cfg: Pick<GameConfig, 'rivals' | 'rivalK' | 'boss'>): number {
  let sum = 0;
  for (const r of cfg.rivals ?? []) {
    const d = GRUMPS[r.kind];
    const b = r.kind === 'boss' ? BOSSES[cfg.boss] ?? BOSSES[0]! : null;
    sum += Math.sqrt((d.hp * (b ? b.hp : 1) * d.pow * (b ? b.pow : 1) * 60) / d.pace) * cfg.rivalK;
  }
  return Math.round(sum);
}
