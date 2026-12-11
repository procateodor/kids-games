import { z } from 'zod';

/**
 * Classes (doc 13 Phase 15, doc 10 §7.1): a teacher's groups of children, each with its own progress. A class has a
 * name and nothing about its children. Doc 16 §4 and doc 22 §5 were not available: the shapes are placeholders
 * (DECISIONS.md D-074).
 */
export const CLASS_NAME_MAX = 30;

/** The class name a teacher types: no children's names is asked of them on screen; here only length and characters. */
export const className = z.string().trim().min(1).max(CLASS_NAME_MAX).regex(/^[^<>{}\u0000-\u001f]*$/u);

export const classSummary = z.strictObject({
  id: z.string(),
  name: z.string(),
  archived: z.boolean(),
  createdAt: z.iso.datetime(),
  /** Distinct levels completed at least once, from the server's state. */
  levelsCompleted: z.number().int().nonnegative(),
  lastActivityAt: z.iso.datetime().nullable(),
  /** A school's class (Phase 16), which every member of the school may use; `null` for the adult's own class. */
  org: z.strictObject({ id: z.string(), name: z.string() }).nullable(),
  /** Whether this adult may rename, archive or reset it: its owner, or the school's owner or admins. */
  manage: z.boolean(),
});
export type ClassSummary = z.infer<typeof classSummary>;

/** Capabilities that change what the classes screen offers (doc 18 §1; a constant until Phase 17). */
export const classCapabilities = z.strictObject({ multiple: z.boolean() });

export const classesResponse = z.strictObject({ classes: z.array(classSummary), capabilities: classCapabilities });
export type ClassesResponse = z.infer<typeof classesResponse>;

export const classCreate = z.strictObject({ name: className });
export const classPatch = z.strictObject({ name: className.optional(), archived: z.boolean().optional() })
  .refine((v) => v.name !== undefined || v.archived !== undefined, { message: 'empty' });
export type ClassPatch = z.infer<typeof classPatch>;

export const classIdParam = z.strictObject({ id: z.uuid() });
