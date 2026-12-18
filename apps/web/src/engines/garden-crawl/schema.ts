import { z } from 'zod';

export const direction = z.enum(['up', 'down', 'left', 'right']);
const cell = { col: z.number().int().min(0).max(19), row: z.number().int().min(0).max(11) };
/** What a surprise box holds (fixed per level, so a replay and the solver see the same surprise). */
export const surprise = z.enum(['heart', 'snail', 'scissors', 'rainbow']);

/**
 * „Grădina Ilincăi” (D-115): Ilinca the caterpillar crawls on her own across a garden grid and eats the numbered leaves
 * in order (`targets`); a leaf with another number (`decoys`) is a soft obstacle. Power-ups (`items`): a heart is a
 * shield (a bump only stops her), a snail slows the garden down, scissors shorten her tail, a gift holds one of those
 * or a rainbow skin. Nothing is ever lost: a bump without a shield curls her back to the start, every leaf she ate kept.
 */
export const configSchema = z.object({
  theme: z.enum(['meadow-morning', 'meadow-noon', 'forest-edge', 'sunset']),
  /** A fixed level is at most 12 × 8 (lint); the endless garden fills the stage, up to 20 × 12. */
  cols: z.number().int().min(5).max(20),
  rows: z.number().int().min(4).max(12),
  rocks: z.array(z.object(cell).strict()).max(24),
  start: z.object({ ...cell, dir: direction, length: z.number().int().min(1).max(5) }).strict(),
  /** The leaves of a fixed level, in order (none in the endless garden, which grows its own). */
  targets: z.array(z.object({ ...cell, label: z.string().min(1).max(3) }).strict()).max(10),
  decoys: z.array(z.object({ ...cell, label: z.string().min(1).max(3) }).strict()).max(6),
  items: z.array(z.object({ ...cell, kind: z.enum(['heart', 'snail', 'scissors', 'gift']), gift: surprise.optional() }).strict()).max(6),
  /** One step every 700 / 520 / 400 ms (the view's clock; the reducer has no time). */
  speed: z.enum(['slow', 'normal', 'brisk']),
  /** Shields she starts with (0–3). */
  hearts: z.number().int().min(0).max(3),
  /** Every leaf she eats adds a segment to her body. */
  grow: z.boolean(),
  /**
   * The endless garden (D-116): one leaf at a time, on a free cell drawn from `seed`, numbered `from`, `from + step`, …;
   * a power-up every `itemEvery` leaves. She counts as far as she likes; after `goal` leaves a „Gata!” button lets the
   * child stop and take the sticker. The draws come from a seeded generator kept in the state, so the reducer stays pure.
   */
  /**
   * Ladybugs (D-120): each walks its `route` (neighbouring cells), one cell for every step Ilinca takes, there and back
   * (`loop`: round and round, the last cell next to the first). A ladybug is a soft obstacle like a rock: a bump is a
   * gentle retry. She steps aside for nobody, but waits a step when Ilinca is on the cell she would walk onto.
   */
  bugs: z.array(z.object({ route: z.array(z.object(cell).strict()).min(2).max(12), loop: z.boolean().optional() }).strict()).max(3).optional(),
  /** Burrows (D-120): two holes joined under the ground; crawling into one, Ilinca comes out of the other, going on the same way. */
  burrows: z.array(z.object({ a: z.object(cell).strict(), b: z.object(cell).strict() }).strict()).max(2).optional(),
  /** Flower buds (D-120): a closed bud blocks its cell until Ilinca has eaten `after` leaves; then it opens and she crawls over it. */
  buds: z.array(z.object({ ...cell, after: z.number().int().min(1).max(30) }).strict()).max(4).optional(),
  endless: z.object({
    from: z.number().int().min(0).max(100),
    step: z.number().int().min(1).max(10),
    goal: z.number().int().min(3).max(30),
    seed: z.number().int().min(1).max(2_147_483_647),
    itemEvery: z.number().int().min(2).max(10),
  }).strict().optional(),
}).strict();

export type CrawlConfig = z.infer<typeof configSchema>;
export type Direction = z.infer<typeof direction>;
export type Surprise = z.infer<typeof surprise>;
export type Bug = NonNullable<CrawlConfig['bugs']>[number];
export type Burrow = NonNullable<CrawlConfig['burrows']>[number];
export type Bud = NonNullable<CrawlConfig['buds']>[number];
