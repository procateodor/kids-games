import { z } from 'zod';
import { PICTURES } from './logic/words';

/** A syllable in capitals (the literacy game ships in upper case first, games plan §2.B): 1–4 letters, ă â î ș ț included. */
export const syllable = z.string().regex(/^[A-ZĂÂÎȘȚ]{1,4}$/);
/** A word: its id (`logic/words.ts`), its syllables and its picture. */
export const word = z.object({
  id: z.string().regex(/^[a-z]+$/),
  syllables: z.array(syllable).min(1).max(4),
  picture: z.enum(PICTURES).nullable(),
}).strict();

export const configSchema = z.object({
  /** The kit's backdrop behind the garden: morning, or the warm light of the last levels. */
  theme: z.enum(['meadow-morning', 'sunset']),
  /** Lower case waits for the literacy-font decision (doc 03 §3.6); it will be a one-line extension. */
  case: z.literal('upper'),
  /** The last level of the game: Ilinca becomes a butterfly when it is solved. */
  ending: z.literal('butterfly').optional(),
  /** D-120: the big level that closes a stretch (golden picture cards) or a playful bonus (butterflies in the garden). */
  role: z.enum(['boss', 'bonus']).optional(),
  task: z.discriminatedUnion('mode', [
    /** Ages 3–6: a picture, its word clapped; the child taps the caterpillar with as many segments. */
    z.object({ mode: z.literal('count'), word, choices: z.array(z.number().int().min(1).max(4)).min(2).max(4) }).strict(),
    /** Ages 3–6: which of 2–3 pictures starts (or, with `at: 'end'`, ends: „Cu ce se termină?”) with the syllable on
     *  Ilinca's back? Without `at`, it starts, as before. */
    z.object({ mode: z.literal('first'), syllable, options: z.array(word).min(2).max(3), at: z.enum(['start', 'end']).optional() }).strict(),
    /** Ages 3–6 (D-120): 3–4 pictures; all but one have as many syllables. Which one is different („Care e altfel?”)? */
    z.object({ mode: z.literal('odd'), options: z.array(word).min(3).max(4) }).strict(),
    /** Ages 7–10: syllable leaves go into Ilinca's segments; with two words, one after the other, in any order. */
    z.object({
      mode: z.literal('build'), words: z.array(word).min(1).max(2), tray: z.array(syllable).min(2).max(8),
      checking: z.enum(['live', 'on-request']),
    }).strict(),
    /** Ages 7–10 (D-120): a word chain. The words are made one after the other; the last syllable of each starts the next
     *  (MA-SĂ → SĂ-PUN): when a word is made, its last leaf moves to Ilinca's first segment for the next word. */
    z.object({
      mode: z.literal('chain'), words: z.array(word).min(2).max(3), tray: z.array(syllable).min(2).max(7),
      checking: z.enum(['live', 'on-request']),
    }).strict(),
    /** Ages 7–10 (grades 1–2): a written word; the child taps the gaps between letters to cut it into syllables. */
    z.object({ mode: z.literal('split'), word }).strict(),
  ]),
}).strict();

export type SilConfig = z.infer<typeof configSchema>;
export type SilWord = z.infer<typeof word>;
export type SilTask = SilConfig['task'];
