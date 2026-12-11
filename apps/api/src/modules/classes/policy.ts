import type { OrgRoleName } from '@poiana/shared';

/**
 * Doc 16 §5: pure decisions about classes. A class belongs to the adult who made it; a school's class (Phase 16) may
 * be used by every member of the school and managed by its owner and admins; a paired board may use its one class.
 * Anyone else is told the class does not exist (404). More than one active class of one's own needs
 * `classes.multiple` (doc 18 §1), which until Phase 17 is this constant; so is `profiles.children` (D-079).
 */
export const CAPABILITIES = { 'classes.multiple': false, 'profiles.children': true } as const;

/** Who is asking: an adult, or a paired board (its device session, which names one class). */
export type ClassActor = { kind: 'user'; userId: string } | { kind: 'device'; deviceId: string; classId: string };

export interface ClassAccess { use: boolean; manage: boolean }
const NONE: ClassAccess = { use: false, manage: false };

/** `orgRole`: the adult's role in the class's school, or null when the class has none or they are not a member. */
export function classAccess(actor: ClassActor, cls: { id: string; ownerId: string; orgId: string | null }, orgRole: OrgRoleName | null): ClassAccess {
  if (actor.kind === 'device') return actor.classId === cls.id ? { use: true, manage: false } : NONE;
  // A school's class belongs to the school: membership decides, so whoever leaves or is removed loses it at once, even
  // a class they created. Its creator manages it while still a member.
  if (cls.orgId) return orgRole ? { use: true, manage: orgRole === 'owner' || orgRole === 'admin' || cls.ownerId === actor.userId } : NONE;
  if (cls.ownerId === actor.userId) return { use: true, manage: true };
  return NONE;
}

/** Whether one more active (not archived) class of one's own is allowed, given how many the adult already has. */
export const mayHaveAnotherActiveClass = (activeCount: number, multiple: boolean = CAPABILITIES['classes.multiple']) =>
  multiple || activeCount === 0;
