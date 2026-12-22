/**
 * The bank of facts (D-196): questions written by hand, in each language's own file (bank.ro.ts, bank.en.ts). Only
 * the active language's file is loaded, and only when a round is about to be played (a dynamic `import()`), so the
 * game's first chunk stays small.
 *
 * A fact is one line: its id, the question, the RIGHT answer first, three wrong ones, and one plain sentence that
 * says the fact. The round's dealer shuffles the answers. An id is its subject and a number (`ani-young-03`); the two
 * languages hold the same ids, so a fact is the same fact in both (worded as each language would say it).
 */
import type { Locale } from '../../kit/types';

export interface Fact {
  id: string;
  q: string;
  /** The right answer. */
  right: string;
  wrong: readonly [string, string, string];
  why: string;
}

export const f = (id: string, q: string, right: string, w1: string, w2: string, w3: string, why: string): Fact => ({ id, q, right, wrong: [w1, w2, w3], why });

/** A fact's subject: its id without the number. */
export const subjectOf = (id: string): string => id.slice(0, id.lastIndexOf('-'));

/** The facts by subject. */
export type Bank = ReadonlyMap<string, readonly Fact[]>;

export function indexBank(facts: readonly Fact[]): Bank {
  const bank = new Map<string, Fact[]>();
  for (const fact of facts) {
    const subject = subjectOf(fact.id);
    const list = bank.get(subject);
    if (list) list.push(fact); else bank.set(subject, [fact]);
  }
  return bank;
}

export const EMPTY_BANK: Bank = new Map();

/** The active language's facts, fetched when first asked for. */
export async function loadBank(locale: Locale): Promise<Bank> {
  const file = locale === 'ro' ? await import('./bank.ro') : await import('./bank.en');
  return indexBank(file.FACTS);
}
