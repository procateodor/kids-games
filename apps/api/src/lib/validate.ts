import { zValidator } from '@hono/zod-validator';
import type { ValidationTargets } from 'hono';
import type { z } from 'zod';
import { AppError } from './errors';

/**
 * The one validator wrapper (doc 16 §4.3): parses a target with a shared Zod schema and answers `validation.failed`
 * with each issue's path and rule, never the rejected value. Shared schemas are strict, so unknown keys fail.
 */
export function validate<T extends z.ZodType, Target extends keyof ValidationTargets>(target: Target, schema: T) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      throw new AppError('validation.failed', 400, { issues: result.error.issues.map((i) => ({ path: i.path.map((p) => (typeof p === 'symbol' ? String(p) : p)), code: i.code })) });
    }
  });
}
