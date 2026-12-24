/**
 * The round's dealer (D-196): which questions a round asks. A pure function of the level, the language, the seed and
 * the bank of facts, so the same numbers always deal the same round, and another seed deals another.
 *
 * The round's places are shared evenly among the level's ideas. No question comes twice in a round, and none of the
 * round before (`avoid`) comes back while there is another to ask, but for a few of those missed in a round just lost
 * (`again`), so that what a child has just learned helps it on the next try. Should the bank of facts be missing (it is fetched
 * apart, and a fetch can fail), the generated questions fill its places: a round can always be played.
 */
import { randInt, type HasRng } from '../../kit/rng';
import type { Locale } from '../../kit/types';
import type { LevelDef, Question } from '../engine/types';
import type { Bank, Fact } from './bank';
import { deal, MAKERS, shuffle } from './gen';

export interface DrawOptions {
  locale: Locale;
  seed: number;
  bank: Bank;
  /** The keys of the round played just before: not asked again while others are left. */
  avoid?: ReadonlySet<string>;
  /** The questions missed in a round just lost: a few of them come back, whatever `avoid` says. */
  again?: readonly Question[];
}

/** How many of the missed questions come back on the next try: the facts were just read, and knowing them now counts. */
export const BACK = 3;

/** How often a maker is asked again for a question not yet seen, before a seen one of the round before is let in. */
const TRIES = 40;
/** What stands in for a missing subject of the bank. */
const SPARE: readonly string[] = ['count', 'add', 'sub', 'seq', 'shape', 'pattern', 'odd', 'day', 'month', 'opp'];

const fromFact = (r: HasRng, fact: Fact, idea: string): Question => deal(r, { key: fact.id, idea, text: fact.q, why: fact.why }, fact.right, fact.wrong);

/** A question's answers in another order. */
function anew(r: HasRng, q: Question): Pick<Question, 'options' | 'right'> {
  const options = shuffle(r, [...q.options]);
  return { options, right: options.indexOf(q.options[q.right]!) };
}

function generated(r: HasRng, source: string, grade: number, L: Locale, used: ReadonlySet<string>, avoid: ReadonlySet<string>): Question | null {
  const make = MAKERS[source];
  if (!make) return null;
  let spare: Question | null = null;
  for (let i = 0; i < TRIES * 2; i++) {
    const q = make(r, grade, L);
    if (used.has(q.key)) continue;
    if (!avoid.has(q.key)) return q;
    spare ??= q;
    if (i >= TRIES) break;
  }
  return spare;
}

function curated(r: HasRng, source: string, bank: Bank, used: ReadonlySet<string>, avoid: ReadonlySet<string>): Question | null {
  const facts = bank.get(source);
  if (!facts) return null;
  const fresh = facts.filter((f) => !used.has(f.id));
  const best = fresh.filter((f) => !avoid.has(f.id));
  const pool = best.length > 0 ? best : fresh;
  return pool.length > 0 ? fromFact(r, pool[randInt(r, pool.length)]!, source) : null;
}

/** One question from a source: a maker's name or a subject of the bank. */
function one(r: HasRng, source: string, grade: number, o: DrawOptions, used: ReadonlySet<string>, avoid: ReadonlySet<string>): Question | null {
  return source in MAKERS ? generated(r, source, grade, o.locale, used, avoid) : curated(r, source, o.bank, used, avoid);
}

/** The questions of a round, in the order they are asked. */
export function drawRound(level: LevelDef, o: DrawOptions): Question[] {
  const r: HasRng = { rng: o.seed | 0 };
  const avoid = o.avoid ?? new Set<string>();
  const used = new Set<string>();
  const out: Question[] = [];
  const take = (q: Question | null): boolean => {
    if (!q) return false;
    used.add(q.key);
    out.push(q);
    return true;
  };

  // What was missed comes back first, its answers dealt anew.
  for (const q of shuffle(r, [...(o.again ?? [])]).slice(0, BACK)) take({ ...q, ...anew(r, q) });
  const back = out.length;

  // The other places, idea by idea in turn, starting from a seeded one so that the odd place moves about.
  const ideas = level.ideas;
  const start = randInt(r, ideas.length);
  const turns = ideas.map((sources) => ({ sources: shuffle(r, [...sources]), at: 0 }));
  for (let i = 0; i < level.questions - back; i++) {
    const idea = turns[(start + i) % turns.length]!;
    const grade = level.climb ? 1 + Math.round(((level.grade - 1) * (back + i)) / (level.questions - 1)) : level.grade;
    let done = false;
    for (let k = 0; k < idea.sources.length && !done; k++) done = take(one(r, idea.sources[(idea.at + k) % idea.sources.length]!, grade, o, used, avoid));
    idea.at++;
    // A source that has run dry, or a bank that did not arrive: a generated question takes the place.
    for (let k = 0; k < SPARE.length * 2 && !done; k++) done = take(generated(r, SPARE[randInt(r, SPARE.length)]!, grade, o.locale, used, avoid));
  }
  return level.climb ? out : shuffle(r, out);
}

/** The keys of a round, for the next one to avoid. */
export const keysOf = (questions: readonly Question[]): Set<string> => new Set(questions.map((q) => q.key));

/**
 * What the game keeps between plays (`saves.istetii`, D-204: it was kept in the tab alone, so a new visit could begin
 * with the questions the last one ended on): the keys of the last round's questions, and nothing about the answers.
 */
export interface QuizSave { asked: string[] }
export function readSave(raw: unknown): QuizSave {
  const asked = (raw as Partial<QuizSave> | null | undefined)?.asked;
  return { asked: Array.isArray(asked) ? asked.filter((k): k is string => typeof k === 'string').slice(0, 20) : [] };
}
