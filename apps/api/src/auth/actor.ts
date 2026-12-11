import type { Locale } from '@poiana/shared';

/**
 * Who is making a request (doc 16 §5.1). There is no child actor (doc 11 B.2): an adult, or a paired board, whose
 * device session names one class and is accepted only by the routes that list it (doc 17 §7, Phase 16).
 */
export type Actor =
  | { kind: 'anonymous' }
  | {
      kind: 'user';
      userId: string;
      sessionId: string;
      emailVerified: boolean;
      staff: boolean;
      twoFactor: boolean;
      locale: Locale;
      /** When the session was created: a "fresh" sign-in is required for sensitive changes. */
      sessionCreatedAt: Date;
    }
  | { kind: 'device'; deviceId: string; classId: string };
export type UserActor = Extract<Actor, { kind: 'user' }>;
export const ANONYMOUS: Actor = { kind: 'anonymous' };

/** Reads the actor of a request from its cookie (the authentication library, doc 17 §2). */
export interface Identity {
  resolve(headers: Headers): Promise<Actor>;
}
export const ANONYMOUS_IDENTITY: Identity = { resolve: async () => ANONYMOUS };
export type DeviceActor = Extract<Actor, { kind: 'device' }>;
