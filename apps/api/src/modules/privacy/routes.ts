import { Hono } from 'hono';
import { consentAccept, deleteAccountInput } from '@poiana/shared';
import type { AppEnv, Deps } from '../../app';
import { currentUser, requireUser } from '../../auth/guards';
import { validate } from '../../lib/validate';
import { emailUser } from '../billing/service';
import { currentVersions } from './policy';
import { acceptConsent, cancelDeletion, exportFile, listPrivacyRequests, readConsents, requestDeletion, requestExport } from './service';

export const EXPORT_QUEUE = 'privacy.export';

/**
 * `/api/v1/me/consents` (doc 16 §4, doc 21 §4) and the self-service privacy requests (Phase 19): an export the adult
 * downloads from their own account, and a deletion with a grace period they can cancel.
 */
export function privacyRoutes(deps: Deps) {
  const page = (path: string) => new URL(path, deps.config.env.APP_ORIGIN).toString();
  return new Hono<AppEnv>()
    .use('/me/consents', requireUser())
    .use('/privacy/*', requireUser())
    .use('/me/consents', async (c, next) => { c.header('Cache-Control', 'no-store'); await next(); })
    .use('/privacy/*', async (c, next) => { c.header('Cache-Control', 'no-store'); await next(); })
    .get('/me/consents', async (c) => c.json(await readConsents(deps.db, currentUser(c).userId), 200))
    .post('/me/consents', validate('json', consentAccept), async (c) => {
      const { document } = c.req.valid('json');
      return c.json(await acceptConsent(deps.db, currentUser(c).userId, document, currentVersions(deps.config.env)[document]), 200);
    })
    .get('/privacy/requests', async (c) => c.json({ requests: await listPrivacyRequests(deps.db, currentUser(c).userId) }, 200))
    .post('/privacy/export', async (c) => {
      const request = await requestExport(deps.db, currentUser(c).userId, deps.now());
      await deps.jobs.send(EXPORT_QUEUE, { requestId: request.id }, { singletonKey: request.id });
      return c.json({ request }, 202);
    })
    .get('/privacy/requests/:id/download', async (c) => {
      const { file, name } = await exportFile(deps.db, currentUser(c).userId, c.req.param('id'), deps.now());
      return c.body(new Uint8Array(file), 200, { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}"` });
    })
    .post('/privacy/delete', validate('json', deleteAccountInput), async (c) => {
      const me = currentUser(c);
      const request = await requestDeletion(deps.db, me.userId, c.req.valid('json').email, deps.now());
      await emailUser(deps.db, deps.mailer, me.userId, { template: 'deletion-scheduled', data: { date: request.dueAt!, url: page('/cont/date') } });
      return c.json({ request }, 202);
    })
    .post('/privacy/delete/cancel', async (c) => {
      const me = currentUser(c);
      const cancelled = await cancelDeletion(deps.db, me.userId, deps.now());
      if (cancelled) await emailUser(deps.db, deps.mailer, me.userId, { template: 'deletion-cancelled', data: { url: page('/cont') } });
      return c.json({ cancelled }, 200);
    });
}
