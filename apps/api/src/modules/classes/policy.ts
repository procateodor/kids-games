import type { UserActor } from '../../auth/actor';

/**
 * Doc 16 §5: pure decisions about classes. A class belongs to the adult who made it; anyone else is told it does not
 * exist (404), so its existence is not revealed. More than one active class needs `classes.multiple` (doc 18 §1),
 * which until Phase 17 is this constant (doc 13 Phase 15 task 6).
 */
export const CAPABILITIES = { 'classes.multiple': false } as const;

export const ownsClass = (actor: Pick<UserActor, 'userId'>, cls: { ownerId: string }) => cls.ownerId === actor.userId;

/** Whether one more active (not archived) class is allowed, given how many the adult already has. */
export const mayHaveAnotherActiveClass = (activeCount: number, multiple: boolean = CAPABILITIES['classes.multiple']) =>
  multiple || activeCount === 0;
