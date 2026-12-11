import { z } from 'zod';

export const direction = z.enum(['up', 'down', 'left', 'right']);
export const command = z.object({ dir: direction, times: z.number().int().min(1).max(4) }).strict();

export const configSchema = z.object({
  theme: z.enum(['meadow-morning', 'meadow-noon', 'forest-edge', 'sunset']),
  map: z.array(z.string().regex(/^[SGHC#BW._]+$/).max(7)).min(1).max(5),
  control: z.object({
    mode: z.enum(['direct', 'program']),
    palette: z.array(command).min(1).max(8),
    slots: z.number().int().min(1).max(8).nullable(),
    speakDirections: z.boolean(),
  }).strict(),
  rules: z.object({ collectAllBeforeGoal: z.boolean() }).strict(),
}).strict();

export type NavConfig = z.infer<typeof configSchema>;
export type Direction = z.infer<typeof direction>;
export type Command = z.infer<typeof command>;
