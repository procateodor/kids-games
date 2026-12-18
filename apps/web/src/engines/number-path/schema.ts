import { z } from 'zod';

const n = z.number().int().min(0).max(1000);

/**
 * `fill`: put the missing numbers on the stones (games plan §2.A). Indices count stones from 0.
 * `rule` (D-120, optional): how the row grows. `step` (the default, as before): the same step every time, up or down;
 * `growing`: every step is one more than the one before (1, 2, 4, 7, 11); `double`: every stone is twice the one
 * before (3, 6, 12, 24). Up to two decoys (a second wrong stone, D-120).
 */
const fill = z.object({
  mode: z.literal('fill'),
  stones: z.array(n).min(3).max(8),
  rule: z.enum(['step', 'growing', 'double']).optional(),
  hidden: z.array(z.number().int().min(0)).max(4),
  decoys: z.array(z.object({ at: z.number().int().min(0), shows: n }).strict()).max(2),
  tray: z.array(n).min(1).max(6),
  show: z.enum(['dots', 'dots+numerals', 'numerals']),
  arcs: z.enum(['none', 'after-fill']),
  checking: z.enum(['live', 'on-request']),
}).strict();

/**
 * `jump`: choose a jump size; Țup keeps jumping by it from `from` and must land exactly on `target`. The number line
 * runs from `from` (Țup's bank) to `to`; when `to` is below `from` it counts down and Țup jumps back (D-120).
 * `frog` (D-120, optional): a sleepy frog sits on that number; a jump that would land on it stops on the stone before
 * (the frog wakes, Țup hops home), so only the jumps that skip it work.
 */
const jump = z.object({
  mode: z.literal('jump'),
  from: n,
  to: n,
  target: n,
  jumps: z.array(z.number().int().min(1).max(100)).min(2).max(4),
  distinctSolutions: z.number().int().min(1).max(3),
  frog: n.optional(),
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
