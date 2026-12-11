import { readFile } from 'node:fs/promises';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { z } from 'zod';
import type { AppEnv, Deps } from '../../app';
import { classActorOf, currentUser } from '../../auth/guards';
import { AppError } from '../../lib/errors';
import { validate } from '../../lib/validate';
import { resolutionFor } from '../entitlements/service';
import { loadContent } from './policy';

const levelParam = z.strictObject({ gameId: z.string().regex(/^[a-z0-9-]{1,64}$/), levelId: z.string().regex(/^[a-z0-9-]{1,64}$/) });
const audioParam = z.strictObject({ locale: z.enum(['ro', 'en']), file: z.string().min(1).max(100) });

/**
 * Plus content (doc 18 §6): the manifest, the level files and their voice, for an adult or a board with
 * `content.plus`; anyone else gets `capability.required` and nothing of the content. Responses are private to the
 * account (`Vary: Cookie`), revalidated by hash, and kept by the app in its own cache, never the service worker's.
 */
export function contentRoutes(deps: Deps) {
  const store = deps.content ?? loadContent(deps.config.env.CONTENT_PLUS_DIR);
  const entitled: MiddlewareHandler<AppEnv> = async (c, next) => {
    c.header('Vary', 'Cookie');
    const a = c.get('actor');
    const actor = a.kind === 'device' ? classActorOf(c) : { kind: 'user' as const, userId: currentUser(c).userId };
    const { resolution } = await resolutionFor(deps.db, actor, deps.switches.current().plusContent, deps.now());
    if (!resolution.capabilities.includes('content.plus')) throw new AppError('capability.required');
    await next();
  };
  const revalidated = (c: Context<AppEnv>, hash: string) => {
    c.header('Cache-Control', 'private, no-cache');
    c.header('ETag', `"${hash}"`);
    return c.req.header('If-None-Match') === `"${hash}"`;
  };
  return new Hono<AppEnv>()
    .use('/content/*', entitled)
    .get('/content/manifest', (c) => {
      if (revalidated(c, store.manifest.version)) return c.body(null, 304);
      return c.json(store.manifest, 200);
    })
    .get('/content/levels/:gameId/:levelId', validate('param', levelParam), (c) => {
      const { gameId, levelId } = c.req.valid('param');
      const l = store.level(gameId, levelId);
      if (!l) throw new AppError('not_found');
      if (revalidated(c, l.hash)) return c.body(null, 304);
      c.header('Content-Type', 'application/json; charset=utf-8');
      return c.body(l.body, 200);
    })
    .get('/content/audio/:locale/:file', validate('param', audioParam), async (c) => {
      const a = store.audio(c.req.valid('param').locale, c.req.valid('param').file);
      if (!a) throw new AppError('not_found');
      c.header('Cache-Control', 'private, max-age=604800, immutable');
      c.header('Content-Type', a.type);
      return c.body(new Uint8Array(await readFile(a.path)), 200);
    });
}
