/**
 * The generated questions (D-196): each maker is a pure function of the seeded stream, a grade (1 the gentlest, 8 the
 * hardest) and the language. What it asks is worked out, never looked up, so the right answer is right by
 * construction, and there is no end to them. A maker returns one question; the round's dealer (questions/draw.ts)
 * asks again when it has seen that one.
 *
 * A picture's words (`alt`) say what is drawn, item by item, never what it comes to: a row of apples is read out
 * apple by apple, so a child who listens counts them as a child who looks does; a clock is read as where its two hands
 * point. Where the answer would be the name itself, the words describe (a shape „with three straight sides”).
 */
import { rand, randInt, type HasRng } from '../../kit/rng';
import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import type { Question, Shape, Thing } from '../engine/types';
import {
  ALPHABET, COUNTABLE, DAYS, GROUPS, MONTHS, NAMEABLE, OPPOSITES, ORDER_WORDS, ORDINALS, RARE_LETTERS, RHYMES, SHAPES, SIDES, SYLLABLES, THINGS,
} from './words';

export type Maker = (r: HasRng, grade: number, L: Locale) => Question;

/* ---------------- small tools ---------------- */

const pick = <T>(r: HasRng, list: readonly T[]): T => list[randInt(r, list.length)]!;
/** A whole number from `a` to `b`, both included. */
const between = (r: HasRng, a: number, b: number): number => a + randInt(r, Math.max(1, b - a + 1));
export function shuffle<T>(r: HasRng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(r, i + 1);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}
/** `n` different ones of a list. */
const some = <T>(r: HasRng, list: readonly T[], n: number): T[] => shuffle(r, [...list]).slice(0, n);
const cap = (w: string, L: Locale): string => w.charAt(0).toLocaleUpperCase(L) + w.slice(1);
const count = (L: Locale, n: number, one: string, many: string) => (L === 'ro' ? roCount(n, one, many) : enCount(n, one, many));
const quote = (L: Locale, w: string) => (L === 'ro' ? `„${w}”` : `"${w}"`);

/** A question from its right answer and three wrong ones, dealt in a seeded order. */
export function deal(r: HasRng, q: Omit<Question, 'options' | 'right'>, right: string, wrong: readonly string[]): Question {
  const options = shuffle(r, [right, ...wrong.slice(0, 3)]);
  return { ...q, options, right: options.indexOf(right) };
}

/** Three wrong numbers near the right one: different from it and from each other, never under `min`. */
function near(r: HasRng, right: number, reach = 3, min = 0): string[] {
  const pool: number[] = [];
  for (let d = 1; pool.length < 3 || d <= reach; d++) {
    if (right - d >= min) pool.push(right - d);
    pool.push(right + d);
  }
  return some(r, pool, 3).map(String);
}
const numeric = (r: HasRng, q: Omit<Question, 'options' | 'right'>, right: number, reach = 3, min = 0): Question => deal(r, q, String(right), near(r, right, reach, min));
/** Wrong numbers from a list of likely slips, filled up with near ones. */
function slips(r: HasRng, right: number, likely: readonly number[], min = 0): string[] {
  const good = [...new Set(likely)].filter((n) => n !== right && n >= min);
  const out = some(r, good, 3);
  for (let d = 1; out.length < 3; d++) for (const n of [right + d, right - d]) if (out.length < 3 && n >= min && n !== right && !out.includes(n)) out.push(n);
  return out.map(String);
}

/* ---------------- pictures in words ---------------- */

const row = (L: Locale, thing: Thing, n: number, gone = 0): string => {
  const w = THINGS[L][thing].one;
  const some = (k: number) => Array.from({ length: k }, () => w).join(', ');
  if (gone <= 0) return some(n);
  // said so that the words need not agree with the thing's gender
  const out = L === 'ro' ? `Peste următoarele desene este trasă o linie: ${some(gone)}` : `The next ones are crossed out: ${some(gone)}`;
  return n > gone ? `${some(n - gone)}. ${out}` : out;
};
/** Rows of things, read item by item. */
function thingsAlt(L: Locale, rows: ReadonlyArray<{ thing: Thing; n: number; gone?: number }>): string {
  if (rows.length === 1) return `${cap(row(L, rows[0]!.thing, rows[0]!.n, rows[0]!.gone), L)}.`;
  const label = (i: number) => (L === 'ro' ? `Rândul ${i + 1}` : `Row ${i + 1}`);
  return rows.map((x, i) => `${label(i)}: ${row(L, x.thing, x.n, x.gone)}.`).join(' ');
}
/** `n` things in lines of at most `per`, the last `gone` of them crossed out. */
function lines(thing: Thing, n: number, per: number, gone = 0): Array<{ thing: Thing; n: number; gone?: number }> {
  const rows: Array<{ thing: Thing; n: number; gone?: number }> = [];
  for (let at = 0; at < n; at += per) {
    const size = Math.min(per, n - at);
    const out = Math.max(0, Math.min(size, at + size - (n - gone)));
    rows.push(out ? { thing, n: size, gone: out } : { thing, n: size });
  }
  return rows;
}

/* ---------------- numbers ---------------- */

/** „How many apples are there?”: a picture to count. */
const counting: Maker = (r, g, L) => {
  const thing = pick(r, COUNTABLE);
  const w = THINGS[L][thing];
  const n = between(r, 2, Math.min(20, 4 + 2 * g));
  const rows = lines(thing, n, 5);
  return numeric(r, {
    key: `count:${thing}:${n}`, idea: 'count',
    text: L === 'ro' ? `${w.how} ${w.many} sunt în desen?` : `How many ${w.many} are in the picture?`,
    why: L === 'ro' ? `Sunt ${roCount(n, w.one, w.many)}.` : `There are ${enCount(n, w.one, w.many)}.`,
    picture: { kind: 'things', rows },
    alt: `${cap(row(L, thing, n), L)}.`,
  }, n, 2, 1);
};

/** Four rows of different things: which are there the most of, or the fewest? */
const most: Maker = (r, g, L) => {
  const things = some(r, COUNTABLE, 4);
  const sizes = some(r, Array.from({ length: Math.min(8, 3 + g) }, (_, i) => i + 1), 4);
  const fewest = rand(r) < 0.4;
  const best = sizes.indexOf(fewest ? Math.min(...sizes) : Math.max(...sizes));
  const rows = things.map((thing, i) => ({ thing, n: sizes[i]! }));
  const w = THINGS[L][things[best]!];
  const n = sizes[best]!;
  const are = L === 'ro' ? (n === 1 ? 'Este' : 'Sunt') : (n === 1 ? 'There is' : 'There are');
  const tail = L === 'ro' ? (fewest ? 'cel mai mic număr din desen' : 'cel mai mare număr din desen') : (fewest ? 'the smallest number in the picture' : 'the biggest number in the picture');
  return deal(r, {
    key: `most:${fewest ? 'f' : 'm'}:${things.join()}:${sizes.join()}`, idea: 'most',
    text: L === 'ro' ? `Din care sunt cele mai ${fewest ? 'puține' : 'multe'} în desen?` : `Which are there the ${fewest ? 'fewest' : 'most'} of in the picture?`,
    why: `${are} ${count(L, n, w.one, w.many)}: ${tail}.`,
    picture: { kind: 'things', rows },
    alt: thingsAlt(L, rows),
  }, cap(w.many, L), things.filter((_, i) => i !== best).map((t) => cap(THINGS[L][t].many, L)));
};

const numberCap = (g: number) => (g <= 1 ? 10 : g === 2 ? 20 : g <= 4 ? 50 : 100);

/** Four numbers: which is the biggest, or the smallest? */
const bigger: Maker = (r, g, L) => {
  const four = some(r, Array.from({ length: numberCap(g) }, (_, i) => i + 1), 4);
  const small = rand(r) < 0.4;
  const best = small ? Math.min(...four) : Math.max(...four);
  return deal(r, {
    key: `bigger:${small ? 's' : 'b'}:${[...four].sort((a, b) => a - b).join()}`, idea: 'bigger',
    text: L === 'ro' ? `Care număr este cel mai ${small ? 'mic' : 'mare'}?` : `Which number is the ${small ? 'smallest' : 'biggest'}?`,
    why: L === 'ro' ? `${best} este cel mai ${small ? 'mic' : 'mare'} dintre cele patru numere.` : `${best} is the ${small ? 'smallest' : 'biggest'} of the four numbers.`,
  }, String(best), four.filter((n) => n !== best).map(String));
};

/** A number's neighbours: the one right after, the one right before, the one between two. */
const neighbour: Maker = (r, g, L) => {
  const n = between(r, 2, Math.min(99, 10 * g) - 1);
  const kind = g >= 3 && rand(r) < 0.3 ? 'between' : rand(r) < 0.5 ? 'after' : 'before';
  if (kind === 'between') {
    return numeric(r, {
      key: `next:between:${n}`, idea: 'next',
      text: L === 'ro' ? `Ce număr stă între ${n - 1} și ${n + 1}?` : `Which number sits between ${n - 1} and ${n + 1}?`,
      why: L === 'ro' ? `Numărăm: ${n - 1}, ${n}, ${n + 1}.` : `We count: ${n - 1}, ${n}, ${n + 1}.`,
    }, n, 3, 0);
  }
  const ans = kind === 'after' ? n + 1 : n - 1;
  return numeric(r, {
    key: `next:${kind}:${n}`, idea: 'next',
    text: L === 'ro'
      ? (kind === 'after' ? `Ce număr vine imediat după ${n}?` : `Ce număr vine chiar înainte de ${n}?`)
      : (kind === 'after' ? `Which number comes right after ${n}?` : `Which number comes right before ${n}?`),
    why: L === 'ro'
      ? (kind === 'after' ? `După ${n} vine ${ans}.` : `Înainte de ${n} vine ${ans}.`)
      : (kind === 'after' ? `After ${n} comes ${ans}.` : `Before ${n} comes ${ans}.`),
  }, ans, 3, 0);
};

/** Two groups of the same thing drawn: how many in all? */
const addPicture: Maker = (r, g, L) => {
  const thing = pick(r, COUNTABLE);
  const w = THINGS[L][thing];
  const total = between(r, 3, Math.min(12, 4 + 2 * g));
  const a = between(r, 1, Math.min(6, total - 1));
  const b = Math.min(6, total - a);
  const rows = [{ thing, n: a }, { thing, n: b }];
  return numeric(r, {
    key: `addpic:${thing}:${a}+${b}`, idea: 'addpic',
    text: L === 'ro'
      ? `${cap(roCount(a, w.one, w.many), L)} și încă ${roCount(b, w.one, w.many)}. ${w.how} ${w.many} sunt în total?`
      : `${cap(enCount(a, w.one, w.many), L)} and ${enCount(b, w.one, w.many)} more. How many ${w.many} are there in all?`,
    why: `${a} + ${b} = ${a + b}.`,
    picture: { kind: 'things', rows },
    alt: thingsAlt(L, rows),
  }, a + b, 2, 1);
};

/** Things drawn, some crossed out: how many are left? */
const subPicture: Maker = (r, g, L) => {
  const thing = pick(r, COUNTABLE);
  const w = THINGS[L][thing];
  const a = between(r, 3, Math.min(12, 4 + 2 * g));
  const b = between(r, 1, a - 1);
  const rows = lines(thing, a, 6, b);
  return numeric(r, {
    key: `subpic:${thing}:${a}-${b}`, idea: 'subpic',
    text: L === 'ro'
      ? `Din ${roCount(a, w.one, w.many)} luăm ${b}. ${w.how} ${w.many} rămân?`
      : `Take ${b} away from ${enCount(a, w.one, w.many)}. How many ${w.many} are left?`,
    why: `${a} − ${b} = ${a - b}.`,
    picture: { kind: 'things', rows },
    alt: `${cap(row(L, thing, a, b), L)}.`,
  }, a - b, 2, 0);
};

const sumCap = (g: number) => (g <= 2 ? 10 : g <= 4 ? 20 : g <= 6 ? 50 : 100);

/** A sum in numbers; from grade 5 also a sum with a number missing. */
const adding: Maker = (r, g, L) => {
  const s = between(r, g <= 2 ? 3 : 6, sumCap(g));
  const a = between(r, 1, s - 1);
  const b = s - a;
  if (g >= 5 && rand(r) < 0.3) {
    return deal(r, {
      key: `add:${a}+?=${s}`, idea: 'add',
      text: L === 'ro' ? `Ce număr lipsește? ${a} + ? = ${s}` : `Which number is missing? ${a} + ? = ${s}`,
      why: `${a} + ${b} = ${s}.`,
    }, String(b), slips(r, b, [b + 1, b - 1, b + 10, b - 10, s], 0));
  }
  return deal(r, {
    key: `add:${a}+${b}`, idea: 'add',
    text: L === 'ro' ? `Cât face ${a} + ${b}?` : `What is ${a} + ${b}?`,
    why: `${a} + ${b} = ${s}.`,
  }, String(s), slips(r, s, [s + 1, s - 1, s + 2, s - 2, s + 10, s - 10], 1));
};

const takingAway: Maker = (r, g, L) => {
  const a = between(r, g <= 2 ? 3 : 6, sumCap(g));
  const b = between(r, 1, a - 1);
  const d = a - b;
  return deal(r, {
    key: `sub:${a}-${b}`, idea: 'sub',
    text: L === 'ro' ? `Cât face ${a} − ${b}?` : `What is ${a} − ${b}?`,
    why: `${a} − ${b} = ${d}.`,
  }, String(d), slips(r, d, [d + 1, d - 1, d + 2, d - 2, d + 10, d - 10, a + b], 0));
};

const doubling: Maker = (r, g, L) => {
  const n = between(r, 1, Math.min(50, 5 * g));
  return deal(r, {
    key: `double:${n}`, idea: 'double',
    text: L === 'ro' ? `Care este dublul lui ${n}?` : `What is double ${n}?`,
    why: L === 'ro' ? `Dublul lui ${n} este ${n} + ${n} = ${2 * n}.` : `Double ${n} is ${n} + ${n} = ${2 * n}.`,
  }, String(2 * n), slips(r, 2 * n, [2 * n + 2, 2 * n - 2, n + 2, 2 * n + 1, 2 * n - 1, n + 10], 1));
};

const halving: Maker = (r, g, L) => {
  const n = between(r, 1, Math.min(50, 5 * g));
  const m = 2 * n;
  return deal(r, {
    key: `halve:${m}`, idea: 'halve',
    text: L === 'ro' ? `Care este jumătatea lui ${m}?` : `What is half of ${m}?`,
    why: L === 'ro' ? `${n} + ${n} = ${m}, deci jumătatea lui ${m} este ${n}.` : `${n} + ${n} = ${m}, so half of ${m} is ${n}.`,
  }, String(n), slips(r, n, [n + 1, n - 1, n + 2, n - 2, m - 2, n + 5], 1));
};

const tables = (g: number): readonly number[] => (g <= 3 ? [2, 5, 10] : g <= 5 ? [2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10]);

const times: Maker = (r, g, L) => {
  const a = pick(r, tables(g));
  const b = between(r, 2, g <= 3 ? 6 : 10);
  const p = a * b;
  return deal(r, {
    key: `times:${a}x${b}`, idea: 'times',
    text: L === 'ro' ? `Cât face ${a} × ${b}?` : `What is ${a} × ${b}?`,
    why: `${a} × ${b} = ${p}.`,
  }, String(p), slips(r, p, [p + a, p - a, p + b, p - b, a + b, p + 1, p - 1], 1));
};

/** Sharing equally: as a division, or as a little story of things and friends. */
const sharing: Maker = (r, g, L) => {
  const d = pick(r, tables(g));
  const q = between(r, 2, g <= 3 ? 6 : 10);
  const n = d * q;
  const wrong = slips(r, q, [q + 1, q - 1, q + 2, d, n - d, q * 2], 1);
  const why = L === 'ro' ? `${n} : ${d} = ${q}, pentru că ${q} × ${d} = ${n}.` : `${n} ÷ ${d} = ${q}, because ${q} × ${d} = ${n}.`;
  if (rand(r) < 0.4) {
    const w = THINGS[L][pick(r, COUNTABLE)];
    return deal(r, {
      key: `share:${n}/${d}`, idea: 'share',
      text: L === 'ro'
        ? `${cap(roCount(n, w.one, w.many), L)} se împart egal la ${d} prieteni. ${w.how} ${w.many} primește fiecare?`
        : `${cap(enCount(n, w.one, w.many), L)} are shared equally among ${d} friends. How many ${w.many} does each one get?`,
      why,
    }, String(q), wrong);
  }
  return deal(r, { key: `share:${n}/${d}`, idea: 'share', text: L === 'ro' ? `Cât face ${n} : ${d}?` : `What is ${n} ÷ ${d}?`, why }, String(q), wrong);
};

/** A row of numbers that grows or shrinks by the same step: what comes next? */
const sequence: Maker = (r, g, L) => {
  const d = pick(r, g <= 2 ? [1, 2] : g <= 4 ? [2, 5, 10] : g <= 6 ? [3, 4, 5, 10] : [3, 4, 6, 7, 8, 9]);
  const down = g >= 5 && rand(r) < 0.35;
  const first = down ? d * between(r, 5, 10) + between(r, 0, d - 1) : between(r, g <= 2 ? 1 : 0, g <= 4 ? d : 2 * d);
  const terms = Array.from({ length: 4 }, (_, i) => first + (down ? -1 : 1) * d * i);
  const last = terms[3]!;
  const ans = last + (down ? -d : d);
  const shown = terms.join(', ');
  return deal(r, {
    key: `seq:${shown}`, idea: 'seq',
    text: L === 'ro' ? `Ce număr urmează? ${shown}, …` : `Which number comes next? ${shown}, …`,
    why: L === 'ro'
      ? `Șirul ${down ? 'scade' : 'crește'} din ${d} în ${d}: după ${last} vine ${ans}.`
      : `The row goes ${down ? 'down' : 'up'} by ${d} each time: after ${last} comes ${ans}.`,
  }, String(ans), slips(r, ans, [ans + 1, ans - 1, ans + d, ans - d, last, ans + 2], 0));
};

/* ---------------- shapes ---------------- */

const SHAPE_ALT: Record<Locale, Partial<Record<Shape, string>>> = {
  ro: {
    circle: 'O formă rotundă, fără colțuri.',
    triangle: 'O formă cu 3 laturi drepte.',
    square: 'O formă cu 4 laturi drepte, toate la fel de lungi.',
    rectangle: 'O formă cu 4 laturi drepte: două lungi și două scurte.',
    pentagon: 'O formă cu 5 laturi drepte.',
    hexagon: 'O formă cu 6 laturi drepte.',
  },
  en: {
    circle: 'A round shape with no corners.',
    triangle: 'A shape with 3 straight sides.',
    square: 'A shape with 4 straight sides, all the same length.',
    rectangle: 'A shape with 4 straight sides: two long and two short.',
    pentagon: 'A shape with 5 straight sides.',
    hexagon: 'A shape with 6 straight sides.',
  },
};

function shapeFact(L: Locale, shape: Shape): string {
  const s = SHAPES[L][shape];
  const k = SIDES[shape];
  if (shape === 'circle') return L === 'ro' ? 'Un cerc este rotund și nu are colțuri.' : 'A circle is round and has no corners.';
  if (shape === 'square') return L === 'ro' ? 'Un pătrat are 4 laturi la fel de lungi și 4 colțuri.' : 'A square has 4 sides of the same length and 4 corners.';
  if (shape === 'rectangle') return L === 'ro' ? 'Un dreptunghi are 4 laturi, două lungi și două scurte, și 4 colțuri.' : 'A rectangle has 4 sides, two long and two short, and 4 corners.';
  return L === 'ro' ? `${cap(s.a, L)} are ${k} laturi și ${k} colțuri.` : `${cap(s.a, L)} has ${k} sides and ${k} corners.`;
}

/**
 * Shapes by name, by their sides and by their corners. A square is never set against a rectangle or a diamond as a
 * wrong answer: a square is both, and a question here has one right answer.
 */
const shapes: Maker = (r, g, L) => {
  const known: Shape[] = g <= 1 ? ['circle', 'square', 'triangle', 'rectangle'] : ['circle', 'square', 'triangle', 'rectangle', 'pentagon', 'hexagon'];
  const sided = known.filter((s) => s !== 'circle');
  const kind = pick(r, g <= 1 ? ['name', 'name', 'sides'] : ['name', 'sides', 'corners', 'which']);
  const name = (s: Shape) => cap(SHAPES[L][s].name, L);
  if (kind === 'name') {
    const shape = pick(r, known);
    const others = (['circle', 'square', 'triangle', 'rectangle', 'pentagon', 'hexagon'] as Shape[]).filter((s) => s !== shape && !(shape === 'square' && s === 'rectangle'));
    return deal(r, {
      key: `shape:name:${shape}`, idea: 'shape',
      text: L === 'ro' ? 'Ce formă este desenată?' : 'Which shape is drawn?',
      why: shapeFact(L, shape),
      picture: { kind: 'shape', shape },
      alt: SHAPE_ALT[L][shape]!,
    }, name(shape), some(r, others, 3).map(name));
  }
  if (kind === 'which') {
    const shape = pick(r, sided.filter((s) => SIDES[s] !== 4));
    const k = SIDES[shape]!;
    const others = (['circle', 'square', 'triangle', 'pentagon', 'hexagon'] as Shape[]).filter((s) => s !== shape);
    return deal(r, {
      key: `shape:which:${shape}`, idea: 'shape',
      text: L === 'ro' ? `Care formă are ${k} laturi?` : `Which shape has ${k} sides?`,
      why: shapeFact(L, shape),
    }, name(shape), some(r, others, 3).map(name));
  }
  const shape = pick(r, sided);
  const k = SIDES[shape]!;
  const a = SHAPES[L][shape].a;
  return deal(r, {
    key: `shape:${kind}:${shape}`, idea: 'shape',
    text: L === 'ro' ? `Câte ${kind === 'sides' ? 'laturi' : 'colțuri'} are ${a}?` : `How many ${kind === 'sides' ? 'sides' : 'corners'} does ${a} have?`,
    why: shapeFact(L, shape),
    picture: { kind: 'shape', shape },
    alt: `${cap(a, L)}.`,
  }, String(k), some(r, ['3', '4', '5', '6', '8'].filter((n) => n !== String(k)), 3));
};

/** The shapes a pattern is made of: each has its own colour in the picture, so the shape alone tells them apart. */
const PATTERN_SHAPES: readonly Shape[] = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'];
/** A pattern's unit as places in a list of shapes, by grade: AB, then AAB and ABB, then ABC, then longer ones. */
const UNITS: ReadonlyArray<readonly number[]> = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2], [0, 0, 1, 1], [0, 1, 0, 2]];

const pattern: Maker = (r, g, L) => {
  const unit = UNITS[between(r, 0, Math.min(UNITS.length - 1, g <= 1 ? 0 : g <= 2 ? 2 : g <= 4 ? 3 : 5))]!;
  const used = some(r, PATTERN_SHAPES, 4);
  // two whole turns of the unit and a part of the third, so the rule is seen twice before it is asked for
  const shown = 2 * unit.length + between(r, 0, unit.length - 1);
  const row = Array.from({ length: shown }, (_, i) => used[unit[i % unit.length]!]!);
  const ans = used[unit[shown % unit.length]!]!;
  const name = (s: Shape) => SHAPES[L][s].name;
  const rule = unit.map((i) => name(used[i]!)).join(', ');
  return deal(r, {
    key: `pattern:${row.join()}`, idea: 'pattern',
    text: L === 'ro' ? 'Ce formă urmează în șir?' : 'Which shape comes next in the row?',
    why: L === 'ro' ? `Șirul repetă mereu: ${rule}.` : `The row keeps repeating: ${rule}.`,
    picture: { kind: 'pattern', shapes: row },
    alt: L === 'ro' ? `Un șir de forme: ${row.map(name).join(', ')}, apoi un loc gol.` : `A row of shapes: ${row.map(name).join(', ')}, then an empty place.`,
  }, cap(name(ans), L), used.filter((s) => s !== ans).map((s) => cap(name(s), L)));
};

const MARKS: readonly Shape[] = ['circle', 'square', 'triangle', 'star'];

/** Four ribbons made of little squares, each with its mark: the longest, or the shortest. */
const ribbons: Maker = (r, g, L) => {
  const lengths = g <= 2 ? some(r, [2, 4, 6, 8, 10], 4) : some(r, [2, 3, 4, 5, 6, 7, 8, 9, 10], 4);
  const marks = shuffle(r, [...MARKS]);
  const short = rand(r) < 0.4;
  const best = lengths.indexOf(short ? Math.min(...lengths) : Math.max(...lengths));
  const name = (s: Shape) => SHAPES[L][s].name;
  const one = (s: Shape) => (L === 'ro' ? `Cea cu ${name(s)}` : `The one with the ${name(s)}`);
  const list = marks.map((m, i) => (L === 'ro' ? `cu ${name(m)}: ${lengths[i]}` : `with the ${name(m)}: ${lengths[i]}`)).join('; ');
  return deal(r, {
    key: `ribbons:${short ? 's' : 'l'}:${marks.join()}:${lengths.join()}`, idea: 'ribbons',
    text: L === 'ro' ? `Care panglică este cea mai ${short ? 'scurtă' : 'lungă'}?` : `Which ribbon is the ${short ? 'shortest' : 'longest'}?`,
    why: L === 'ro'
      ? `Panglica cu ${name(marks[best]!)} are ${roCount(lengths[best]!, 'pătrățel', 'pătrățele')}: cele mai ${short ? 'puține' : 'multe'}.`
      : `The ribbon with the ${name(marks[best]!)} has ${lengths[best]} squares: the ${short ? 'fewest' : 'most'}.`,
    picture: { kind: 'ribbons', ribbons: marks.map((mark, i) => ({ mark, length: lengths[i]! })) },
    alt: L === 'ro' ? `Patru panglici făcute din pătrățele, fiecare cu semnul ei; ${list}.` : `Four ribbons made of little squares, each with its mark; ${list}.`,
  }, one(marks[best]!), marks.filter((_, i) => i !== best).map(one));
};

/** Four words, three of a kind: which one does not belong? */
const oddOne: Maker = (r, _g, L) => {
  const groups = GROUPS[L];
  const ids = Object.keys(groups);
  const home = pick(r, ids);
  const away = pick(r, ids.filter((id) => id !== home && groups[home]!.near !== id));
  const three = some(r, groups[home]!.words, 3);
  const odd = pick(r, groups[away]!.words);
  return deal(r, {
    key: `odd:${odd}:${[...three].sort().join()}`, idea: 'odd',
    text: L === 'ro' ? 'Care cuvânt nu se potrivește cu celelalte?' : 'Which word does not belong with the others?',
    why: L === 'ro'
      ? `${quote(L, cap(odd, L))} este ${groups[away]!.one}; celelalte sunt ${groups[home]!.many}.`
      : `${quote(L, cap(odd, L))} is ${groups[away]!.one}; the others are ${groups[home]!.many}.`,
  }, cap(odd, L), three.map((w) => cap(w, L)));
};

/* ---------------- time ---------------- */

const hourText = (L: Locale, h: number, half: boolean): string =>
  (L === 'ro' ? (half ? `${h} și jumătate` : `Ora ${h} fix`) : (half ? `Half past ${h}` : `${h} o'clock`));

/** A clock's face on the hour; from grade 2 on the half hour too. */
const clock: Maker = (r, g, L) => {
  const h = between(r, 1, 12);
  const half = g >= 2 && rand(r) < 0.5;
  const after = (h % 12) + 1;
  const before = ((h + 10) % 12) + 1;
  const likely = [hourText(L, after, half), hourText(L, before, half), hourText(L, h, !half), hourText(L, after, !half), hourText(L, before, !half)];
  const wrong = some(r, [...new Set(likely)].filter((t) => t !== hourText(L, h, half)), 3);
  return deal(r, {
    key: `clock:${h}:${half ? 30 : 0}`, idea: 'clock',
    text: L === 'ro' ? 'Cât arată ceasul?' : 'What time does the clock show?',
    why: L === 'ro'
      ? (half ? `Limba mare arată spre 6, iar cea mică a trecut de ${h}: este ${h} și jumătate.` : `Limba mică arată spre ${h}, iar cea mare spre 12: este ora ${h} fix.`)
      : (half ? `The long hand points to 6 and the short hand is past ${h}: it is half past ${h}.` : `The short hand points to ${h} and the long hand to 12: it is ${h} o'clock.`),
    picture: { kind: 'clock', hour: h, minute: half ? 30 : 0 },
    alt: L === 'ro'
      ? (half ? `Un ceas cu limbi: limba mică este între ${h} și ${after}, limba mare arată spre 6.` : `Un ceas cu limbi: limba mică arată spre ${h}, limba mare spre 12.`)
      : (half ? `A clock with hands: the short hand is between ${h} and ${after}, the long hand points to 6.` : `A clock with hands: the short hand points to ${h}, the long hand to 12.`),
  }, hourText(L, h, half), wrong);
};

/** The days of the week in their order: the day after, the day before, and (more often as the grade grows) two days on. */
const days: Maker = (r, g, L) => {
  const d = DAYS[L];
  const i = randInt(r, 7);
  const kind = rand(r) < (g >= 4 ? 0.35 : 0.2) ? 'two' : rand(r) < 0.5 ? 'after' : 'before';
  const at = (n: number) => d[((i + n) % 7 + 7) % 7]!;
  const ans = kind === 'after' ? at(1) : kind === 'before' ? at(-1) : at(2);
  const text = L === 'ro'
    ? (kind === 'after' ? `Ce zi vine imediat după ${at(0)}?` : kind === 'before' ? `Ce zi este chiar înainte de ${at(0)}?` : `Ce zi este la două zile după ${at(0)}?`)
    : (kind === 'after' ? `Which day comes right after ${at(0)}?` : kind === 'before' ? `Which day comes right before ${at(0)}?` : `Which day is two days after ${at(0)}?`);
  const why = L === 'ro'
    ? (kind === 'after' ? `După ${at(0)} vine ${ans}.` : kind === 'before' ? `Înainte de ${at(0)} este ${ans}.` : `După ${at(0)} vin ${at(1)} și apoi ${ans}.`)
    : (kind === 'after' ? `After ${at(0)} comes ${ans}.` : kind === 'before' ? `Before ${at(0)} comes ${ans}.` : `After ${at(0)} come ${at(1)} and then ${ans}.`);
  return deal(r, { key: `day:${kind}:${i}`, idea: 'day', text, why }, cap(ans, L), some(r, d.filter((x) => x !== ans && x !== at(0)), 3).map((x) => cap(x, L)));
};

/** The months of the year in their order: the one after, the one before, and which one a month is. */
const months: Maker = (r, g, L) => {
  const m = MONTHS[L];
  const i = randInt(r, 12);
  const kind = g >= 3 ? pick(r, ['after', 'before', 'nth', 'which'] as const) : pick(r, ['after', 'before'] as const);
  const month = (n: number) => m[((n % 12) + 12) % 12]!;
  if (kind === 'nth' || kind === 'which') {
    const ord = ORDINALS[L];
    const why = L === 'ro' ? `${cap(month(i), L)} este ${ord[i]} lună a anului.` : `${month(i)} is ${ord[i]} month of the year.`;
    if (kind === 'nth') {
      const wrong = [i - 3, i - 2, i - 1, i + 1, i + 2, i + 3].filter((n) => n >= 0 && n < 12);
      return deal(r, {
        key: `month:nth:${i}`, idea: 'month',
        text: L === 'ro' ? `A câta lună a anului este ${month(i)}?` : `Which month of the year is ${month(i)}?`,
        why,
      }, cap(ord[i]!, L), some(r, wrong, 3).map((n) => cap(ord[n]!, L)));
    }
    return deal(r, {
      key: `month:which:${i}`, idea: 'month',
      text: L === 'ro' ? `Care este ${ord[i]} lună a anului?` : `Which is ${ord[i]} month of the year?`,
      why,
    }, cap(month(i), L), some(r, m.filter((x) => x !== month(i)), 3).map((x) => cap(x, L)));
  }
  const ans = kind === 'after' ? month(i + 1) : month(i - 1);
  return deal(r, {
    key: `month:${kind}:${i}`, idea: 'month',
    text: L === 'ro'
      ? (kind === 'after' ? `Ce lună vine imediat după ${month(i)}?` : `Ce lună este chiar înainte de ${month(i)}?`)
      : (kind === 'after' ? `Which month comes right after ${month(i)}?` : `Which month comes right before ${month(i)}?`),
    why: L === 'ro'
      ? (kind === 'after' ? `După ${month(i)} vine ${ans}.` : `Înainte de ${month(i)} este ${ans}.`)
      : (kind === 'after' ? `After ${month(i)} comes ${ans}.` : `Before ${month(i)} comes ${ans}.`),
  }, cap(ans, L), some(r, m.filter((x) => x !== ans && x !== month(i)), 3).map((x) => cap(x, L)));
};

/* ---------------- words and letters (each language its own) ---------------- */

/** A letter's neighbour in the alphabet. */
const letterNext: Maker = (r, _g, L) => {
  const abc = [...ALPHABET[L]];
  const rare = RARE_LETTERS[L];
  const before = rand(r) < 0.4;
  let i = 0;
  for (let n = 0; n < 40; n++) {
    i = between(r, 1, abc.length - 2);
    if (!rare.includes(abc[i]!) && !rare.includes(abc[i + 1]!) && !rare.includes(abc[i - 1]!)) break;
  }
  const letter = abc[i]!;
  const ans = abc[before ? i - 1 : i + 1]!;
  const wrong = [i - 3, i - 2, i - 1, i + 1, i + 2, i + 3].map((n) => abc[n]).filter((c): c is string => !!c && c !== ans && c !== letter);
  return deal(r, {
    key: `letter:${before ? 'b' : 'a'}:${letter}`, idea: 'letter',
    text: L === 'ro'
      ? (before ? `Ce literă este chiar înainte de ${letter} în alfabet?` : `Ce literă vine imediat după ${letter} în alfabet?`)
      : (before ? `Which letter comes right before ${letter} in the alphabet?` : `Which letter comes right after ${letter} in the alphabet?`),
    why: L === 'ro'
      ? `În alfabet: ${abc.slice(Math.max(0, i - 1), i + 2).join(', ')}.`
      : `In the alphabet: ${abc.slice(Math.max(0, i - 1), i + 2).join(', ')}.`,
  }, ans, some(r, wrong, 3));
};

/** Four words: which comes first in alphabetical order? From grade 5 two of them start with the same letter. */
const alphabetical: Maker = (r, g, L) => {
  const words = ORDER_WORDS[L];
  let four: string[] = [];
  for (let n = 0; n < 60; n++) {
    four = some(r, words, 4);
    const firsts = new Set(four.map((w) => w[0]));
    const sorted = [...four].sort();
    const tie = sorted[0]![0] === sorted[1]![0];
    if (g >= 5 ? firsts.size === 3 && tie && sorted[0]![1] !== sorted[1]![1] : firsts.size === 4) break;
  }
  const sorted = [...four].sort();
  return deal(r, {
    key: `alpha:${sorted.join()}`, idea: 'alpha',
    text: L === 'ro' ? 'Care cuvânt este primul în ordine alfabetică?' : 'Which word comes first in alphabetical order?',
    why: L === 'ro' ? `În ordine alfabetică: ${sorted.join(', ')}.` : `In alphabetical order: ${sorted.join(', ')}.`,
  }, sorted[0]!, sorted.slice(1));
};

/** Letters that sound alike at the start of a word: never offered against each other. */
const ALIKE = ['CKQ', 'IÎY', 'SȘ', 'TȚ', 'AĂÂ', 'VW', 'GJ'];

/** A drawn thing: which letter does its name start with? */
const firstLetter: Maker = (r, _g, L) => {
  const thing = pick(r, NAMEABLE);
  const word = THINGS[L][thing].one;
  const first = word.charAt(0).toLocaleUpperCase(L);
  const alike = ALIKE.find((set) => set.includes(first)) ?? first;
  const letters = [...'ABCDEFGHILMNOPRSTUV'].filter((c) => !alike.includes(c));
  return deal(r, {
    key: `first:${thing}`, idea: 'first',
    text: L === 'ro' ? 'Cu ce literă începe numele lucrului din desen?' : 'Which letter does the name of the thing in the picture start with?',
    why: L === 'ro' ? `Cuvântul ${quote(L, word)} începe cu litera ${first}.` : `The word ${quote(L, word)} starts with the letter ${first}.`,
    picture: { kind: 'thing', thing },
    alt: L === 'ro' ? `Desenul arată: ${word}.` : `The picture shows: ${word}.`,
  }, first, some(r, letters, 3));
};

const syllables: Maker = (r, g, L) => {
  const all = SYLLABLES[L];
  const most = g <= 2 ? 3 : g <= 4 ? 4 : 5;
  const cut = pick(r, all.filter((w) => w.split('-').length <= most));
  const word = cut.replace(/-/g, '');
  const n = cut.split('-').length;
  const base = n <= 4 && rand(r) < 0.6 ? 1 : 2;
  const four = [base, base + 1, base + 2, base + 3];
  return deal(r, {
    key: `syll:${word}`, idea: 'syll',
    text: L === 'ro' ? `Câte silabe are cuvântul ${quote(L, word)}?` : `How many syllables does the word ${quote(L, word)} have?`,
    why: L === 'ro'
      ? (n === 1 ? `${cap(quote(L, word), L)} se spune dintr-o suflare: are o silabă.` : `Se desparte așa: ${cut}. Are ${roCount(n, 'silabă', 'silabe')}.`)
      : (n === 1 ? `${quote(L, word)} is said in one beat: it has 1 syllable.` : `Say it in beats: ${cut}. That makes ${n} syllables.`),
  }, String(n), four.filter((x) => x !== n).map(String));
};

const opposites: Maker = (r, _g, L) => {
  const families = OPPOSITES[L];
  const ids = Object.keys(families);
  const home = pick(r, ids);
  const pair = pick(r, families[home]!);
  const back = pair[2] !== false && rand(r) < 0.5;
  const word = back ? pair[1] : pair[0];
  const ans = back ? pair[0] : pair[1];
  const others = ids.filter((id) => id !== home).flatMap((id) => families[id]!.flatMap((p) => [p[0], p[1]])).filter((w) => w !== ans && w !== word);
  return deal(r, {
    key: `opp:${word}`, idea: 'opp',
    text: L === 'ro' ? `Care este opusul cuvântului ${quote(L, word)}?` : `What is the opposite of ${quote(L, word)}?`,
    why: L === 'ro' ? `Opusul lui ${quote(L, word)} este ${quote(L, ans)}.` : `The opposite of ${quote(L, word)} is ${quote(L, ans)}.`,
  }, cap(ans, L), some(r, [...new Set(others)], 3).map((w) => cap(w, L)));
};

const rhymes: Maker = (r, _g, L) => {
  const families = RHYMES[L];
  const home = randInt(r, families.length);
  // a word is always asked with the same partner, so its key is the word alone and no round asks it twice
  const family = families[home]!;
  const at = randInt(r, family.length);
  const [word, ans] = [family[at]!, family[(at + 1) % family.length]!];
  const others = [...new Set(families.filter((_, i) => i !== home).flat())];
  return deal(r, {
    key: `rhyme:${word}`, idea: 'rhyme',
    text: L === 'ro' ? `Care cuvânt rimează cu ${quote(L, word)}?` : `Which word rhymes with ${quote(L, word)}?`,
    why: L === 'ro' ? `${cap(quote(L, word), L)} și ${quote(L, ans)} se termină la fel: rimează.` : `${quote(L, word)} and ${quote(L, ans)} end with the same sound: they rhyme.`,
  }, cap(ans, L), some(r, others, 3).map((w) => cap(w, L)));
};

/** Every maker by its name: a round's ideas name them (engine/levels.ts). */
export const MAKERS: Record<string, Maker> = {
  count: counting, most, bigger, next: neighbour, addpic: addPicture, subpic: subPicture, add: adding, sub: takingAway,
  double: doubling, halve: halving, times, share: sharing, seq: sequence,
  shape: shapes, pattern, ribbons, odd: oddOne,
  clock, day: days, month: months,
  letter: letterNext, alpha: alphabetical, first: firstLetter, syll: syllables, opp: opposites, rhyme: rhymes,
};

