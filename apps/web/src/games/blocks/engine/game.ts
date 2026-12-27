import { rand, randInt, type HasRng } from '../../kit/rng';
import type { BoostKind } from '../../kit/types';
import { FULL, N, bits, fits, fitsAnywhere, fullBeds, pick, put, sow, sunAt } from './plot';
import { BY_TIER, CAN, DOT, shapeAt as shapeOf } from './shapes';
import { FREE, SUN, TIERS, TRAY, WEED, type BlocksEvent, type GameConfig, type GameState, type Mix, type Picked, type Shape, type Tier } from './types';

/**
 * Patches („Peticele”, D-164): the rules. A run is its seed and the patches planted, nothing else: `place` is the one
 * move there is, and `advance` only counts the time. No DOM, no clock, no `Math.random`.
 */

/** The time one step of the loop counts (the game has no physics; the step keeps the run's clock and paces the bot). */
export const STEP_MS = 1000 / 60;

/** A point for every cell planted: next to nothing beside a pick, so the score tells how well the beds were picked and not how long the run was. */
export const PLANT_POINTS = 1;
/** A pick of one bed; two beds at once are worth three of these, three six, four ten (`pickPoints`). */
export const BED_POINTS = 100;
/** A chain lasts while picks follow one another with fewer than this many patches planted between them. */
export const CHAIN_GAP = 3;
/** The chain's step that pays the most (it goes on counting past it). */
export const CHAIN_TOP = 5;
/** A pick that leaves the whole plot bare. */
export const SWEEP_POINTS = 300;
/** The watering can: for each cell it frees. */
export const WATER_POINTS = 5;
/** Endless: beds picked until the first dewdrop, and until the next once one was taken. */
export const DEW = { first: 4, next: 8 } as const;

/** What a pick of `beds` beds pays as step `chain` of a chain: half as much again for every step after the first. */
export function pickPoints(beds: number, chain: number): number {
  const base = (BED_POINTS * beds * (beds + 1)) / 2;
  return (base * (1 + Math.min(Math.max(1, chain), CHAIN_TOP))) / 2;
}

/* ---------- the deal ---------- */

/** The mix the dealer uses for deal number `deals`: the run's own, moving to its late one over `rampDeals` deals (endless). */
export function mixAt(cfg: GameConfig, deals: number): Mix {
  if (!cfg.mixLate || cfg.rampDeals <= 0) return cfg.mix;
  const t = Math.min(1, deals / cfg.rampDeals);
  const out: Mix = {};
  for (const tier of TIERS) {
    const w = (cfg.mix[tier] ?? 0) * (1 - t) + (cfg.mixLate[tier] ?? 0) * t;
    if (w > 0) out[tier] = w;
  }
  return out;
}

/** One patch by the mix: a tier by its weight, then one of the tier's families, then one of the family's patches. */
function draw(rng: HasRng, mix: Mix): number {
  let total = 0;
  for (const tier of TIERS) total += mix[tier] ?? 0;
  let at = rand(rng) * total;
  let tier: Tier = 'tiny';
  for (const t of TIERS) {
    const w = mix[t] ?? 0;
    if (w <= 0) continue;
    tier = t;
    if (at < w) break;
    at -= w;
  }
  const families = BY_TIER[tier];
  const family = families[randInt(rng, families.length)]!;
  return family[randInt(rng, family.length)]!;
}

const NONE: readonly number[] = new Array<number>(N).fill(0);

/** How many beds one patch has to complete by itself for a sunflower to grow where it lay, on the plot as it is (0: none grows here). */
export const sunNeeds = (s: Pick<GameState, 'cfg' | 'suns' | 'bare'>): number => (!s.cfg.sun ? 0 : s.cfg.sunAfter && s.bare >= s.cfg.sunAfter ? 1 : 2);

/** What `shape`, just laid on (`x`, `y`), brings to the ground `rows` (which it changes): the beds picked, those the patch completed itself, and the sunflowers that stand afterwards. The one place this is said, for the game, the dealer, the bot and the hint. `needs`: as `sunNeeds` (a gift, for one bed, only while none stands). */
export function bloomed(rows: number[], suns: readonly number[], shape: Shape, x: number, y: number, needs: number): { by: number; all: number; suns: readonly number[]; grown: number } {
  const by = fullBeds(rows);
  if (!by) return { by, all: 0, suns, grown: -1 };
  const all = sow(rows, suns, by);
  pick(rows, all);
  const left = suns.slice();
  pick(left, all);
  const grown = needs ? sunAt(shape, x, y, by, needs < 2 && suns.some((r) => r) ? 2 : needs) : -1;
  if (grown >= 0) { const bit = 1 << (grown % N); rows[(grown / N) | 0]! |= bit; left[(grown / N) | 0]! |= bit; }
  return { by, all, suns: left, grown };
}

/**
 * Whether the patches `shapes` can all be planted on `rows`, one after another in some order, picking the beds each
 * completes on the way. The dealer asks this of every deal before it hands it out (the largest patch is tried first:
 * it is the one that decides).
 */
export function plantable(rows: readonly number[], shapes: readonly number[], used = 0, suns: readonly number[] = NONE, needs = 0): boolean {
  if (used === (1 << shapes.length) - 1) return true;
  let tried = 0;
  for (;;) {
    // the largest patch not yet planted, and each shape once (two patches alike need no second try)
    let i = -1;
    for (let c = 0; c < shapes.length; c++) {
      if ((used | tried) & (1 << c)) continue;
      if (i < 0 || shapeOf(shapes[c]!).size > shapeOf(shapes[i]!).size) i = c;
    }
    if (i < 0) return false;
    for (let c = 0; c < shapes.length; c++) if (shapes[c] === shapes[i]) tried |= 1 << c;
    const shape = shapeOf(shapes[i]!);
    for (let y = 0; y + shape.h <= N; y++) for (let x = 0; x + shape.w <= N; x++) {
      if (!fits(rows, shape, x, y)) continue;
      const next = rows.slice();
      put(next, shape, x, y);
      const left = bloomed(next, suns, shape, x, y, needs).suns;
      if (plantable(next, shapes, used | (1 << i), left, needs)) return true;
    }
  }
}

/** The smallest tier a mix deals from. */
const smallest = (mix: Mix): Tier => TIERS.find((t) => (mix[t] ?? 0) > 0) ?? 'tiny';

/**
 * Hands out the next patches (three, or what is left of the level's budget). A deal is never one that cannot be
 * planted: the dealer draws by the mix and keeps the first draw whose patches can all go down on the plot as it is, in
 * some order; after ten draws it draws from the mix's smallest patches, then from the smallest there are, and at the
 * very last hands out single seedlings, which fit wherever any ground is free (and a plot with no free ground cannot
 * be: its beds would all have been picked). So a run ends only by the patches the child has planted, never by the deal.
 *
 * Each deal draws from a stream of its own, seeded by the run's seed and the deal's number, so a level offers the same
 * patches in the same order on every try while they can be planted.
 */
function deal(s: GameState): void {
  // (the can earned takes the last place; it is a gift, not one of the level's counted patches)
  const can = s.cans > 0;
  if (can) s.cans--;
  const room = can ? TRAY - 1 : TRAY;
  const count = s.cfg.budget ? Math.min(room, s.cfg.budget - s.dealt) : room;
  const stream: HasRng = { rng: (s.cfg.seed + Math.imul(s.deals + 1, 0x9e3779b1)) | 0 };
  rand(stream);
  const mix = mixAt(s.cfg, s.deals);
  const hand: number[] = [];
  const tryMix = (m: Mix, tries: number): boolean => {
    for (let t = 0; t < tries; t++) {
      hand.length = 0;
      for (let i = 0; i < count; i++) hand.push(draw(stream, m));
      if (plantable(s.rows, hand, 0, s.suns, sunNeeds(s))) return true;
    }
    return false;
  };
  if (!tryMix(mix, 10) && !tryMix({ [smallest(mix)]: 1 }, 10) && !tryMix({ tiny: 1 }, 10)) {
    hand.length = 0;
    for (let i = 0; i < count; i++) hand.push(DOT);
  }
  for (let i = 0; i < TRAY; i++) s.tray[i] = i < count ? { shape: hand[i]!, id: s.dealt + i + 1 } : null;
  if (can) s.tray[TRAY - 1] = { shape: CAN, id: -1000 - s.deals };
  s.dealt += count;
  s.deals++;
}

/* ---------- a run ---------- */

export function createGame(cfg: GameConfig): GameState {
  const cells = cfg.plot.length === N * N ? cfg.plot.slice() : new Array<number>(N * N).fill(FREE);
  const s: GameState = {
    cfg, status: 'playing', cause: null, rng: cfg.seed | 0, tick: 0, timeMs: 0,
    cells, rows: new Array<number>(N).fill(0), suns: new Array<number>(N).fill(0), tray: [null, null, null],
    dealt: 0, deals: 0, placed: 0, score: 0, beds: 0, weedsAtStart: 0, weedsLeft: 0,
    chain: 0, idle: 0, maxChain: 0, bestPick: 0, grown: 0, turned: 0, bare: 0, sweeps: 0, rescues: { seedling: 0, clearing: 0 },
    dew: cfg.dew ? cfg.dew[1] * N + cfg.dew[0] : -1, dewIn: DEW.first, cans: 0, watered: 0,
  };
  // weeds by the seed (endless): never more than three in a row or a column, so no bed starts nearly lost to them
  for (let left = cfg.weeds, guard = 0; left > 0 && guard < 400; guard++) {
    const at = randInt(s, N * N);
    if (cells[at] !== FREE) continue;
    const x = at % N;
    const y = (at - x) / N;
    let inRow = 0;
    let inCol = 0;
    for (let i = 0; i < N; i++) { if (cells[y * N + i] === WEED) inRow++; if (cells[i * N + x] === WEED) inCol++; }
    if (inRow >= 3 || inCol >= 3) continue;
    cells[at] = WEED;
    left--;
  }
  // a sunflower to begin with (endless), off the edges, where both its beds are worth filling
  for (let left = cfg.stands ?? 0, guard = 0; left > 0 && guard < 400; guard++) {
    const i = (1 + randInt(s, N - 2)) * N + 1 + randInt(s, N - 2);
    if (cells[i] !== FREE) continue;
    cells[i] = SUN;
    left--;
  }
  for (let i = 0; i < N * N; i++) {
    if (cells[i] === FREE) continue;
    s.rows[(i / N) | 0]! |= 1 << (i % N);
    if (cells[i] === WEED) s.weedsAtStart++;
    if (cells[i] === SUN) s.suns[(i / N) | 0]! |= 1 << (i % N);
  }
  s.weedsLeft = s.weedsAtStart;
  deal(s);
  return s;
}

/** A step of the run's clock. */
export function advance(s: GameState): void {
  if (s.status !== 'playing') return;
  s.tick++;
  s.timeMs += STEP_MS;
}

/** Whether the patch in `slot` can be planted with its top left corner on (`x`, `y`). */
export function canPlace(s: GameState, slot: number, x: number, y: number): boolean {
  const patch = s.tray[slot];
  return !!patch && s.status === 'playing' && fits(s.rows, shapeOf(patch.shape), x, y);
}

/** Whether the patch in `slot` fits anywhere on the plot as it is. */
export function fitsSomewhere(s: GameState, slot: number): boolean {
  const patch = s.tray[slot];
  return !!patch && fitsAnywhere(s.rows, shapeOf(patch.shape));
}

/** The patches still to plant where a level counts them (the tray's and those not dealt yet), or null where it does not. */
export const patchesLeft = (s: GameState): number | null =>
  s.cfg.budget ? s.cfg.budget - s.dealt + s.tray.filter((p) => p !== null && p.shape !== CAN).length : null;

/** Whether the level's goal is met. */
export function goalMet(s: GameState): boolean {
  const g = s.cfg.goal;
  if (!g) return false;
  switch (g.kind) {
    case 'beds': return s.beds >= g.count;
    case 'weeds': return s.weedsAtStart > 0 && s.weedsLeft === 0;
    case 'score': return s.score >= g.score;
  }
}

/**
 * Plants the patch in `slot` with its top left corner on (`x`, `y`): the one move of the game. Nothing happens (and
 * nothing is reported) where it does not fit. Beds it completes are picked at once; the tray is dealt again when it is
 * empty; and the run ends when the goal is met, when the patches run out, or when nothing offered fits any more.
 */
export function place(s: GameState, slot: number, x: number, y: number): BlocksEvent[] {
  if (!canPlace(s, slot, x, y)) return [];
  const events: BlocksEvent[] = [];
  const shape = shapeOf(s.tray[slot]!.shape);
  if (shape.index === CAN) return water(s, slot, x, y);
  put(s.rows, shape, x, y);
  for (const [cx, cy] of shape.cells) s.cells[(y + cy) * N + x + cx] = shape.kind;
  s.tray[slot] = null;
  s.placed++;
  const planted = shape.size * PLANT_POINTS;
  s.score += planted;
  events.push({ type: 'plant', slot, shape: shape.index, x, y, points: planted });

  const mask = fullBeds(s.rows);
  if (mask) {
    const needs = sunNeeds(s);
    harvest(s, mask, events);
    const at = needs ? sunAt(shape, x, y, mask, needs) : -1;
    if (at >= 0) {
      const gx = at % N;
      const gy = (at / N) | 0;
      s.cells[at] = SUN;
      s.rows[gy]! |= 1 << gx;
      s.suns[gy]! |= 1 << gx;
      s.grown++;
      s.bare = 0;
      events.push({ type: 'sun', x: gx, y: gy });
    }
  } else {
    s.idle++;
    if (s.chain > 0 && s.idle >= CHAIN_GAP) { s.chain = 0; events.push({ type: 'chainEnd' }); }
  }

  return goOn(s, events);
}

/** Picks the beds `mask` (full, by the patch just laid or by the can's water), and all that the sunflowers in them sow. */
function harvest(s: GameState, mask: number, events: BlocksEvent[], waves: number[] = []): void {
  const all = sow(s.rows, s.suns, mask, waves);
  const rowMask = all & FULL;
  const colMask = all >> N;
  const cells: Picked[] = [];
  let weeds = 0;
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    if (!(rowMask & (1 << cy)) && !(colMask & (1 << cx))) continue;
    const i = cy * N + cx;
    if (s.cells[i] === WEED) weeds++;
    if (s.cells[i] === SUN) s.turned++;
    cells.push({ x: cx, y: cy, cell: s.cells[i]! });
    s.cells[i] = FREE;
  }
  pick(s.rows, all);
  const stood = s.suns.some((r) => r);
  pick(s.suns, all);
  const beds = bits(all);
  s.beds += beds;
  s.bare = stood ? 0 : s.bare + beds;
  s.weedsLeft -= weeds;
  s.chain++;
  s.idle = 0;
  s.maxChain = Math.max(s.maxChain, s.chain);
  s.bestPick = Math.max(s.bestPick, beds);
  const points = pickPoints(beds, s.chain);
  s.score += points;
  events.push({ type: 'pick', rows: rowMask, cols: colMask, beds, cells, points, chain: s.chain, weeds, waves });
  s.dewIn -= beds;
  if (s.dew >= 0 && (rowMask & (1 << ((s.dew / N) | 0)) || colMask & (1 << (s.dew % N)))) {
    events.push({ type: 'dewPicked', x: s.dew % N, y: (s.dew / N) | 0 });
    s.dew = -1;
    s.dewIn = DEW.next;
    s.cans++;
  } else if (!s.cfg.goal && s.dew < 0 && s.dewIn <= 0) {
    s.dew = randInt(s, N * N);
    events.push({ type: 'dew', x: s.dew % N, y: (s.dew / N) | 0 });
  }
  // (bare but for its sunflowers is bare)
  if (s.rows.every((r, i) => r === s.suns[i])) {
    s.sweeps++;
    s.score += SWEEP_POINTS;
    events.push({ type: 'sweep', points: SWEEP_POINTS });
  }
}

/** What the patch `shape` on (`x`, `y`), where it fits, would bring, for the picture before it is let go: the beds it completes itself, all that would bloom, and where a sunflower would grow (-1: nowhere). */
export function reachOf(s: GameState, shape: Shape, x: number, y: number): { by: number; all: number; sun: number } {
  const beds = shape.index === CAN ? drunk(s.suns, x, y) : 0;
  const rows = withSown(s.rows, beds);
  if (shape.index !== CAN) put(rows, shape, x, y);
  const by = beds || shape.index !== CAN ? fullBeds(rows) : 0;
  return { by: shape.index === CAN ? 0 : by, all: sow(rows, s.suns, by), sun: sunNeeds(s) && shape.index !== CAN ? sunAt(shape, x, y, by, sunNeeds(s)) : -1 };
}

/** The beds of the sunflowers on the nine cells from (`x`, `y`), as bits: what they sow when the can is poured there. */
export function drunk(suns: readonly number[], x: number, y: number): number {
  let beds = 0;
  for (let cy = y; cy < y + 3; cy++) { const here = suns[cy]! & (7 << x); if (here) beds |= (1 << cy) | (here << N); }
  return beds;
}

/** Both beds of the sunflower on cell `i`, as bits; the ground with the beds `beds` sown; and all that is then in bloom. */
const sunBeds = (i: number): number => (1 << ((i / N) | 0)) | (1 << (N + (i % N)));
const withSown = (rows: readonly number[], beds: number): number[] => rows.map((r, y) => (beds & (1 << y) ? FULL : r | (beds >> N)));
const sowAll = (s: GameState, beds: number): number => { const rows = withSown(s.rows, beds); return sow(rows, s.suns, fullBeds(rows)); };

/** Sunflowers sow the beds `beds` with no bed of theirs picked: watered, or come to help. */
function sowFrom(s: GameState, beds: number, events: BlocksEvent[]): void {
  s.rows = withSown(s.rows, beds);
  harvest(s, fullBeds(s.rows), events, [0]);
}

/** The watering can poured with its top left corner on (`x`, `y`): what stands on the nine cells is free ground again, weeds too. No bed is picked, and the chain is as it was; but a sunflower that drinks turns all the way round and sows both its beds. */
function water(s: GameState, slot: number, x: number, y: number): BlocksEvent[] {
  const sown: BlocksEvent[] = [];
  const beds = drunk(s.suns, x, y);
  if (beds) sowFrom(s, beds, sown);
  const cells: Picked[] = [];
  let weeds = 0;
  for (let cy = y; cy < y + 3; cy++) for (let cx = x; cx < x + 3; cx++) {
    const i = cy * N + cx;
    if (s.cells[i] === FREE) continue;
    if (s.cells[i] === WEED) weeds++;
    cells.push({ x: cx, y: cy, cell: s.cells[i]! });
    s.cells[i] = FREE;
    s.rows[cy]! &= ~(1 << cx);
  }
  s.tray[slot] = null;
  s.weedsLeft -= weeds;
  s.watered++;
  const points = cells.length * WATER_POINTS;
  s.score += points;
  return goOn(s, [{ type: 'water', x, y, cells, points, weeds }, ...sown]);
}

/** After a move: the goal, the next deal, and whether anything offered fits. */
function goOn(s: GameState, events: BlocksEvent[]): BlocksEvent[] {
  if (goalMet(s)) return win(s, events);
  if (s.tray.every((p) => p === null)) {
    if (s.cfg.budget && s.dealt >= s.cfg.budget && !s.cans) return lose(s, 'budget', events);
    deal(s);
    events.push({ type: 'deal' });
  }
  while (!s.tray.some((p, i) => p !== null && fitsSomewhere(s, i))) {
    if (!rescue(s, events)) return lose(s, 'stuck', events);
    // the row cleared may have held the last of the weeds
    if (goalMet(s)) return win(s, events);
  }
  return events;
}

/** Peticele's boosts (D-174): a seedling, or a row cleared, the first time nothing fits. */
export const BOOSTS: readonly BoostKind[] = ['seedling', 'clearing'];

/** A run's boosts, before its first patch (D-174): each is a rescue held until the first time nothing offered fits. */
export function applyBoosts(s: GameState, boosts: readonly BoostKind[]): void {
  if (boosts.includes('seedling')) s.rescues.seedling = 1;
  if (boosts.includes('clearing')) s.rescues.clearing = 1;
}

/**
 * The hand after losing (D-206), a step more after each loss: a seedling, then a row cleared as well, then a second row.
 * (With one of each at most, the third step of help was the second over again on a level that counts no patches.)
 */
export function applyHelp(s: GameState, help: number): void {
  s.rescues.seedling = help > 0 ? 1 : 0;
  s.rescues.clearing = Math.max(0, help - 1);
}

/**
 * Nothing offered fits. A sunflower that stands helps first (D-283): it turns by itself, all the way round, and sows both
 * its beds (the one that brings the most, if there are several). Then a rescue held, if there is one (D-174). The seedling
 * first, which is the smaller help: a single cell in an empty place of the tray (in place of the largest patch where none
 * is empty), and it fits wherever any ground is free. Then the clearing: the row with the most planted on it is cleared,
 * for no points, its weeds pulled with the rest. Returns false when no rescue is left.
 */
function rescue(s: GameState, events: BlocksEvent[]): boolean {
  if (s.suns.some((r) => r)) {
    let best = 0;
    let at = 0;
    for (let i = 0; i < N * N; i++) {
      if (s.cells[i] !== SUN) continue;
      const beds = bits(sowAll(s, sunBeds(i)));
      if (beds > best) { best = beds; at = i; }
    }
    if (best) {
      events.push({ type: 'rescue', kind: 'sun', x: at % N, y: (at / N) | 0 });
      sowFrom(s, sunBeds(at), events);
      return true;
    }
  }
  if (s.rescues.seedling > 0 && s.rows.some((r) => r !== FULL)) {
    s.rescues.seedling--;
    let slot = s.tray.indexOf(null);
    if (slot < 0) {
      slot = 0;
      for (let i = 1; i < TRAY; i++) if (shapeOf(s.tray[i]!.shape).size > shapeOf(s.tray[slot]!.shape).size) slot = i;
    }
    // (a gift: it is not one of the level's counted patches, so its id is not one of theirs)
    s.tray[slot] = { shape: DOT, id: -s.placed };
    events.push({ type: 'rescue', kind: 'seedling', slot });
    return true;
  }
  if (s.rescues.clearing > 0) {
    s.rescues.clearing--;
    let row = 0;
    for (let y = 1; y < N; y++) if (bits(s.rows[y]!) > bits(s.rows[row]!)) row = y;
    const cells: Picked[] = [];
    let weeds = 0;
    for (let x = 0; x < N; x++) {
      const i = row * N + x;
      if (s.cells[i] === FREE) continue;
      if (s.cells[i] === WEED) weeds++;
      cells.push({ x, y: row, cell: s.cells[i]! });
      s.cells[i] = FREE;
    }
    s.rows[row] = 0;
    s.weedsLeft -= weeds;
    events.push({ type: 'rescue', kind: 'clearing', row, cells, weeds });
    return true;
  }
  return false;
}

function win(s: GameState, events: BlocksEvent[]): BlocksEvent[] {
  s.status = 'won';
  events.push({ type: 'win' });
  return events;
}

function lose(s: GameState, cause: 'stuck' | 'budget', events: BlocksEvent[]): BlocksEvent[] {
  s.status = 'lost';
  s.cause = cause;
  events.push({ type: 'lose', cause });
  return events;
}
