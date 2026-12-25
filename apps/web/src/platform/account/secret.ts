/**
 * What is kept of a password on this device: never the password, only what a slow, salted, one-way calculation makes of
 * it (PBKDF2-SHA-256, the browser's own WebCrypto). The address goes into the same calculation, so it is not kept either,
 * and a wrong address and a wrong password are the same thing here: one comparison, one answer, one length of time.
 */
export interface Lock {
  /** Sixteen bytes made at random for this account (base64). */
  salt: string;
  /** How many rounds the calculation goes; kept beside its result, so it can grow with the years. */
  rounds: number;
  /** The result, 32 bytes (base64). */
  hash: string;
}

/** The rounds aimed at; an old tablet does as many as fit in the time below, and never fewer than the least. */
export const AIM = 600_000;
export const LEAST = 100_000;
/** How long a grown-up waits at the door (ms): with the measuring before it, under two seconds. */
const PATIENCE = 1500;
/** A record touched by hand may ask for any number: this is the most a page will work for. */
const MOST = 10_000_000;

/** WebCrypto is only there on a secure page (https, or this very machine). Without it there is no account: nothing weaker takes its place. */
export const canLock = (): boolean => typeof globalThis.crypto?.subtle?.deriveBits === 'function';

const to64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const from64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const utf8 = (s: string) => new TextEncoder().encode(s);

/** An address or a user name as it counts: „ Ana@Example.test” and „ana@example.test” are the same. */
export const addressOf = (typed: string): string => typed.normalize('NFKC').trim().toLowerCase();

async function derive(password: string, address: string, salt: Uint8Array, rounds: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', utf8(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  // (the random part always has the same length, so no two pairs of salt and address can make the same bytes)
  const mixed = new Uint8Array([...salt, ...utf8(addressOf(address))]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: mixed, iterations: rounds }, key, 256));
}

/** Looks at every byte whatever the first ones say, so the time it takes tells nothing. */
const same = (a: Uint8Array, b: Uint8Array): boolean => {
  let differs = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) differs |= a[i]! ^ (b[i] ?? 0);
  return differs === 0;
};

/** As many rounds as fit in the wait, going by `rounds` that took `ms`. */
const fitting = (rounds: number, ms: number) =>
  Math.min(AIM, Math.max(LEAST, Math.floor((PATIENCE * rounds) / Math.max(ms, 1) / 10_000) * 10_000));

/** Measured on this device, on nothing of anyone's. */
export async function roundsHere(): Promise<number> {
  const probe = 50_000;
  const start = performance.now();
  await derive('', '', new Uint8Array(16), probe);
  return fitting(probe, performance.now() - start);
}

export async function makeLock(password: string, address: string, rounds: number): Promise<Lock> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: to64(salt), rounds, hash: to64(await derive(password, address, salt, rounds)) };
}

/** Whether both the address and the password are right; `grow` is how many rounds the lock could have by now, if clearly more. */
export async function tryLock(lock: Lock, password: string, address: string): Promise<{ right: boolean; grow?: number }> {
  const start = performance.now();
  const got = await derive(password, address, from64(lock.salt), lock.rounds);
  const could = fitting(lock.rounds, performance.now() - start);
  return { right: same(got, from64(lock.hash)), ...(could >= lock.rounds * 1.25 ? { grow: could } : {}) };
}

export const isLock = (v: unknown): v is Lock => {
  const { salt, rounds, hash } = (v ?? {}) as Partial<Lock>;
  const bytes = (s: unknown, n: number) => { try { return typeof s === 'string' && from64(s).length === n; } catch { return false; } };
  return bytes(salt, 16) && bytes(hash, 32) && Number.isInteger(rounds) && rounds! > 0 && rounds! <= MOST;
};

/** The least a password has; the server's build asks for the same. */
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 128;

const RUNS = '01234567890 09876543210 qwertyuiop asdfghjkl zxcvbnm abcdefghijklmnopqrstuvwxyz';
const WORDS = ['parola', 'password', 'poiana'];
/**
 * One of those that are tried first: the word „parola”, the address itself, a run of the keyboard or one sign over and
 * over, with little else beside them. Each of these counts as one sign, and six are wanted.
 */
export function isEasy(password: string, address: string): boolean {
  let rest = password.normalize('NFKC').toLowerCase();
  if (new Set(rest).size < 4) return true;
  const own = addressOf(address);
  for (const word of [own, own.split('@')[0]!, ...WORDS]) if (word.length > 2) rest = rest.split(word).join(' ');
  let signs = 0;
  for (let i = 0; i < rest.length; signs++) {
    let n = 1;
    while (i + n < rest.length && (RUNS.includes(rest.slice(i, i + n + 1)) || rest.slice(i, i + n + 1) === rest[i]!.repeat(n + 1))) n++;
    i += n > 2 ? n : 1;
  }
  return signs < 6;
}
