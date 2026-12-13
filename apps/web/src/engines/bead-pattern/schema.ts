import { z } from 'zod';

/**
 * A token on the cord (games plan §2.C): a bead `<shape>-<colour>`, a story picture `pic-<name>` or a rhythm bead
 * `act-clap` / `act-stomp`.
 */
export const token = z.string().regex(/^((circle|square|triangle|star|heart|drop)-(red|white|yellow|blue|green|violet)|pic-[a-z]+|act-(clap|stomp))$/);

export const configSchema = z.object({
  /** The backdrop (engine-kit/stage/Backdrop); the cord, the blossoming branches and the stall are the Scene's own. */
  theme: z.literal('orchard'),
  /** The whole pattern, as it is when finished: hidden and decoy positions hold their right token here. */
  sequence: z.array(token).min(3).max(12),
  /** Empty places the child fills, by index. */
  hidden: z.array(z.number().int().min(0).max(11)).max(6),
  /** A wrong bead shown on the cord at `at` until the child finds it (its right token is `sequence[at]`). */
  decoys: z.array(z.object({ at: z.number().int().min(0).max(11), shows: token }).strict()).max(1),
  /** The tiles on the stall: the answers as a multiset, plus distractors. */
  tray: z.array(token).min(2).max(7),
  /** `repeat`: a unit repeats and the answers follow from it; `given`: growing patterns and picture stories. */
  rule: z.enum(['repeat', 'given']),
  /** When the repeating unit is drawn: from the start (`before`), after the cord is tied (`after`), or only when
   *  the child needs it (`none`: after the first failed check). */
  unitHint: z.enum(['none', 'before', 'after']),
  /** `live` (ages 3–6): every bead is checked as it lands; `on-request` (ages 7–10): „Leagă!” checks the cord. */
  checking: z.enum(['live', 'on-request']),
}).strict();

export type ModConfig = z.infer<typeof configSchema>;
