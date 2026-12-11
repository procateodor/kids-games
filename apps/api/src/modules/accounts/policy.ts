import type { MeResponse } from '@poiana/shared';
import type { user } from '../../db/schema';

/**
 * Doc 16 §5: pure decisions. An adult sees their own account only (the routes take the id from the session, never
 * from the client), and of it only these fields: never the password hash, the second factor's secret or the sessions.
 */
export function ownView(row: typeof user.$inferSelect): MeResponse {
  return {
    id: row.id, name: row.name, email: row.email, emailVerified: row.emailVerified,
    locale: row.locale === 'en' ? 'en' : 'ro', twoFactorEnabled: row.twoFactorEnabled === true, staff: row.staff === true,
    createdAt: row.createdAt.toISOString(),
  };
}
