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
  /** Wrong beads shown on the cord at `at` until the child finds them (the right token is `sequence[at]`). One is
   *  „the wrong bead” (mod-10); two or three make „the broken necklace” (D-120), with a counter on the stall. */
  decoys: z.array(z.object({ at: z.number().int().min(0).max(11), shows: token }).strict()).max(3),
  /** The tiles on the stall: the answers as a multiset, plus distractors. */
  tray: z.array(token).min(2).max(7),
  /**
   * `repeat`: a unit repeats and the answers follow from it; `given`: growing patterns and picture stories.
   * D-120: `mirror`: the cord reads the same from both ends, so every answer follows from its mirror place;
   * `layers`: the shape and the colour each repeat in a rhythm of their own (shapes every 2, colours every 3, …).
   */
  rule: z.enum(['repeat', 'given', 'mirror', 'layers']),
  /** When the pattern's help is drawn (the repeating unit; the mirror line for `mirror`; the shape and colour frames
   *  for `layers`): from the start (`before`), after the cord is tied (`after`), or only when the child needs it
   *  (`none`: after the first failed check). */
  unitHint: z.enum(['none', 'before', 'after']),
  /** `live` (ages 3–6): every bead is checked as it lands; `on-request` (ages 7–10): „Leagă!” checks the cord. */
  checking: z.enum(['live', 'on-request']),
}).strict();

export type ModConfig = z.infer<typeof configSchema>;
