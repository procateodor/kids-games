import type { Locale } from '@poiana/shared';

/**
 * Every way in there is or will be, in one place. A way is shown only when a back end says it works (`Accounts.ways`);
 * the ones still to come are described here and walked by a pretend back end in the tests, and nothing of a provider (a
 * script, a key, an address) is in the app. What the owner has to obtain for each: docs/signing-in.md.
 */
export type WayId = 'password' | 'link' | 'google' | 'apple' | 'phone';

export interface Way {
  id: WayId;
  /** On its key. */
  name: Record<Locale, string>;
  /** A plain sign from the app's own icons, never a provider's mark: each has rules for its key, to be read before it is shown. */
  sign: 'key' | 'mail' | 'globe' | 'device' | 'phone';
  /**
   * What `begin` answers with. `away`: the page goes to the provider and comes back to `/cont/inapoi`; the server keeps
   * the state it sent and makes the exchange, so no token is ever in the page. `code`: digits by message. `mail`: a link.
   */
  begins: 'form' | 'away' | 'code' | 'mail';
  /** What it asks before it begins. */
  needs?: 'address' | 'phone';
  /** Whether it may meet an account made another way with the same address, which the person then joins (`link`). */
  joins: boolean;
  /** Works in some back end today. */
  ready: boolean;
}

export const WAYS: readonly Way[] = [
  { id: 'password', name: { ro: 'Adresă și parolă', en: 'Address and password' }, sign: 'key', begins: 'form', joins: false, ready: true },
  { id: 'link', name: { ro: 'Trimite-mi un link de conectare', en: 'E-mail me a sign-in link' }, sign: 'mail', begins: 'mail', needs: 'address', joins: false, ready: true },
  // (the server's build has the call; it shows the key once the server says it was set up)
  { id: 'google', name: { ro: 'Continuă cu Google', en: 'Continue with Google' }, sign: 'globe', begins: 'away', joins: true, ready: true },
  { id: 'apple', name: { ro: 'Continuă cu Apple', en: 'Continue with Apple' }, sign: 'device', begins: 'away', joins: true, ready: false },
  { id: 'phone', name: { ro: 'Continuă cu telefonul', en: 'Continue with your phone' }, sign: 'phone', begins: 'code', needs: 'phone', joins: true, ready: false },
];
