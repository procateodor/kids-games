import type { MiddlewareHandler } from 'hono';
import { ANONYMOUS } from './actor';

/**
 * Step 10 (doc 16 §1.3): resolves the actor of a request. A missing session is the anonymous actor, not an error.
 * Until Phase 14 every request is anonymous; `actorRef` stays unset, so limits key by address.
 */
export function resolveActor(): MiddlewareHandler {
  return async (c, next) => {
    c.set('actor', ANONYMOUS);
    await next();
  };
}
