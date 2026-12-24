import { rand, randInt } from '../../kit/rng';
import { layBoard } from './board';
import { plain, type Lexicon } from './lexicon';
import { SLEEP, copyOf, fall, near, neighbours } from './pile';
import { rudeIn, tryLetters, wayFor, wordsIn, type Net } from './search';
import type { GameConfig, GameEvent, GameState, Stone } from './types';

/**
 * Words from letters (pure and seeded). Two tables share one gesture: a line drawn through letters, or the letters one
 * by one. In a level the letters lie in a clearing and a word flies to its places in a crossing; in the endless crate
 * they are a heap, a word is made of neighbours, it pops out and the rest falls.
 */
export const STEP_MS = 1000 / 60;
/** Steps between two letters of a word that leaves, and a letter's flight to its place. */
export const HOP = 4;
export const FLY = 25;
/** Between two stones that pop, and two that drop in. */
export const POP = 5;
const DROP = 4;
/** After this many tries in a row that found nothing a friend helps at once. */
const HELP_AFTER = 2;
/** A level's points for a letter, on the board and for the jar; the crate's for a whole word by its length. */
export const POINTS = { board: 10, jar: 5, crate: [0, 0, 0, 30, 60, 100, 150, 210, 280, 360] } as const;
const NONE: readonly GameEvent[] = [];

/** The lexicon a run is played with stands beside the state, not in it: it is large and never changes. */
const books = new WeakMap<GameState, Lexicon>();
export const bookOf = (s: GameState): Lexicon => books.get(s)!;

export function createGame(cfg: GameConfig, lex: Lexicon): GameState {
  const { cells, slots } = cfg.board ? layBoard(cfg.board.put) : { cells: [], slots: [] };
  const s: GameState = {
    cfg, status: 'playing', rng: cfg.seed | 0, step: 0, timeMs: 0, score: 0, stones: [], path: [], cells, slots, flights: [], jar: [], words: 0, longest: '', tried: new Set(),
    leaves: cfg.leaves, misses: 0, missRow: 0, asked: 0, quiet: 0, hint: null, w: 5.4, sack: 0, popped: [], coming: [], rest: 0, lying: null, nextId: 0, goldDue: 0, endAt: 0, plan: null, swift: false, events: [],
  };
  books.set(s, lex);
  if (cfg.board) {
    const seats = [...cfg.board.letters].map((_, i) => i);
    for (let i = seats.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [seats[i], seats[j]] = [seats[j]!, seats[i]!]; }
    [...cfg.board.letters].forEach((ch, i) => s.stones.push(stoneOf(s, ch, seats[i]!)));
    // (lying in the word's own order it would be read, not found)
    if (spelt(s, bySeat(s)) === cfg.board.put[0]?.[0]) turn(s);
    for (const slot of slots) for (let i = 0; i < cfg.given; i++) s.cells[slot.cells[i]!]!.open = true;
  } else {
    s.sack = cfg.crate!.sack;
    for (let i = 0; i < cfg.crate!.stones; i++) s.coming.push({ stone: dropped(s, i), at: 6 + Math.floor(i * 2.6) });
    lookAhead(s, 5);
    decide(s, true);
  }
  return s;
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
  return !last || !s.cfg.crate || near(last, a);
}

/** The finger comes to a stone: it joins the line, or the line goes back when it is the one before the last. */
export function reach(s: GameState, id: number): boolean {
  if (s.status !== 'playing') return false;
  const n = s.path.length;
  if (n && s.path[n - 1] === id) return false;
  if (n > 1 && s.path[n - 2] === id) { back(s); return true; }
  if (!joins(s, id)) return false;
  s.path.push(id);
  s.quiet = 0;
  if (s.hint && s.path.some((p, i) => s.hint!.ids[i] !== p)) s.hint = null;
  s.events.push({ type: 'pick', id, n: n + 1 });
  return true;
}

/** One stone tapped by itself: it joins; the last one again says the word is ready; an earlier one takes the line back to it. */
export function tap(s: GameState, id: number): void {
  if (s.status !== 'playing') return;
  const at = s.path.indexOf(id);
  if (at >= 0 && at === s.path.length - 1) { if (at) submit(s); else back(s); return; }
  if (at >= 0) { s.path.length = at + 1; s.events.push({ type: 'back', n: s.path.length }); return; }
  if (!reach(s, id) && stoneById(s, id)) s.events.push({ type: 'far', id });
}

export function back(s: GameState): void {
  if (!s.path.length) return;
  s.path.pop();
  s.quiet = 0;
  s.events.push({ type: 'back', n: s.path.length });
}
export function clear(s: GameState): void { if (s.path.length) { s.path = []; s.events.push({ type: 'back', n: 0 }); } }

const netOf = (s: GameState): Net => ({ ch: s.stones.map((a) => a.ch), next: s.cfg.crate ? neighbours(s.stones) : s.stones.map((_, i) => s.stones.map((__, j) => j).filter((j) => j !== i)) });

/** A letter typed on a keyboard: the line becomes a way through the letters that spells what was typed so far. A plain letter stands for one with a mark where that is the only one that fits. */
export function type(s: GameState, ch: string): boolean {
  if (s.status !== 'playing') return false;
  const want = spelt(s, s.path) + ch;
  const net = netOf(s);
  const leaving = new Set(s.popped.map((p) => p.id));
  s.stones.forEach((a, i) => { if (leaving.has(a.id)) net.ch[i] = ''; });
  const way = wayFor(net, want, (a, b) => a === b) ?? wayFor(net, want, (a, b) => a === b || plain(b) === a);
  if (!way) return false;
  s.path = way.map((i) => s.stones[i]!.id);
  s.quiet = 0;
  if (s.hint && s.path.some((p, i) => s.hint!.ids[i] !== p)) s.hint = null;
  s.events.push({ type: 'pick', id: s.path[s.path.length - 1]!, n: s.path.length });
  return true;
}

/** The line is let go: what does it say? */
export function submit(s: GameState): void {
  if (s.status !== 'playing' || !s.path.length) return;
  const ids = s.path;
  s.path = [];
  s.quiet = 0;
  if (ids.length < 2) { s.events.push({ type: 'back', n: 0 }); return; }
  const word = spelt(s, ids);
  const gold = ids.some((id) => stoneById(s, id)?.gold);
  if (s.cfg.crate) inCrate(s, word, ids, gold); else onBoard(s, word, ids, gold);
}

function found(s: GameState, word: string): void {
  s.words++;
  s.missRow = 0;
  s.hint = null;
  if (word.length > s.longest.length) s.longest = word;
}

function onBoard(s: GameState, word: string, ids: number[], gold: boolean): void {
  const at = s.slots.findIndex((q) => q.word === word);
  const due = at >= 0 && s.flights.some((f) => f.slot === at);
  if (at >= 0 && !s.slots[at]!.got && !due) {
    const points = word.length * POINTS.board * (gold ? 2 : 1);
    s.score += points;
    found(s, word);
    s.leaves = Math.min(s.cfg.leaves, s.leaves + 1);
    // the letters leave one after another; a word that hurries after one still flying waits its turn
    const from = Math.max(s.step, ...s.flights.map((f) => f.at + HOP));
    ids.forEach((id, i) => s.flights.push({ from: id, ch: word[i]!, cell: s.slots[at]!.cells[i]!, slot: at, at: from + i * HOP, lands: from + i * HOP + FLY, last: i === ids.length - 1 }));
    s.events.push({ type: 'found', word, ids, slot: at, points, gold });
    return;
  }
  if (at >= 0 || s.jar.includes(word)) { s.events.push({ type: 'again', word, ids, slot: at }); return; }
  if (bookOf(s).has(word)) {
    s.jar.push(word);
    const points = word.length * POINTS.jar * (gold ? 2 : 1);
    s.score += points;
    found(s, word);
    s.leaves = Math.min(s.cfg.leaves, s.leaves + 1);
    s.events.push({ type: 'jar', word, ids, points });
    return;
  }
  missed(s, word, ids);
}

/** Nothing the game knows. Two letters are a slip of the finger, and the same try twice is one: neither costs a leaf. */
function missed(s: GameState, word: string, ids: number[]): void {
  const cost = word.length > 2 && !s.tried.has(word);
  if (word.length > 2) { s.tried.add(word); s.missRow++; }
  let paid = false;
  if (cost) {
    s.misses++;
    if (s.cfg.crate) { if (s.cfg.crate.miss && s.sack > 0) { s.sack = Math.max(0, s.sack - s.cfg.crate.miss); paid = true; if (!s.sack) s.events.push({ type: 'last' }); } } else { s.leaves--; paid = true; }
  }
  s.events.push({ type: 'no', ids, cost: paid });
  if (!s.cfg.crate && s.leaves <= 0) { s.cause = 'leaves'; s.endAt = s.step + 40; }
}

/* ---------------- a friend helps ---------------- */

/** The word a friend would point at: on the board the one with the fewest places still empty, then the shortest; in the crate a short, common one. */
function easiest(s: GameState, slot?: number): { ids: number[]; slot: number } | null {
  if (s.cfg.crate) {
    if (!s.lying?.length) return null;
    return { ids: s.lying[0]!.ids, slot: -1 };
  }
  const open = s.slots.map((q, i) => ({ q, i, left: q.cells.filter((c) => !s.cells[c]!.open).length })).filter(({ q, i }) => !q.got && !s.flights.some((f) => f.slot === i));
  const pick = open.find((o) => o.i === slot) ?? open.sort((a, b) => a.left - b.left || a.q.word.length - b.q.word.length || a.i - b.i)[0];
  if (!pick) return null;
  const way = wayFor(netOf(s), pick.q.word, (a, b) => a === b);
  return way && { ids: way.map((i) => s.stones[i]!.id), slot: pick.i };
}

function point(s: GameState, slot: number | undefined, asked: boolean): boolean {
  const old = s.hint;
  const to = old && (slot === undefined || slot === old.slot) ? old : easiest(s, slot);
  if (!to) return false;
  // the first level's first word is shown whole: that is how the game is played
  const whole = !s.words && s.cfg.patience < 3;
  const n = whole ? to.ids.length : Math.min(to.ids.length, (old && to === old ? old.n : asked ? 0 : 1) + 1);
  s.hint = { ids: to.ids, slot: to.slot, n, since: s.step };
  s.quiet = 0;
  // asked for a word of the board: its letters show, one more each time
  if (asked && to.slot >= 0) for (const c of s.slots[to.slot]!.cells.slice(0, n)) s.cells[c]!.told = true;
  s.events.push({ type: 'point', ids: to.ids.slice(0, n), slot: to.slot, asked });
  return true;
}

/** The child asks: for a word by its picture, or for any. Free, and counted for the star that asks to do without. */
export function ask(s: GameState, slot?: number): void {
  if (s.status !== 'playing' || (slot !== undefined && s.slots[slot]?.got)) return;
  if (point(s, slot, true)) s.asked++;
}

/** The letters change places; the crate is given a shake. */
export function shuffle(s: GameState): void {
  if (s.status !== 'playing') return;
  clear(s);
  s.hint = null;
  s.quiet = 0;
  s.events.push({ type: 'shuffle' });
  if (!s.cfg.crate) {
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
export const rimOf = (stones: number, w: number): number => Math.max(3.2, (stones * 0.93) / w + 0.9);
/** A new stone over the crate, a little to one side of the one before. Some are a little larger than others: a real heap is never a grid. */
function dropped(s: GameState, i: number): Stone {
  const a = stoneOf(s, '', 0);
  a.r = 0.465 + rand(s) * 0.07;
  // (each in the next third of the crate: two that come close together never come as one)
  a.x = a.px = a.r + ((i % 3) + 0.15 + rand(s) * 0.7) * ((s.w - 2 * a.r) / 3);
  a.y = a.py = -rimOf(s.cfg.crate!.stones, s.w) - 1;
  a.vx = (rand(s) - 0.5) * 2; a.vy = 5;
  if (s.goldDue > 0) { s.goldDue--; a.gold = true; }
  return a;
}
const awake = (s: GameState): void => { s.rest = 0; s.lying = null; s.endAt = 0; };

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

function leave(s: GameState, ids: readonly number[], back: number): void {
  const from = Math.max(s.step + 1, ...s.popped.map((p) => p.at + POP));
  ids.forEach((id, i) => s.popped.push({ id, at: from + i * POP, n: i, of: ids.length }));
  const had = s.sack;
  s.sack += back;
  const come = Math.min(ids.length, s.sack);
  s.sack -= come;
  const at = Math.max(from + ids.length * POP + 8, ...s.coming.map((c) => c.at + DROP));
  for (let i = 0; i < come; i++) s.coming.push({ stone: dropped(s, i), at: at + i * DROP });
  if (had && !s.sack) s.events.push({ type: 'last' });
  awake(s);
  lookAhead(s, ids.length > 3 ? 2 : 1);
}

function inCrate(s: GameState, word: string, ids: number[], gold: boolean): void {
  if (word.length < 3 || !bookOf(s).has(word)) { missed(s, word, ids); return; }
  const p = POINTS.crate; const points = p[Math.min(p.length - 1, word.length)]! * (gold ? 2 : 1);
  s.score += points;
  found(s, word);
  // a long word is thanked with a golden stone among the next ones
  if (word.length >= 5) s.goldDue++;
  s.events.push({ type: 'found', word, ids, slot: -1, points, gold });
  const { back: b } = s.cfg.crate!;
  leave(s, ids, b[Math.min(b.length - 1, word.length)]!);
}

/** The crate takes another shape (the screen was turned): the same stones tumble into it. */
export function reshape(s: GameState, w: number): void {
  if (!s.cfg.crate || Math.abs(w - s.w) < 0.02) return;
  const k = w / s.w;
  s.w = w;
  for (const a of s.stones) { a.x = a.px = Math.max(a.r, Math.min(w - a.r, a.x * k)); }
  for (const c of s.coming) c.stone.x = c.stone.px = Math.max(c.stone.r, Math.min(w - c.stone.r, c.stone.x * k));
  clear(s);
  awake(s);
  // (letters still to come were chosen for the other shape)
  if (s.coming.length) { for (const c of s.coming) c.stone.ch = ''; lookAhead(s, s.stones.length ? 1 : 5); decide(s, true); }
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
  while (s.coming.length && s.coming[0]!.at <= s.step) { const { stone } = s.coming.shift()!; s.stones.push(stone); s.rest = 0; s.events.push({ type: 'drop', id: stone.id }); }
  for (const { id, force } of fall(s)) s.events.push({ type: 'hit', id, force });
  if (s.lying || s.rest < SLEEP || s.popped.length || s.coming.length) return;
  // still: what lies here now?
  const net = netOf(s);
  // (stones that rolled together must not say something rude: one of them goes back into the sack for another)
  const bad = s.path.length ? null : rudeIn(net, bookOf(s));
  if (bad) { leave(s, [s.stones[bad[1]!]!.id], 1); return; }
  s.lying = [...wordsIn(net, bookOf(s))].sort((a, b) => Number(b[1].common) - Number(a[1].common) || a[0].length - b[0].length).map(([word, { ids }]) => ({ word, ids: ids.map((i) => s.stones[i]!.id) }));
  if (s.lying.length) return;
  if (s.sack > 0 && !s.path.length) {
    // no word at all, which is rare: a few stones go back into the sack for others
    const ids = s.stones.slice().sort((a, b) => a.y - b.y).slice(0, 4).map((a) => a.id);
    s.events.push({ type: 'stir' });
    leave(s, ids, Math.min(ids.length, 4));
  } else if (!s.path.length) { s.cause = 'letters'; s.endAt = s.step + 30; }
}

/** Reduced motion: what is due happens now, and the heap is shown where it comes to lie. */
function hurry(s: GameState): void {
  decide(s, true);
  for (const p of s.popped) p.at = s.step;
  if (!s.popped.length) {
    for (const c of s.coming) c.at = s.step;
    const heap = { stones: s.stones, w: s.w, rest: s.rest };
    for (let t = 0; heap.rest < SLEEP - 1 && t < 400; t++) { const c = t % DROP ? undefined : s.coming.shift(); if (c) { s.stones.push(c.stone); s.events.push({ type: 'drop', id: c.stone.id }); heap.rest = 0; } fall(heap); }
    for (const a of s.stones) { a.px = a.x; a.py = a.y; }
    s.rest = SLEEP - 1;
  }
}

/* ---------------- a step ---------------- */

export function tick(s: GameState): readonly GameEvent[] {
  if (s.status !== 'playing') return NONE;
  s.step++;
  s.timeMs += STEP_MS;
  if (s.cfg.crate) crate(s); else board(s);
  if (s.status === 'playing') {
    if (s.endAt > 0 && s.step >= s.endAt) { s.status = 'lost'; s.events.push({ type: 'lost' }); }
    s.quiet++;
    const wait = s.cfg.patience * 60 * (s.missRow >= HELP_AFTER ? 0.4 : 1);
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
  if (!s.endAt && !s.flights.length && s.slots.every((q) => q.got)) s.endAt = -1 - s.step;
  if (s.endAt < 0 && s.step > -s.endAt + 24) { s.status = 'won'; s.events.push({ type: 'won' }); }
}
