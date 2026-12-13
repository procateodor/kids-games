import { z } from 'zod';

const n = z.number().int().min(0).max(1000);

/** `fill`: put the missing numbers on the stones (games plan §2.A). Indices count stones from 0. */
const fill = z.object({
  mode: z.literal('fill'),
  stones: z.array(n).min(3).max(8),
  hidden: z.array(z.number().int().min(0)).max(4),
  decoys: z.array(z.object({ at: z.number().int().min(0), shows: n }).strict()).max(1),
  tray: z.array(n).min(1).max(6),
  show: z.enum(['dots', 'dots+numerals', 'numerals']),
  arcs: z.enum(['none', 'after-fill']),
  checking: z.enum(['live', 'on-request']),
}).strict();

/** `jump`: choose a jump size; Țup keeps jumping by it from `from` and must land exactly on `target`. */
const jump = z.object({
  mode: z.literal('jump'),
  from: n,
  to: n,
  target: n,
  jumps: z.array(z.number().int().min(1).max(100)).min(2).max(4),
  distinctSolutions: z.number().int().min(1).max(3),
}).strict();

/**
 * `theme` is also the stage backdrop the host draws behind the scene (engine-kit/stage/Backdrop.tsx); the brook,
 * its banks and the stones are painted by this engine's scene on top of it, with a night version in the dark theme.
 */
export const configSchema = z.object({
  theme: z.enum(['meadow-morning', 'sunset']),
  task: z.discriminatedUnion('mode', [fill, jump]),
}).strict();

export type PathConfig = z.infer<typeof configSchema>;
export type FillTask = z.infer<typeof fill>;
export type JumpTask = z.infer<typeof jump>;
