import { randInt, type HasRng } from '../../kit/rng';
import { DOMAIN, type Attr, type GameState, type RoundDef, type Rule, type Thing } from './types';

/**
 * A round dealt from its idea (D-192): the level says what the signs sort by, how many containers and how many
 * things; the seed says which colours, shapes and kinds, how the containers stand and where each thing lies. So a
 * level is the same lesson on every play and never the same picture.
 */

/** How far apart things ride on the moving shelf, as a share of its length (four are in view at once). */
export const SPACING = 0.26;
/** Where the first thing waits before it rides in. */
const ENTRY = -0.06;

const ANY: Rule = { hue: -1, size: -1, shape: -1, food: -1, count: 0, other: false, each: null };
export const ruleOf = (part: Partial<Rule> = {}): Rule => ({ ...ANY, ...part });

function shuffle<T>(s: HasRng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    const a = list[i]!;
    list[i] = list[j]!;
    list[j] = a;
  }
  return list;
}

/**
 * An attribute's values in the order a round uses them: the first `k` are the round's own, the rest are what it does
 * not ask for. Colours, shapes and kinds come shuffled; sizes are the two ends for two (small and large tell apart
 * at a glance) and all three for three. What the signs of the round before asked for (`last`) comes after the rest, so
 * „Etichete noi!” is true: chance brought the same two labels back every now and then.
 */
function order(s: HasRng, a: Attr, k: number, fixed?: readonly number[], last: readonly Rule[] = []): number[] {
  if (a === 'size') return k <= 2 ? [0, 2, 1] : [0, 1, 2];
  const dealt = shuffle(s, Array.from({ length: DOMAIN[a] }, (_, i) => i));
  const asked = (v: number) => last.some((r) => r[a] === v);
  const all = [...dealt.filter((v) => !asked(v)), ...dealt.filter(asked)];
  return fixed ? [...fixed, ...all.filter((v) => !fixed.includes(v))] : all;
}

type Part = Partial<Pick<Rule, Attr>>;

function make(s: GameState, base: Part, vary: ReadonlyArray<readonly [Attr, number[]]>, n: number, own: Part): Thing {
  const t: Thing = { id: s.nextId++, hue: -1, size: 1, shape: -1, food: -1, golden: false, slot: 0, x: 0, px: 0, laps: 0, wrongs: 0, ...base };
  // what differs without being the rule: every mix of the varied values turns up as the things are counted through
  let k = n;
  for (const [a, values] of vary) {
    t[a] = values[k % values.length]!;
    k = Math.floor(k / values.length);
  }
  Object.assign(t, own);
  return t;
}

/** What a food looks like among the toys, as it is drawn: apples and strawberries are red; an apple is round, a carrot a triangle, a strawberry a heart (-1: like none). */
export const LIKE: Readonly<Record<'hue' | 'shape', readonly number[]>> = { hue: [0, -1, 0, -1], shape: [0, 2, 4, -1] };

/**
 * A thing from the other cupboard: a toy among the food, a food among the toys. Never a food that a sign could be read
 * to ask for: a red apple does belong with the red things, whatever cupboard it came from.
 */
function stranger(s: GameState, food: boolean, signs: readonly Part[]): Thing {
  if (food) return make(s, { hue: randInt(s, DOMAIN.hue), shape: randInt(s, DOMAIN.shape) }, [], 0, {});
  const asked = (kind: number) => signs.some((p) => (['hue', 'shape'] as const).some((a) => p[a] !== undefined && p[a] === LIKE[a][kind]));
  const kinds = Array.from({ length: DOMAIN.food }, (_, i) => i).filter((kind) => !asked(kind));
  return make(s, { food: kinds[randInt(s, kinds.length)]! }, [], 0, {});
}

/** Two things that one sign asks for. */
const sameSign = (a: Thing, b: Thing, by: readonly Attr[]): boolean => by.every((k) => a[k] === b[k]);

/**
 * Deals a round: sets the state's containers (their signs), the table's places, the shelf's pace and whether sizes
 * differ, and returns the round's things in the order they lie (or ride).
 */
export function dealRound(s: GameState, def: RoundDef): Thing[] {
  const food = def.of ? def.of === 'food' : def.by.includes('food') || def.each === 'food';
  let things: Thing[] = [];
  let rules: Rule[] = [];
  const odd = def.other ?? 0;
  const last = s.bins.map((b) => b.rule);

  if (def.same) {
    // the same things, another rule: a container for each value they have
    for (const b of s.bins) for (const t of b.pile) things.push(t);
    things.sort((a, b) => a.id - b.id);
    const a = def.by[0]!;
    const values = [...new Set(things.map((t) => t[a]))].sort((x, y) => x - y);
    rules = values.map((v) => ruleOf({ [a]: v }));
    for (const t of things) { t.laps = 0; t.wrongs = 0; }
  } else {
    const m = Math.max(1, def.bins - (odd ? 1 : 0));
    const by = def.by;
    let own: Part[] = [];
    let spare: Part[] = [];
    // two containers that ask for the same thing in different numbers, where the signs count
    const pair = !!def.count && !def.counts && by.length === 1 && m >= 3;
    // sharing out: the containers are alike, and what they want is one of each kind
    const kinds = def.each ? order(s, def.each, Math.floor(def.things / m), def.fixed).slice(0, Math.floor(def.things / m)) : [];
    if (by.length === 0) own = Array.from({ length: m }, () => ({}));
    else if (by.length === 1) {
      const a = by[0]!;
      const distinct = pair ? m - 1 : m;
      const all = order(s, a, distinct, def.fixed, last);
      own = all.slice(0, distinct).map((v) => ({ [a]: v }));
      if (pair) own.splice(1, 0, { ...own[0] });
      spare = all.slice(distinct).map((v) => ({ [a]: v }));
    } else {
      // two attributes on a sign: two values of each make four signs; the first two differ in both
      const [a, b] = by as [Attr, Attr];
      const va = order(s, a, 2, undefined, last);
      const vb = order(s, b, 2, undefined, last);
      const grid: Part[] = [{ [a]: va[0], [b]: vb[0] }, { [a]: va[1], [b]: vb[1] }, { [a]: va[0], [b]: vb[1] }, { [a]: va[1], [b]: vb[0] }];
      own = grid.slice(0, m);
      spare = grid.slice(m);
    }
    const base: Part = food ? { food: randInt(s, DOMAIN.food) } : { hue: randInt(s, DOMAIN.hue), shape: randInt(s, DOMAIN.shape) };
    Object.assign(base, def.as);
    const vary = Object.entries(def.vary ?? {}).map(([a, k]) => [a as Attr, order(s, a as Attr, k).slice(0, k)] as const);

    const n = def.things - odd;
    const per = Math.floor(n / m);
    const counts = own.map((_, i) => def.counts?.[i] ?? per + (i < n - per * m ? 1 : 0));
    if (pair && counts[0] === counts[1] && counts[1]! > 1) { counts[0]!++; counts[1]!--; }
    let k = randInt(s, 6);
    own.forEach((part, i) => {
      for (let j = 0; j < counts[i]!; j++) things.push(make(s, base, vary, k++, def.each ? { [def.each]: kinds[j]! } : part));
      rules.push(ruleOf({ ...part, count: def.count || def.counts || def.each ? counts[i]! : 0, each: def.each ? { by: def.each, values: [...kinds].sort((x, y) => x - y) } : null }));
    });
    for (let j = 0; j < odd; j++) {
      things.push(spare.length && (by.length === 2 || def.near) ? make(s, base, vary, k++, spare[j % spare.length]!) : stranger(s, food, own));
    }
  }

  // (as made, all of a sign are together: in turn is the first of each, then the second of each)
  const group = def.march === 'turns' ? new Map(things.map((t, i) => [t, things.slice(0, i).filter((o) => sameSign(o, t, def.by)).length] as const)) : null;
  if (group) things.sort((a, b) => group.get(a)! - group.get(b)!);
  else if (!def.march) things = shuffle(s, things);
  if (!def.same && def.golden) {
    const lucky = shuffle(s, things.map((_, i) => i)).slice(0, def.golden);
    for (const i of lucky) things[i]!.golden = true;
  }
  things.forEach((t, i) => { t.slot = i; t.x = t.px = ENTRY - i * SPACING; });
  // sizes stand in order of size, as nesting cups do; everything else stands as the seed says
  // (and signs that only count stand as steps, from the fewest dots to the most)
  if (!(def.by.length === 1 && def.by[0] === 'size') && !(def.counts && !def.by.length)) shuffle(s, rules);
  if (odd) rules.push(ruleOf({ other: true }));

  s.bins = rules.map((rule) => ({ rule, pile: [] }));
  s.slots = things.length;
  s.shelf = def.shelf ?? 0;
  s.back = !!def.back;
  s.sized = things.some((t) => t.size !== things[0]!.size);
  const first = things[0]!;
  s.base = { shape: things.every((t) => t.shape === first.shape) ? first.shape : -1, food: things.every((t) => t.food === first.food) ? first.food : -1 };
  return things;
}

/** What the containers ask for, whatever their order: two rounds with the same have the same labels. */
export const signsOf = (s: GameState): string => s.bins.map((b) => JSON.stringify(b.rule)).sort().join();

/** How many things each round of a level has (a round of the same things has as many as the one before). */
export function roundThings(rounds: readonly RoundDef[]): number[] {
  const out: number[] = [];
  rounds.forEach((r, i) => out.push(r.same ? out[i - 1] ?? 0 : r.things));
  return out;
}
