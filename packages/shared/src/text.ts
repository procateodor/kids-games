import { z } from 'zod';

// The label policy of doc 21 §2.6 (threat T14), copied from the plan's compiled-and-run block (DECISIONS.md D-099).
/**
 * Starts with a letter or a digit (so a spreadsheet never reads an exported label as a formula); then letters and
 * marks of any script, digits, space and a few punctuation marks. No control or format characters, no emoji,
 * no < > @ / \ = and no line breaks.
 */
const LABEL = /^[\p{L}\p{Nd}][\p{L}\p{M}\p{Nd} .,'’„”"!()&+–-]*$/u;
/** Six or more digits in a row look like a phone number or an id. */
const LONG_NUMBER = /\p{Nd}{6,}/u;

export function cleanLabel(input: string): string {
  return input.normalize('NFC').replace(/\s+/gu, ' ').trim();
}

export function label(max: number) {
  return z
    .string()
    .max(max * 4)                       // cap the work before normalising
    .transform(cleanLabel)
    .pipe(
      z.string().min(1).max(max)
        .regex(LABEL, { error: 'label.characters' })
        .refine((s) => !LONG_NUMBER.test(s), { error: 'label.number' }),
    );
}
