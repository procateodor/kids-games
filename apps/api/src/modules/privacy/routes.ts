import { Hono } from 'hono';
import { consentAccept } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireUser } from '../../auth/guards';
import { validate } from '../../lib/validate';
import { currentVersions } from './policy';
import { acceptConsent, readConsents } from './service';

/** `/api/v1/me/consents` (doc 16 §4, doc 21 §4): consents only in this phase; export and deletion come later. */
export function privacyRoutes(deps: Deps) {
  return new Hono<AppEnv>()
    .use('/me/consents', requireUser())
    .get('/me/consents', async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(await readConsents(deps.db, currentUser(c).userId), 200);
    })
    .post('/me/consents', validate('json', consentAccept), async (c) => {
      c.header('Cache-Control', 'no-store');
      const { document } = c.req.valid('json');
      return c.json(await acceptConsent(deps.db, currentUser(c).userId, document, currentVersions(deps.config.env)[document]), 200);
    });
}
