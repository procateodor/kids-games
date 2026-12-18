import { z } from 'zod';

export const direction = z.enum(['up', 'down', 'left', 'right']);
export const command = z.object({ dir: direction, times: z.number().int().min(1).max(4) }).strict();

/** A cell of the board as `[col, row]`, counted from 0. */
const cell = z.tuple([z.number().int().min(0).max(6), z.number().int().min(0).max(4)]);

/**
 * Map characters: S start, G carrot goal, H burrow goal, C carrot to collect, # rock, B bush, W pond, _ no tile;
 * D-120 twists: P a slippery puddle (Țup slides across it to the next dry tile), K the key, D a garden gate (closed
 * until Țup has the key). `hedgehogs` walk their `route` back and forth, one cell each time Țup tries a step.
 * Every new field is optional and its absence means the game as before.
 */
export const configSchema = z.object({
  theme: z.enum(['meadow-morning', 'meadow-noon', 'forest-edge', 'sunset']),
  map: z.array(z.string().regex(/^[SGHC#BW._PKD]+$/).max(7)).min(1).max(5),
  control: z.object({
    mode: z.enum(['direct', 'program']),
    palette: z.array(command).min(1).max(8),
    slots: z.number().int().min(1).max(8).nullable(),
    speakDirections: z.boolean(),
  }).strict(),
  rules: z.object({ collectAllBeforeGoal: z.boolean() }).strict(),
  hedgehogs: z.array(z.object({ route: z.array(cell).min(2).max(10) }).strict()).min(1).max(2).optional(),
}).strict();

export type NavConfig = z.infer<typeof configSchema>;
export type Direction = z.infer<typeof direction>;
export type Command = z.infer<typeof command>;
