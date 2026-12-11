import type { OrgRoleName } from '@poiana/shared';

/**
 * Schools (doc 17 §5, D-078): who sees what. Every member sees the school, its members' names and its classes; the
 * owner and admins also see members' addresses and the pending invitations. A non-member is told the school does not
 * exist. Changes to membership go through the authentication library's organization endpoints and their roles.
 */
export const seesAddresses = (role: OrgRoleName) => role === 'owner' || role === 'admin';
