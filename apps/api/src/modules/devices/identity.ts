import { parse } from 'hono/utils/cookie';
import type { Db } from '../../db/client';
import type { Identity } from '../../auth/actor';
import { deviceForToken } from './service';
import { deviceCookie } from './policy';

/**
 * The actor of a request: the adult's session first; without one, a paired board's device session (doc 17 §7). A
 * revoked, idle or unknown device token is anonymous, so the board learns at its next request that it was unpaired.
 */
export function withDevices(inner: Identity, db: Db, secure: boolean, now: () => Date): Identity {
  const name = deviceCookie(secure);
  return {
    async resolve(headers) {
      const actor = await inner.resolve(headers);
      if (actor.kind !== 'anonymous') return actor;
      const raw = headers.get('cookie');
      if (!raw) return actor;
      const token = parse(raw, name)[name];
      if (!token) return actor;
      const d = await deviceForToken(db, token, now());
      return d ? { kind: 'device', deviceId: d.id, classId: d.classId } : actor;
    },
  };
}
