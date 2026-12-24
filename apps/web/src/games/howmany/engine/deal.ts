import { randInt, type HasRng } from '../../kit/rng';
import { KIND_OF, THINGS, TINTS, type Form, type Group, type Lay, type LevelDef, type Spread, type Task } from './types';

/**
 * Dealing a level's tasks from its seed. A level says which forms come in which order, the numbers it works with
 * and how its groups lie; the seed chooses the numbers, the things and the places, so a second play is another
 * round of the same idea. Everything is dealt so that it can be answered from the picture alone, and every number
 * on a card stays inside the unit's range.
 */

/** A child's finger needs room: at most this many things are tapped one by one, or wait beside a basket. */
export const TAP_MAX = 10;
export const GIVE_MAX = 7;
export const POOL_MAX = 10;
/** Together: two groups make ten at most (or a full ten and some more). */
export const JOIN_MAX = 10;

/** A whole number from `lo` to `hi`, both included. */
const between = (s: HasRng, lo: number, hi: number): number => lo + randInt(s, Math.max(1, hi - lo + 1));

/** A number of the range that is not the one just used (where the range has another). */
function fresh(s: HasRng, lo: number, hi: number, last: number): number {
  const top = Math.max(lo, hi);
  let n = between(s, lo, top);
  if (n === last && top > lo) n = n < top ? n + 1 : lo;
  return n;
}

const layOf = (spread: Spread, n: number): Lay => (spread >= 2 ? 'scatter' : spread === 1 && n <= 6 ? 'dice' : 'line');

/** A group of `n` things. `size`: -1 mixes the sizes and colours (the path's later levels), otherwise all are that size. */
function group(s: HasRng, n: number, what: number, spread: Spread, size = spread === 3 ? -1 : 1): Group {
  const seed = randInt(s, 0x7fffffff);
  const tint = randInt(s, TINTS);
  const tints: number[] = [];
  const sizes: number[] = [];
  for (let i = 0; i < n; i++) {
    tints.push(spread === 3 ? randInt(s, TINTS) : tint);
    sizes.push(size < 0 ? randInt(s, 3) : size);
  }
  return { n, what, lay: layOf(spread, n), seed, tints, sizes };
}

/**
 * The number cards for an answer: the right one and its nearest neighbours inside the range (a child who is one
 * off should find the card they meant, see it wobble and count again). Never two the same; `skip` are numbers
 * already shown in a row. In order where `sorted` (the youngest), shuffled otherwise.
 */
export function cardsFor(s: HasRng, answer: number, want: number, range: readonly [number, number], sorted: boolean, skip: readonly number[] = []): number[] {
  const near: number[] = [];
  // (beside a row that fills most of the range the near ones run out: then further ones, so there is a choice to make)
  for (let d = 1; d <= range[1] - range[0] && near.length < (d <= 4 ? want + 1 : want - 1); d++) {
    for (const c of [answer + d, answer - d]) if (c >= range[0] && c <= range[1] && c >= 1 && !skip.includes(c)) near.push(c);
  }
  const cards = [answer];
  while (cards.length < want && near.length) {
    // the closest ones first, the further ones only where the range runs out
    const pick = randInt(s, Math.min(near.length, 3));
    cards.push(near.splice(pick, 1)[0]!);
  }
  if (sorted) return cards.sort((a, b) => a - b);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    const t = cards[i]!; cards[i] = cards[j]!; cards[j] = t;
  }
  return cards;
}

const blank = (form: Form, what: number): Task =>
  ({ form, kind: KIND_OF[form], n: 0, answer: 0, what, groups: [], cards: [], row: [], hole: -1, boxes: 0, easy: false, guide: false });

/** What the dealer remembers between two tasks, so that neither the number nor the thing comes twice in a row. */
export interface Dealer extends HasRng { lastN: number; lastWhat: number }

/** One task of `form` for a level. */
export function dealTask(s: Dealer, def: LevelDef, form: Form, range: readonly [number, number]): Task {
  let what = randInt(s, THINGS.length);
  if (what === s.lastWhat) what = (what + 1 + randInt(s, THINGS.length - 1)) % THINGS.length;
  s.lastWhat = what;
  const t = blank(form, what);
  const { lo, hi, spread } = def;
  const sorted = def.unit <= 2;
  const cards = (answer: number, skip?: readonly number[]) => cardsFor(s, answer, def.cards, range, sorted, skip);
  switch (form) {
    case 'count':
    case 'countAsk': {
      t.n = t.answer = fresh(s, Math.min(lo, TAP_MAX), Math.min(hi, TAP_MAX), s.lastN);
      t.groups = [group(s, t.n, what, spread)];
      if (form === 'countAsk') t.cards = cards(t.n);
      break;
    }
    case 'howmany': {
      t.n = t.answer = fresh(s, lo, hi, s.lastN);
      t.groups = [group(s, t.n, what, spread)];
      t.cards = cards(t.n);
      break;
    }
    case 'give': {
      t.n = t.answer = fresh(s, Math.min(lo, GIVE_MAX), Math.min(hi, GIVE_MAX), s.lastN);
      // more lie about than are asked for: stopping at the number is the task
      t.groups = [group(s, Math.min(POOL_MAX, t.n + 2 + randInt(s, 2)), what, spread)];
      break;
    }
    case 'more':
    case 'fewer':
    case 'moreNum':
    case 'fewerNum': {
      const gap = def.fine || hi - lo < 2 ? 1 : 2;
      const a = fresh(s, lo, hi, s.lastN);
      // the other one: at least `gap` away, on whichever side has room
      const below = a - gap >= lo ? between(s, Math.max(lo, a - gap - 2), a - gap) : 0;
      const above = a + gap <= hi ? between(s, a + gap, Math.min(hi, a + gap + 2)) : 0;
      const b = below && above ? (randInt(s, 2) ? below : above) : below || above || (a > lo ? a - 1 : a + 1);
      const wantMore = form === 'more' || form === 'moreNum';
      t.answer = (a > b) === wantMore ? 0 : 1;
      t.n = t.answer === 0 ? a : b;
      if (form === 'more' || form === 'fewer') {
        let other = randInt(s, THINGS.length);
        if (other === what) other = (other + 1) % THINGS.length;
        // where sizes differ, the fewer ones are the large ones: it is the count that is asked, not the room they take
        const sized = spread === 3;
        t.groups = [group(s, a, what, spread, sized ? (a < b ? 2 : 0) : 1), group(s, b, def.unit >= 4 ? other : what, spread, sized ? (b < a ? 2 : 0) : 1)];
      } else t.cards = [a, b];
      break;
    }
    case 'onemore':
    case 'oneless': {
      const more = form === 'onemore';
      const m = more ? fresh(s, lo, hi - 1, s.lastN - 1) : fresh(s, lo + 1, hi, s.lastN + 1);
      t.n = t.answer = more ? m + 1 : m - 1;
      t.groups = [group(s, m, what, spread === 1 ? 0 : spread)];
      t.cards = cards(t.answer);
      break;
    }
    case 'next':
    case 'between': {
      const len = Math.max(3, Math.min(4, hi - lo + 1));
      const start = between(s, lo, Math.max(lo, hi - len + 1));
      for (let i = 0; i < len; i++) t.row.push(start + i);
      t.hole = form === 'next' ? len - 1 : randInt(s, len - 1);
      // (not the number of the task before, where another place of the row will do)
      if (t.row[t.hole] === s.lastN && form === 'between') t.hole = (t.hole + 1) % (len - 1);
      t.n = t.answer = t.row[t.hole]!;
      t.cards = cards(t.answer, t.row);
      break;
    }
    case 'read':
    case 'fill': {
      t.n = t.answer = fresh(s, lo, hi, s.lastN);
      t.boxes = Math.max(hi, t.n) > 10 ? 2 : 1;
      if (form === 'read') { t.groups = [group(s, t.n, what, 0)]; t.cards = cards(t.n); }
      break;
    }
    case 'join':
    case 'sum': {
      // past ten, a full ten and some more; up to ten, any two parts
      const teen = lo >= JOIN_MAX || (hi > JOIN_MAX && randInt(s, 2) === 0);
      let a: number;
      let b: number;
      if (teen) { a = JOIN_MAX; b = fresh(s, 1, hi - JOIN_MAX, s.lastN - JOIN_MAX); }
      else {
        const sum = fresh(s, Math.max(2, Math.min(lo, 5)), Math.min(hi, JOIN_MAX), s.lastN);
        a = between(s, 1, sum - 1);
        b = sum - a;
      }
      t.n = t.answer = a + b;
      t.groups = [group(s, a, what, teen ? 0 : spread === 3 ? 2 : spread), group(s, b, what, teen ? 0 : spread === 3 ? 2 : spread)];
      // the two parts are told apart by their colour
      t.groups[1]!.tints.fill((t.groups[0]!.tints[0]! + 1) % TINTS);
      t.cards = cards(t.answer);
      break;
    }
  }
  s.lastN = t.n;
  return t;
}

/** The numbers a task shows: two tasks with the same ones are the same question to a child, whatever the things are. */
const numbers = (t: Task): string => `${t.form}:${t.n}:${t.kind === 'join' || t.kind === 'compare' ? [...t.groups.map((g) => g.n), ...(t.groups.length ? [] : t.cards)].sort((a, b) => a - b).join() : ''}`;

/**
 * A task the level has not asked yet (D-207): a level is four to six steps, and one step in three used to ask again
 * what an earlier one had. Dealt anew a few times, the least repeated is kept: a small range (1 to 3) has to repeat.
 */
function dealNew(s: Dealer, def: LevelDef, form: Form, range: readonly [number, number], before: readonly Task[]): Task {
  const { lastN, lastWhat } = s;
  let best: Task | undefined;
  let least = Infinity;
  for (let i = 0; i < 16 && least > 0; i++) {
    s.lastN = lastN;
    s.lastWhat = lastWhat;
    const t = dealTask(s, def, form, range);
    const cost = (t.n === lastN ? 20 : 0) + before.reduce((sum, b) => sum + (numbers(b) === numbers(t) ? 4 : 0) + (b.n === t.n ? 1 : 0), 0);
    if (cost < least) { least = cost; best = t; }
  }
  s.lastN = best!.n;
  s.lastWhat = best!.what;
  return best!;
}

/** A whole level: its tasks in order, the first of the kind it introduces marked as the one the game shows. */
export function dealLevel(s: Dealer, def: LevelDef, range: readonly [number, number]): Task[] {
  const tasks: Task[] = [];
  for (const form of def.forms) tasks.push(dealNew(s, def, form, range, tasks));
  const first = def.intro ? tasks.find((t) => t.kind === def.intro) : undefined;
  if (first) first.guide = true;
  return tasks;
}

/**
 * A task once more, easier (the mistake-aware practice): the same form and the same numbers, with other things, in
 * rows of five and all alike, two cards to choose from in place of three or four, and fewer spare things beside the
 * basket.
 */
export function easier(s: Dealer, t: Task): Task {
  let what = randInt(s, THINGS.length);
  if (what === t.what) what = (what + 1) % THINGS.length;
  const tint = randInt(s, TINTS);
  const calm = (g: Group, n = g.n): Group => ({ n, what, lay: 'line', seed: g.seed, tints: Array.from({ length: n }, () => tint), sizes: Array.from({ length: n }, () => 1) });
  const e: Task = { ...t, what, easy: true, guide: false, row: [...t.row], groups: t.groups.map((g) => calm(g)), cards: [...t.cards] };
  if (t.form === 'give') e.groups = [calm(t.groups[0]!, Math.min(t.groups[0]!.n, t.n + 1))];
  if (t.kind === 'join') e.groups[1]!.tints.fill((tint + 1) % TINTS);
  if (t.kind !== 'compare' && t.cards.length > 2) {
    // the right card and the nearest wrong one
    const others = t.cards.filter((c) => c !== t.answer).sort((a, b) => Math.abs(a - t.answer) - Math.abs(b - t.answer) || a - b);
    e.cards = [t.answer, others[0]!].sort((a, b) => a - b);
  }
  return e;
}
