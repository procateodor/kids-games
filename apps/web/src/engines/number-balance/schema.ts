import { z } from 'zod';

const place = z.enum(['left', 'right', 'tray']);

export const item = z.object({
  id: z.string().regex(/^[A-Z][A-Z0-9]*$/),
  kind: z.enum(['unit', 'block', 'mystery']),
  value: z.number().int().min(1).max(20),
  at: place,
  locked: z.boolean(),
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
  goal: z.object({
    type: z.literal('balance'),
    distinctSolutions: z.number().int().min(1).max(3),
  }).strict(),
}).strict();

export type BalanceConfig = z.infer<typeof configSchema>;
export type Item = z.infer<typeof item>;
