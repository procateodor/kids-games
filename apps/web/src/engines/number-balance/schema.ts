import { z } from 'zod';

const place = z.enum(['left', 'right', 'tray']);

export const item = z.object({
  id: z.string().regex(/^[A-Z][A-Z0-9]*$/),
  /** `pumpkin` (D-120): a giant locked item worth 10–20 apples, its number on a tag. */
  kind: z.enum(['unit', 'block', 'mystery', 'pumpkin']),
  value: z.number().int().min(1).max(20),
  at: place,
  locked: z.boolean(),
  /** A sack's colour (D-120): two sacks on one scale are told apart by it. Absent: the one violet sack, as before. */
  tag: z.enum(['violet', 'green']).optional(),
}).strict();

export const configSchema = z.object({
  theme: z.literal('orchard'),
  unit: z.literal('apple'),
  items: z.array(item).min(2).max(24),
  rules: z.object({
    weighing: z.enum(['live', 'on-request']),
    dropTargets: z.array(z.enum(['left', 'right'])).min(1),
    freeItemsOnPans: z.object({ exact: z.number().int().min(1).max(10) }).strict().nullable(),
  }).strict(),
  display: z.object({
    equation: z.enum(['none', 'equals', 'compare']),
    pips: z.boolean(),
  }).strict(),
  /**
   * `balance`: both pans the same (as before). `heavier` / `lighter` (D-120): `side` must end heavier / lighter than
   * the other pan, the comparison of numbers as a picture.
   */
  goal: z.object({
    type: z.enum(['balance', 'heavier', 'lighter']),
    side: z.enum(['left', 'right']).optional(),
    distinctSolutions: z.number().int().min(1).max(3),
  }).strict(),
}).strict();

export type BalanceConfig = z.infer<typeof configSchema>;
export type Item = z.infer<typeof item>;
export type Goal = BalanceConfig['goal'];
