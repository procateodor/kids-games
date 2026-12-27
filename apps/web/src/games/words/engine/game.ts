import { rand, randInt } from '../../kit/rng';
import { layBoard, whole } from './board';
import { plain, type Lexicon } from './lexicon';
import { SLEEP, copyOf, fall, near, neighbours } from './pile';
import { meant, rudeIn, tryLetters, wayFor, wordsIn, type Net } from './search';
import { JOKER, type GameConfig, type GameEvent, type GameState, type Round, type Slot, type Stone } from './types';

/**
 * Words from letters (pure and seeded). Two tables share one gesture: a line drawn through letters, or the letters one
 * by one. In a level's rounds the letters lie in a clearing and a word flies to its places on a board; in the crate (a
 * round of some levels, and the endless game) they are a heap, a word is made of neighbours, it pops out and the rest falls.
 */
export const STEP_MS = 1000 / 60;
/** Steps between two letters of a word that leaves, and a letter's flight to its place. */
export const HOP = 4;
export const FLY = 25;
/** Between two stones that pop, and two that drop in. */
export const POP = 5;
const DROP = 4;
/** From a feast's last word to its picture: the word has its moment first. */
const FEAST = 50;
/** Steps from a full board to the next: the last picture has come out of its card and gone back. */
const BETWEEN = 92;
/** After this many tries in a row that found nothing a friend helps at once. */
const HELP_AFTER = 2;
/** A level's points for a letter, on the board and for the jar; the crate's for a whole word by its length. */
export const POINTS = { board: 10, jar: 5, crate: [0, 0, 0, 30, 60, 100, 150, 210, 280, 360] } as const;
/** Endless: after so many words, each found with no empty try before it, a ladybird comes with the next stones (one at a time). */
export const JOKER_EVERY = 6;
/** Endless: a friend holds up a picture after so many words, the first time and then; found, it brings letters for the sack and its word counts twice. */
export const WISH = { first: 4, every: 7, letters: 5 } as const;
const NONE: readonly GameEvent[] = [];

/** The lexicon a run is played with stands beside the state, not in it: it is large and never changes. */
const books = new WeakMap<GameState, Lexicon>();
export const bookOf = (s: GameState): Lexicon => books.get(s)!;

export function createGame(cfg: GameConfig, lex: Lexicon): GameState {
  const s: GameState = {
    cfg, status: 'playing', rng: cfg.seed | 0, step: 0, timeMs: 0, score: 0, stones: [], path: [], cells: [], slots: [], flights: [], jar: [], words: 0, longest: '', tried: new Set(),
    leaves: cfg.leaves, misses: 0, missRow: 0, asked: 0, eyed: undefined, quiet: 0, hint: null, w: 5.4, sack: 0, popped: [], coming: [], rest: 0, lying: null, nextId: 0, goldDue: 0, endAt: 0, plan: null, swift: false, events: [],
    clean: 0, jokerDue: 0, jokers: 0, wish: null, wishAt: WISH.first, wished: [],
    round: 0, got: 0, list: [], crate: null, typed: '', stirs: 0, aided: false,
  };
  books.set(s, lex);
  if (cfg.crate) { s.crate = cfg.crate; openCrate(s); } else lay(s, 0);
  return s;
}
export const roundOf = (s: GameState): Round | undefined => s.cfg.rounds[s.round];

/** Lays a level's round on the table. The leaves, the jar and the score go on. */
function lay(s: GameState, n: number): void {
  const r = s.cfg.rounds[n]!;
  Object.assign(s, { round: n, eyed: undefined, got: 0, list: [], path: [], typed: '', flights: [], hint: null, quiet: 0, stones: [], popped: [], coming: [], lying: null, plan: null, rest: 0, stirs: 0, goldDue: 0, endAt: 0, aided: false });
  const { cells, slots } = layBoard(r);
  s.cells = cells; s.slots = slots;
  s.crate = r.kind === 'crate' ? { stones: r.stones!, sack: r.sack!, back: [0], miss: 0, aim: r.aim } : null;
  if (s.crate) { openCrate(s); return; }
  const seats = r.letters.map((_, i) => i);
  for (let i = seats.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [seats[i], seats[j]] = [seats[j]!, seats[i]!]; }
  r.letters.forEach((ch, i) => { const a = stoneOf(s, ch, seats[i]!); a.gold = i === r.gold; s.stones.push(a); });
  // (lying in the word's own order it would be read, not found)
  if (r.put.length && spelt(s, bySeat(s)) === whole(r.put[0]![0])) turn(s);
  slots.forEach((q, i) => {
    // a word that is there from the start: the one a mirror stands beside, the foot of a ladder
    if (r.kind === 'mirror' ? !(i % 2) : r.kind === 'ladder' && !i) { q.got = true; for (const c of q.cells) cells[c]!.open = true; return; }
    if (r.kind === 'gap') { const raw = [...r.put[i]![0]]; q.cells.forEach((c, k) => { cells[c]!.open = raw[k] === raw[k]!.toLowerCase(); }); return; }
    if (r.kind === 'cross') for (let k = 0; k < Math.min(s.cfg.given, q.cells.length - 1); k++) cells[q.cells[k]!]!.open = true;
  });
}
function openCrate(s: GameState): void {
  const c = s.crate!;
  s.sack = c.sack;
  for (let i = 0; i < c.stones; i++) s.coming.push({ stone: dropped(s, i, c.stones), at: s.step + 6 + i * DROP });
  // the golden ones lie in the middle of the heap, neither on the floor nor on top
  if (c.aim === 'gold') { const n = roundOf(s)!.need; for (let i = 0; i < n; i++) s.coming[Math.floor(c.stones * (0.3 + (0.45 * (i + rand(s) * 0.8)) / n))]!.stone.gold = true; }
  for (let i = 0; i < (roundOf(s)?.jokers ?? 0); i++) s.coming[Math.floor(c.stones * (0.55 + i * 0.2))]!.stone.ch = JOKER;
  lookAhead(s, 5);
  decide(s, true);
}

/** How much a round asks for: places' words still to find, words, golden letters or stones out of the crate. */
export function asks(r: Round): number {
  if (r.kind === 'crate' && r.aim === 'low') return r.stones! - r.need;
  if (r.need) return r.need;
  return r.kind === 'mirror' ? r.put.length / 2 : r.kind === 'ladder' ? r.put.length - 1 : r.put.length;
}
/** How much of the round on the table is done. */
export const doneOf = (s: GameState): number => { const r = roundOf(s)!; return r.need ? Math.min(s.got, asks(r)) : s.slots.filter((q) => q.got).length - (r.put.length - asks(r)); };

/** The word whose turn it is, where they come one after another. */
export function turnOf(s: GameState): number {
  const kind = roundOf(s)?.kind;
  return kind === 'gap' || kind === 'ladder' ? s.slots.findIndex((q, i) => !q.got && !s.flights.some((f) => f.slot === i)) : -1;
}
const stoneOf = (s: GameState, ch: string, seat: number): Stone => ({ id: s.nextId++, ch, gold: false, seat, x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, r: 0.5 });
const bySeat = (s: GameState): number[] => s.stones.slice().sort((a, b) => a.seat - b.seat).map((a) => a.id);
const turn = (s: GameState): void => { for (const a of s.stones) a.seat = (a.seat + 1) % s.stones.length; const [a, b] = s.stones; if (a && b && s.stones.length > 2) [a.seat, b.seat] = [b.seat, a.seat]; };

export const stoneById = (s: GameState, id: number): Stone | undefined => s.stones.find((a) => a.id === id);
export const spelt = (s: GameState, ids: readonly number[]): string => ids.map((id) => stoneById(s, id)?.ch ?? '').join('');

/* ---------------- the line ---------------- */

/** Whether a stone can be the line's next one. */
export function joins(s: GameState, id: number): boolean {
  if (s.path.includes(id)) return false;
  const a = stoneById(s, id);
  if (!a || s.popped.some((p) => p.id === id)) return false;
  const last = s.path.length ? stoneById(s, s.path[s.path.length - 1]!) : null;
  return !last || !s.crate || near(last, a);
}

/** The finger comes to a stone: it joins the line, or the line goes back when it is the one before the last. */
export function reach(s: GameState, id: number): boolean {
  if (s.status !== 'playing' || s.endAt < 0) return false;
  const n = s.path.length;
  if (n && s.path[n - 1] === id) return false;
  if (n > 1 && s.path[n - 2] === id) { back(s); return true; }
  if (!joins(s, id)) return false;
  s.path.push(id);
  s.quiet = 0;
  s.typed = '';
  if (s.hint && s.path.some((p, i) => s.hint!.ids[i] !== p)) s.hint = null;
  s.events.push({ type: 'pick', id, n: n + 1 });
  // (one letter is all that lacks)
  if (roundOf(s)?.kind === 'gap') submit(s);
  return true;
}

/** One stone tapped by itself: it joins; the last one again says the word is ready; an earlier one takes the line back to it. */
export function tap(s: GameState, id: number): void {
  if (s.status !== 'playing') return;
  const at = s.path.indexOf(id);
  if (at >= 0 && at === s.path.length - 1) { if (at) submit(s); else back(s); return; }
  if (at >= 0) { s.path.length = at + 1; s.typed = ''; s.events.push({ type: 'back', n: s.path.length }); return; }
  if (!reach(s, id) && stoneById(s, id)) s.events.push({ type: 'far', id });
}

export function back(s: GameState): void {
  if (!s.path.length) return;
  s.path.pop();
  s.quiet = 0;
  s.typed = '';
  s.events.push({ type: 'back', n: s.path.length });
}
export function clear(s: GameState): void { if (s.path.length) { s.path = []; s.typed = ''; s.events.push({ type: 'back', n: 0 }); } }

const netOf = (s: GameState): Net => ({ ch: s.stones.map((a) => a.ch), next: s.crate ? neighbours(s.stones) : s.stones.map((_, i) => s.stones.map((__, j) => j).filter((j) => j !== i)) });

/** A letter typed on a keyboard: the line becomes a way through the letters that spells what was typed so far. A plain letter stands for one with a mark where that is the only one that fits; a syllable is there from its first letter. */
export function type(s: GameState, ch: string): boolean {
  if (s.status !== 'playing' || s.endAt < 0) return false;
  const want = (s.typed || spelt(s, s.path)) + ch;
  const net = netOf(s);
  const leaving = new Set(s.popped.map((p) => p.id));
  s.stones.forEach((a, i) => { if (leaving.has(a.id)) net.ch[i] = ''; });
  // (a ladybird only where no letter will do)
  const same = (a: string, b: string) => a === b; const alike = (a: string, b: string) => same(a, b) || plain(b) === a;
  const way = wayFor(net, want, same, true) ?? wayFor(net, want, alike, true) ?? wayFor(net, want, (a, b) => b === JOKER || same(a, b), true) ?? wayFor(net, want, (a, b) => b === JOKER || alike(a, b), true);
  if (!way) return false;
  s.path = way.map((i) => s.stones[i]!.id);
  s.typed = want;
  s.quiet = 0;
  if (s.hint && s.path.some((p, i) => s.hint!.ids[i] !== p)) s.hint = null;
  s.events.push({ type: 'pick', id: s.path[s.path.length - 1]!, n: s.path.length });
  if (roundOf(s)?.kind === 'gap') submit(s);
  return true;
}

/** The line is let go: what does it say? */
export function submit(s: GameState): void {
  if (s.status !== 'playing' || !s.path.length) return;
  const ids = s.path; const { typed } = s;
  s.path = [];
  s.typed = '';
  s.quiet = 0;
  const kind = roundOf(s)?.kind;
  if (kind === 'gap') { inGap(s, ids); return; }
  if (ids.length < 2) { s.events.push({ type: 'back', n: 0 }); return; }
  const birds = s.jokers;
  const word = says(s, ids, typed);
  const gold = ids.some((id) => stoneById(s, id)?.gold);
  if (s.crate) inCrate(s, word, ids, gold, s.jokers > birds); else if (kind === 'free') onList(s, word, ids, gold); else onBoard(s, word, ids, gold);
}

/** What the line says. With a ladybird in it: the word that was typed, or else the one it helps to make; the stone shows that letter then. */
function says(s: GameState, ids: readonly number[], typed: string): string {
  const own = spelt(s, ids);
  if (ids.length < 3 || !own.includes(JOKER)) return own;
  const word = typed.length === ids.length && bookOf(s).has(typed) ? typed : meant(bookOf(s), ids.map((id) => stoneById(s, id)!.ch), (w) => !!s.cfg.family?.has(w));
  if (!word) return own;
  ids.forEach((id, i) => {
    const a = stoneById(s, id)!;
    if (a.ch !== JOKER) return;
    a.ch = word[i]!;
    s.jokers++;
    s.events.push({ type: 'became', id, ch: a.ch });
  });
  return word;
}

const regrow = (s: GameState): void => { s.leaves = Math.min(s.cfg.leaves, s.leaves + 1); };
function found(s: GameState, word: string): void {
  s.words++;
  s.missRow = 0;
  s.aided = false;
  s.hint = null;
  if (word.length > s.longest.length) s.longest = word;
  if (s.cfg.grow === 'word') regrow(s);
}

function toPlaces(s: GameState, at: number, ids: number[], cells: readonly number[], gold: boolean): void {
  const { word } = s.slots[at]!;
  const points = word.length * POINTS.board * (gold ? 2 : 1);
  s.score += points;
  found(s, word);
  // the letters leave one after another; a word that hurries after one still flying waits its turn
  const from = Math.max(s.step, ...s.flights.map((f) => f.at + HOP));
  ids.forEach((id, i) => s.flights.push({ from: id, ch: stoneById(s, id)!.ch, cell: cells[i]!, slot: at, at: from + i * HOP, lands: from + i * HOP + FLY, last: i === ids.length - 1 }));
  s.events.push({ type: 'found', word, ids, slot: at, points, gold });
}
function toJar(s: GameState, word: string, ids: number[], gold: boolean): void {
  s.jar.push(word);
  const points = word.length * POINTS.jar * (gold ? 2 : 1);
  s.score += points;
  found(s, word);
  s.events.push({ type: 'jar', word, ids, points });
}

function onBoard(s: GameState, word: string, ids: number[], gold: boolean): void {
  const at = s.slots.findIndex((q) => q.word === word && q.cells.length === ids.length);
  if (at >= 0 && !s.slots[at]!.got && !s.flights.some((f) => f.slot === at)) toPlaces(s, at, ids, s.slots[at]!.cells, gold);
  else if (at >= 0 || s.jar.includes(word)) s.events.push({ type: 'again', word, ids, slot: at });
  else if (bookOf(s).has(word)) toJar(s, word, ids, gold);
  else missed(s, word, ids);
}

/** The cell that a word lacks. */
const lacks = (s: GameState, q: Slot): number => q.cells.find((c) => !s.cells[c]!.open)!;
/** One letter for the word that lacks it. Another letter may make another good word: that one is for the jar. */
function inGap(s: GameState, ids: number[]): void {
  const at = turnOf(s);
  if (at < 0) { s.events.push({ type: 'back', n: 0 }); return; }
  const slot = s.slots[at]!; const cell = lacks(s, slot); const ch = stoneById(s, ids[0]!)!.ch;
  if (s.cells[cell]!.ch === ch) { toPlaces(s, at, ids, [cell], false); return; }
  const word = slot.cells.map((c) => (c === cell ? ch : s.cells[c]!.ch)).join('');
  if (s.jar.includes(word)) s.events.push({ type: 'again', word, ids, slot: -1 });
  else if (bookOf(s).has(word)) toJar(s, word, ids, false);
  else missed(s, word, ids);
}

/** Any word will do; one through the golden letter counts twice. */
function onList(s: GameState, word: string, ids: number[], gold: boolean): void {
  if (s.list.some((q) => q.word === word)) { s.events.push({ type: 'again', word, ids, slot: -1 }); return; }
  if (word.length < 3 || !bookOf(s).has(word)) { missed(s, word, ids); return; }
  const points = word.length * POINTS.board * (gold ? 2 : 1);
  s.score += points;
  s.list.push({ word, gold });
  s.got += gold ? 2 : 1;
  found(s, word);
  s.events.push({ type: 'listed', word, ids, n: s.list.length - 1, points, gold });
}

/** Nothing the game knows. Two letters are a slip of the finger, and the same try twice is one: neither costs a leaf. Nor does a try while a friend helps, or after two in a row that found nothing: asking is the clever thing to do. */
function missed(s: GameState, word: string, ids: number[]): void {
  const cost = word.length > 2 && !s.tried.has(word);
  const spared = s.aided || s.missRow >= HELP_AFTER;
  if (word.length > 2) { s.tried.add(word); s.missRow++; }
  let paid = false;
  if (cost) {
    s.misses++;
    if (s.cfg.crate) { if (s.cfg.crate.miss && s.sack > 0 && !spared) { s.sack = Math.max(0, s.sack - s.cfg.crate.miss); paid = true; if (!s.sack) s.events.push({ type: 'last' }); } } else if (!spared) { s.leaves--; paid = true; }
  }
  s.events.push({ type: 'no', ids, cost: paid });
  if (!s.cfg.crate && s.leaves <= 0) { s.cause = 'leaves'; s.endAt = s.step + 40; }
}

/* ---------------- a friend helps ---------------- */

/** The word a friend would point at: on the board the one with the fewest places still empty, then the shortest; in the crate a short, common one. */
function easiest(s: GameState, slot?: number): { ids: number[]; slot: number } | null {
  if (s.crate) {
    if (!s.lying?.length) return null;
    return { ids: (s.lying.find((q) => q.word === s.wish) ?? s.lying.find((q) => helps(s, q)) ?? s.lying[0]!).ids, slot: -1 };
  }
  const kind = roundOf(s)!.kind;
  if (kind === 'free') {
    const all = [...wordsIn(netOf(s), bookOf(s))].filter(([w]) => !s.list.some((q) => q.word === w)).sort((a, b) => Number(b[1].common) - Number(a[1].common) || a[0].length - b[0].length);
    return all[0] ? { ids: all[0][1].ids.map((i) => s.stones[i]!.id), slot: -1 } : null;
  }
  const next = turnOf(s);
  if (kind === 'gap') { const a = next < 0 ? null : s.stones.find((q) => q.ch === s.cells[lacks(s, s.slots[next]!)]!.ch); return a ? { ids: [a.id], slot: next } : null; }
  if (next >= 0) slot = next;
  const open = s.slots.map((q, i) => ({ q, i, left: q.cells.filter((c) => !s.cells[c]!.open).length })).filter(({ q, i }) => !q.got && !s.flights.some((f) => f.slot === i));
  const pick = open.find((o) => o.i === slot) ?? open.sort((a, b) => a.left - b.left || a.q.word.length - b.q.word.length || a.i - b.i)[0];
  if (!pick) return null;
  const way = wayFor(netOf(s), pick.q.word, (a, b) => a === b);
  return way && { ids: way.map((i) => s.stones[i]!.id), slot: pick.i };
}

/** Whether a word in the crate brings its aim nearer (a golden letter in it, four letters of it, an animal). */
export function helps(s: GameState, { word, ids }: { word: string; ids: readonly number[] }): boolean {
  switch (s.crate?.aim) {
    case 'gold': return ids.some((id) => stoneById(s, id)?.gold);
    case 'long': return word.length > 3;
    case 'animals': return !!s.cfg.family?.has(word);
    default: return true;
  }
}

function point(s: GameState, slot: number | undefined, asked: boolean): boolean {
  const old = s.hint;
  const to = old && (slot === undefined || slot === old.slot) ? old : easiest(s, slot);
  if (!to) return false;
  // the first level's first word is shown whole: that is how the game is played
  const whole = !s.words && s.cfg.patience < 3;
  const n = whole ? to.ids.length : Math.min(to.ids.length, (old && to === old ? old.n : 0) + 1);
  s.aided = true;
  s.hint = { ids: to.ids, slot: to.slot, n, since: s.step };
  s.quiet = 0;
  // asked for a word of the board: its letters show, one more each time
  if (asked && to.slot >= 0) { const q = s.slots[to.slot]!; for (const c of roundOf(s)!.kind === 'gap' ? [lacks(s, q)] : q.cells.slice(0, n)) s.cells[c]!.told = true; }
  s.events.push({ type: 'point', ids: to.ids.slice(0, n), slot: to.slot, asked });
  return true;
}

/** A picture is touched: what is it? That is curiosity, not a call for help: it costs nothing, no star either. In the first unit the first letter shows too. */
export function peek(s: GameState, slot: number): void {
  if (s.status !== 'playing' || s.endAt < 0) return;
  const q = s.slots[slot]!; const c = s.cells[q.cells[0]!]!;
  const first = s.cfg.tells && !q.got;
  if (first && !c.open) c.told = true;
  s.eyed = q.got ? undefined : slot;
  s.events.push({ type: 'tell', slot, first: first ? c.ch : '' });
}

/** The child asks for help: with the picture just touched, or with any word. Counted for the star that asks to do without, unless a friend has `offered` it (D-275). */
export function ask(s: GameState, slot = s.eyed, offered = false): void {
  if (s.status !== 'playing' || s.endAt < 0) return;
  if (slot !== undefined && s.slots[slot]?.got) slot = undefined;
  if (point(s, slot, true) && !offered) s.asked++;
}

/** The letters change places; the crate is given a shake. */
export function shuffle(s: GameState): void {
  if (s.status !== 'playing' || s.endAt < 0) return;
  clear(s);
  s.hint = null;
  s.quiet = 0;
  s.events.push({ type: 'shuffle' });
  if (!s.crate) {
    const old = s.stones.map((a) => a.seat);
    for (let t = 0; t < 8 && s.stones.filter((a, i) => a.seat === old[i]).length > (s.stones.length > 3 ? 1 : 0); t++) for (let i = s.stones.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [s.stones[i]!.seat, s.stones[j]!.seat] = [s.stones[j]!.seat, s.stones[i]!.seat]; }
    return;
  }
  // of a few ways to shake it, the one after which the most words lie there
  let best: { vx: number; vy: number }[] = []; let most = -1;
  for (let t = 0; t < 4; t++) {
    const kick = s.stones.map((a) => ({ vx: (rand(s) - 0.5) * 9, vy: -7 - rand(s) * 7 + a.y * 0.5 }));
    const heap = { stones: copyOf(s.stones), w: s.w, rest: 0 };
    heap.stones.forEach((a, i) => { a.vx = kick[i]!.vx; a.vy = kick[i]!.vy; });
    settle(heap);
    const n = wordsIn({ ch: heap.stones.map((a) => a.ch), next: neighbours(heap.stones) }, bookOf(s)).size;
    if (n > most) { most = n; best = kick; }
  }
  s.stones.forEach((a, i) => { a.vx = best[i]!.vx; a.vy = best[i]!.vy; });
  awake(s);
}

/* ---------------- the crate ---------------- */

/** How high above the floor the crate's rim is, for so many stones in a crate `w` wide. */
export const rimOf = (stones: number, w: number): number => Math.max(3.2, (stones * 0.93) / w + 1.2);
/** A new stone over the crate, the `i`th of `of`, a little to one side of the one before. Some are a little larger than others: a real heap is never a grid. */
function dropped(s: GameState, i: number, of: number): Stone {
  const a = stoneOf(s, '', 0);
  a.r = 0.465 + rand(s) * 0.07;
  // (poured in the middle, each a little further than the one before: they roll to the walls, along which they would else stand on one another like a post)
  a.x = a.px = s.w / 2 + ((i % 3) - 1 + (rand(s) - 0.5) * 0.7) * ((s.w - 2 * a.r) * 0.24);
  a.y = a.py = -rimOf(s.crate!.stones, s.w) - 1;
  a.vx = (rand(s) - 0.5) * 2; a.vy = 5;
  // (a golden one is the last: it comes to lie on top, where it was seen to fall)
  if (s.goldDue >= of - i) { s.goldDue--; a.gold = true; } else if (s.jokerDue > 0) { s.jokerDue--; a.ch = JOKER; }
  return a;
}
const awake = (s: GameState): void => { s.rest = 0; s.lying = null; if (s.endAt > 0 && s.cause === 'letters') { s.endAt = 0; s.cause = undefined; } };

function settle(heap: Pick<GameState, 'stones' | 'w' | 'rest'>, most = 260): void { for (let i = 0; i < most && heap.rest < SLEEP; i++) fall(heap); }

/**
 * The letters of the stones to come, chosen so that words will lie there: the heap falls the same whatever is written on
 * its stones, so it is let fall in a copy first, to see who will be whose neighbour.
 */
function lookAhead(s: GameState, words: number): void {
  if (!s.coming.length) return;
  const sim = { stones: copyOf(s.stones), w: s.w, rest: 0 };
  const gone = s.popped.slice(); const due = s.coming.map((c) => ({ stone: { ...c.stone }, at: c.at }));
  for (let t = s.step + 1; (gone.length || due.length || sim.rest < SLEEP) && t < s.step + 420; t++) {
    while (gone.length && gone[0]!.at <= t) { const id = gone.shift()!.id; sim.stones = sim.stones.filter((a) => a.id !== id); sim.rest = 0; }
    while (due.length && due[0]!.at <= t) { sim.stones.push(due.shift()!.stone); sim.rest = 0; }
    fall(sim);
  }
  s.plan = { ids: sim.stones.map((a) => a.id), ch: sim.stones.map((a) => a.ch), next: neighbours(sim.stones), words, tries: 0, best: null, most: -1 };
}
/** Of so many tries the letters with the most common words are taken: one try a step, so that no frame waits for it, or all of them `now`. */
const TRIES = 6;
function decide(s: GameState, now = false): void {
  const p = s.plan;
  if (!p) return;
  do {
    const got = tryLetters(p, bookOf(s), s, p.words);
    p.tries++;
    if (got && got.worth > p.most) { p.most = got.worth; p.best = got.ch; }
  } while (now && p.tries < (p.best ? TRIES : 60));
  if (p.tries < TRIES || (!p.best && !now)) return;
  for (const c of s.coming) if (!c.stone.ch) c.stone.ch = p.best?.[p.ids.indexOf(c.stone.id)] ?? 'e';
  s.plan = null;
}

/** Stones leave the heap; as many come out of the sack in their place, or none (`refill`: a heap that is to grow lower). */
function leave(s: GameState, ids: readonly number[], back: number, refill = true): void {
  const from = Math.max(s.step + 1, ...s.popped.map((p) => p.at + POP));
  ids.forEach((id, i) => s.popped.push({ id, at: from + i * POP, n: i, of: ids.length }));
  const had = s.sack;
  s.sack += back;
  const come = refill ? Math.min(ids.length, s.sack) : 0;
  s.sack -= come;
  const at = Math.max(from + ids.length * POP + 8, ...s.coming.map((c) => c.at + DROP));
  for (let i = 0; i < come; i++) s.coming.push({ stone: dropped(s, i, come), at: at + i * DROP });
  if (come && had && !s.sack) s.events.push({ type: 'last' });
  awake(s);
  lookAhead(s, ids.length > 3 ? 2 : 1);
}

/** Some stones change places with others from the sack. */
const swap = (s: GameState, ids: readonly number[]): void => leave(s, ids, ids.length);

function inCrate(s: GameState, word: string, ids: number[], gold: boolean, bird: boolean): void {
  if (word.length < 3 || !bookOf(s).has(word)) { missed(s, word, ids); return; }
  const wish = word === s.wish;
  const p = POINTS.crate; const points = p[Math.min(p.length - 1, word.length)]! * (gold ? 2 : 1) * (wish ? 2 : 1);
  s.score += points;
  const clean = !s.missRow;
  found(s, word);
  // a long word is thanked with a golden stone among the next ones
  const { back: b, aim } = s.crate!;
  if (word.length >= 5 && !aim) s.goldDue++;
  // words found with no guessing before them bring a ladybird
  if (clean && !aim && ++s.clean >= JOKER_EVERY && !s.jokerDue && !s.stones.some((a) => a.ch === JOKER)) { s.clean = 0; s.jokerDue = 1; }
  s.events.push({ type: 'found', word, ids, slot: -1, points, gold });
  if (wish) { s.wish = null; s.wishAt = s.words + WISH.every; s.events.push({ type: 'granted', word, letters: WISH.letters }); }
  if (aim) {
    s.stirs = 0;
    const by = aim === 'gold' ? ids.filter((id) => stoneById(s, id)?.gold).length : aim === 'low' ? ids.length : aim === 'animals' ? (helps(s, { word, ids }) ? 2 : 1) : helps(s, { word, ids }) ? 1 : 0;
    s.got += by;
    if (by) s.events.push({ type: 'nearer', by });
  }
  // (a ladybird is no letter: her word brings back what one a letter shorter does)
  leave(s, ids, b[Math.min(b.length - 1, word.length - (bird ? 1 : 0))]! + (wish ? WISH.letters : 0), aim !== 'low');
  const last = s.coming[s.coming.length - 1]?.stone;
  if (word.length >= 5 && !aim && last?.gold) s.events.push({ type: 'golden', id: last.id, n: word.length });
}

/** The crate takes another shape (the screen was turned): the same stones tumble into it. */
export function reshape(s: GameState, w: number): void {
  if (!s.crate || Math.abs(w - s.w) < 0.02) return;
  const k = w / s.w;
  s.w = w;
  for (const a of s.stones) { a.x = a.px = Math.max(a.r, Math.min(w - a.r, a.x * k)); }
  for (const c of s.coming) c.stone.x = c.stone.px = Math.max(c.stone.r, Math.min(w - c.stone.r, c.stone.x * k));
  clear(s);
  // (the friend's word was one of the old heap: its letters lie apart now)
  s.hint = null;
  awake(s);
  // (letters still to come were chosen for the other shape)
  if (s.coming.length) { for (const c of s.coming) if (c.stone.ch !== JOKER) c.stone.ch = ''; lookAhead(s, s.stones.length ? 1 : 5); decide(s, true); }
}

function crate(s: GameState): void {
  if (s.swift && (s.popped.length || s.coming.length || s.rest < SLEEP)) hurry(s);
  // (the sooner of two: a try a step, or all of them before the first stone drops in)
  if (s.plan) decide(s, !!s.coming[0] && s.coming[0].at <= s.step);
  while (s.popped.length && s.popped[0]!.at <= s.step) {
    const { id, n, of } = s.popped.shift()!;
    const a = stoneById(s, id);
    if (!a) continue;
    s.stones = s.stones.filter((q) => q !== a);
    s.path = s.path.filter((q) => q !== id);
    s.rest = 0;
    s.events.push({ type: 'pop', id, n, of, ch: a.ch, gold: a.gold, x: a.x, y: a.y });
  }
  while (s.coming.length && s.coming[0]!.at <= s.step) { const { stone } = s.coming.shift()!; s.stones.push(stone); s.rest = 0; s.events.push({ type: 'drop', id: stone.id }); if (stone.ch === JOKER) s.events.push({ type: 'joker', id: stone.id }); }
  for (const { id, force } of fall(s)) s.events.push({ type: 'hit', id, force });
  if (s.lying || s.rest < SLEEP || s.popped.length || s.coming.length) return;
  // what was asked for is out
  if (s.crate!.aim && s.got >= asks(roundOf(s)!)) { if (!s.endAt) s.endAt = -1 - s.step; return; }
  // still: what lies here now?
  const net = netOf(s);
  // (stones that rolled together must not say something rude: one of them goes back into the sack for another)
  const bad = s.path.length ? null : rudeIn(net, bookOf(s));
  if (bad) { leave(s, [s.stones[bad.find((i) => !s.stones[i]!.gold) ?? bad[1]!]!.id], 1); return; }
  s.lying = [...wordsIn(net, bookOf(s))]
    // (those that need the ladybird come last: a friend points at a word of letters)
    .sort((a, b) => Number(a[1].wild) - Number(b[1].wild) || Number(b[1].common) - Number(a[1].common) || a[0].length - b[0].length).map(([word, { ids, wild }]) => ({ word, ids: ids.map((i) => s.stones[i]!.id), ...(wild ? { wild } : {}) }));
  // golden letters that no word goes through: those beside them are changed for others
  if (s.crate!.aim === 'gold' && !s.path.length && s.stirs < 4 && !s.lying.some((q) => helps(s, q))) {
    const gold = s.stones.filter((a) => a.gold); const far = (a: Stone) => Math.min(...gold.map((q) => Math.hypot(q.x - a.x, q.y - a.y)));
    s.stirs++;
    s.events.push({ type: 'stir' });
    swap(s, s.stones.filter((a) => !a.gold && a.ch !== JOKER).sort((a, b) => far(a) - far(b)).slice(0, 4).map((a) => a.id));
    return;
  }
  if (s.lying.length) { if (s.crate!.aim !== 'gold') s.stirs = 0; holdUp(s); return; }
  if (s.sack > 0 && !s.path.length && s.stirs < 8) {
    // no word at all, which is rare: a few stones go back into the sack for others
    s.stirs++;
    s.events.push({ type: 'stir' });
    swap(s, s.stones.filter((a) => !a.gold && a.ch !== JOKER).sort((a, b) => a.y - b.y).slice(0, 4).map((a) => a.id));
  } else if (!s.path.length) { s.cause = 'letters'; s.endAt = s.step + 30; }
}

/** The crate lies still: a friend holds up the picture of a word that lies in it now, where one is due; one whose word has gone apart is taken down, and another comes soon. */
function holdUp(s: GameState): void {
  const { wishes } = s.cfg;
  if (!wishes) return;
  const letters = s.lying!.filter((q) => !q.wild);
  if (s.wish && !letters.some((q) => q.word === s.wish)) { s.wish = null; s.wishAt = s.words + 1; s.events.push({ type: 'wish', word: null }); }
  if (s.wish || s.words < s.wishAt) return;
  const can = letters.filter((q) => wishes.has(q.word) && !s.wished.includes(q.word));
  if (!can.length) return;
  s.wish = can[randInt(s, can.length)]!.word;
  s.wished = [...s.wished, s.wish].slice(-12);
  s.events.push({ type: 'wish', word: s.wish });
}

/** Reduced motion: what is due happens now, and the heap is shown where it comes to lie. */
function hurry(s: GameState): void {
  decide(s, true);
  for (const p of s.popped) p.at = s.step;
  if (!s.popped.length) {
    for (const c of s.coming) c.at = s.step;
    const heap = { stones: s.stones, w: s.w, rest: s.rest };
    for (let t = 0; heap.rest < SLEEP - 1 && t < 400; t++) { const c = t % DROP ? undefined : s.coming.shift(); if (c) { s.stones.push(c.stone); s.events.push({ type: 'drop', id: c.stone.id }); if (c.stone.ch === JOKER) s.events.push({ type: 'joker', id: c.stone.id }); heap.rest = 0; } fall(heap); }
    for (const a of s.stones) { a.px = a.x; a.py = a.y; }
    s.rest = SLEEP - 1;
  }
}

/* ---------------- a step ---------------- */

export function tick(s: GameState): readonly GameEvent[] {
  if (s.status !== 'playing') return NONE;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.crate) crate(s); else board(s);
  if (s.endAt < 0 && s.cfg.feast && s.round === s.cfg.rounds.length - 1 && s.step === FEAST - s.endAt) s.events.push({ type: 'feast' });
  if (s.endAt < 0 && s.step > -s.endAt + (s.round < s.cfg.rounds.length - 1 ? BETWEEN : s.cfg.feast ? FEAST + 130 : 24)) {
    if (s.round < s.cfg.rounds.length - 1) { if (s.cfg.grow === 'board') regrow(s); lay(s, s.round + 1); s.events.push({ type: 'round', n: s.round }); } else { s.status = 'won'; s.events.push({ type: 'won' }); }
  }
  if (s.status === 'playing') {
    if (s.endAt > 0 && s.step >= s.endAt) { s.status = 'lost'; s.events.push({ type: 'lost' }); }
    s.quiet++;
    // (on the last leaf, or after two misses, the friend comes soon; where one letter is all that lacks, the first one shown is the answer: the friend waits longer)
    const wait = (s.words ? Math.max(9, s.cfg.patience) : s.cfg.patience) * 60 * (s.missRow >= HELP_AFTER ? 0.4 : s.leaves === 1 && s.cfg.leaves > 1 ? 0.3 : 1) * (roundOf(s)?.kind === 'gap' ? 1.5 : 1);
    // (a friend who has pointed waits a little longer before the next letter)
    if (!s.path.length && !s.endAt && !s.flights.length && s.quiet > (s.hint ? Math.max(300, wait * 0.7) : wait)) point(s, undefined, false);
  }
  if (!s.events.length) return NONE;
  const out = s.events;
  s.events = [];
  return out;
}

function board(s: GameState): void {
  while (s.flights.length && s.flights[0]!.lands <= s.step) {
    const f = s.flights.shift()!;
    const c = s.cells[f.cell]!;
    c.open = true; c.told = false;
    const slot = s.slots[f.slot]!;
    s.events.push({ type: 'land', cell: f.cell, n: slot.cells.indexOf(f.cell), last: f.last });
    if (!f.last) continue;
    slot.got = true;
    s.events.push({ type: 'whole', slot: f.slot, word: slot.word, free: false });
    // a word that the crossing ones have filled is found too
    s.slots.forEach((q, i) => {
      if (q.got || s.flights.some((g) => g.slot === i) || q.cells.some((k) => !s.cells[k]!.open)) return;
      q.got = true; s.words++;
      s.events.push({ type: 'whole', slot: i, word: q.word, free: true });
    });
  }
  if (!s.endAt && !s.flights.length && doneOf(s) >= asks(roundOf(s)!)) s.endAt = -1 - s.step;
}
