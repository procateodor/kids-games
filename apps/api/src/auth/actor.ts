/**
 * Who is making a request (doc 16 §5.1). Phase 13 knows only the anonymous actor: sessions arrive with the
 * authentication library in Phase 14 (doc 17), which adds the user, device and staff kinds here.
 */
export type Actor = { kind: 'anonymous' };
export const ANONYMOUS: Actor = { kind: 'anonymous' };
