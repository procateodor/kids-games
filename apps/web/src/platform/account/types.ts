import type { WayId } from './ways';

/**
 * The one interface behind the screens of the adults' corner (screens/Family). Two back ends answer it: the account that
 * lives on this device (device.ts, the static site) and the server's (server.ts, the build with accounts). `load.ts`
 * picks one as the app is built, so neither build holds the other's code.
 */

/** What a try to get in comes to. The screens draw one page for each step, whichever way was taken. */
export type Step =
  /** Signed in. */
  | { step: 'in' }
  /** A message is on its way to `to`; the way goes on from it (a link to confirm the address, or to come in by). */
  | { step: 'mail'; to: string }
  /** Type the digits: of the authenticator app, or of the message sent to the phone. */
  | { step: 'code'; from: 'app' | 'phone' }
  /** An account with this address exists already: its password, once, ties the new way to it (`link`). */
  | { step: 'link' }
  /** The page goes to the provider, which sends it back to `/cont/inapoi` (`back`). */
  | { step: 'away'; url: string };

/** Why a try did not succeed; each has a sentence in both languages (screens/Family/strings.ts). */
export type Failure =
  /** The address, the password or the code: never which, and the same for an address nobody has. */
  | 'credentials' | 'code'
  /** Too many wrong tries: `wait` seconds until the next. The server's: this account is shut for a while, this network is. */
  | 'slow' | 'locked' | 'busy'
  /** A new password: too short, one of those tried first, or one known to be out in the world. */
  | 'short' | 'easy' | 'known'
  /** The password of now was proved too long ago: once more (the device). */
  | 'again'
  /** The link from the message is used or too old. */
  | 'stale'
  /** The address was not confirmed yet (the message was sent again). */
  | 'unverified'
  /** The provider was closed, or what came back is not what was asked for or is too old. */
  | 'cancelled'
  /** An account is here already; it is not written over. */
  | 'taken'
  | 'network' | 'maintenance' | 'outdated'
  /** The device: no room or no storage; no secure page (WebCrypto); a record of a newer version of the app. */
  | 'storage' | 'insecure' | 'newer'
  | 'unknown';

export interface No { step: 'no'; why: Failure; wait?: number; /** The back end's own sentence, in the page's language, for what has no name here. */ says?: string }
export type Answer = Step | No;

/** The account that is open here, as much of it as a screen may show. */
export interface Open { trial: boolean; name?: string }

export interface SignUp { address: string; password: string; name?: string; /** The adult ticked both documents (the server's build). */ accepted?: boolean; locale: 'ro' | 'en' }

export interface Accounts {
  /** `device`: the account and everything about it stay here, nothing is sent, and no message can ever come. */
  readonly kind: 'device' | 'server';
  /** What the forms ask besides the password. */
  readonly asks: { readonly name: boolean; readonly consents: boolean; /** Only an e-mail address will do (a message is sent to it). */ readonly email: boolean };
  /** The ways that work here now, in the order they are shown. */
  ways(): Promise<readonly WayId[]>;
  /** Who is signed in; never waits. */
  open(): Open | null;
  signUp(form: SignUp): Promise<Answer>;
  signIn(form: { address: string; password: string }): Promise<Answer>;
  /** Starts another way in: Google and Apple answer `away`, a link by e-mail `mail`, a phone number `code`. */
  begin(way: WayId, to?: string): Promise<Answer>;
  /** The provider sent the page back with this query string. */
  back(search: string): Promise<Answer>;
  /** The digits asked for by `{ step: 'code' }`. */
  code(digits: string): Promise<Answer>;
  /** The password asked for by `{ step: 'link' }`: the new way opens the old account from now on. */
  link(password: string): Promise<Answer>;
  /** Another password: for who has just signed in on this page (the device), or for the `token` of the message (the server). */
  renew(password: string, token?: string): Promise<Answer>;
  /** Sends once more the message that confirms an address. */
  resend(to: string): Promise<void>;
  /** The password is lost: a message where there can be one; `null` where there cannot (this device: start over). */
  forgot(address: string): Promise<Answer | null>;
  signOut(): Promise<void>;
}
