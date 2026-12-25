import type { Accounts, Answer, No, Open } from './types';
import { PASSWORD_MAX, PASSWORD_MIN, canLock, isEasy, isLock, makeLock, roundsHere, tryLock, type Lock } from './secret';

/**
 * The account that lives on this device, for the site that has no server. One for each device. It opens the adults'
 * corner, where the children are added and taken off; it is not a lock on what the children have done, which any page of
 * the app must be able to read. Nothing is sent anywhere, and no message can ever come: a lost password means a new
 * account in the place of the old (`startOver`), and the children's records do not notice.
 *
 * Everything is one record, `poiana.account.v1`, read again before each write and written whole, so a change is either
 * made or not made. It never touches a child's key.
 */
export const ACCOUNT_KEY = 'poiana.account.v1';
const VERSION = 1;

/** Wrong tries before the first wait; then 30 seconds, and twice as long after each one more, up to a quarter of an hour. */
export const FREE_TRIES = 5;
const waitAfter = (wrong: number): number => (wrong < FREE_TRIES ? 0 : Math.min(900, 30 * 2 ** (wrong - FREE_TRIES)) * 1000);

interface Tries { n: number; until: number }
interface Stored {
  v: number;
  /** Signed in. A mark, not a key: whoever holds the tablet is already past everything it could open. Left out when signed out. */
  in?: true;
  /** The trial account: opened with one key, no password. */
  trial?: true;
  lock?: Lock;
  tries?: Tries;
}

/** What is on the device: `none`; one that opens with a password or the trial one; one that cannot be read, or of a newer version. */
export type State = 'none' | 'locked' | 'trial' | 'broken' | 'newer';

const isTries = (v: unknown): v is Tries => Number.isInteger((v as Tries | null)?.n) && typeof (v as Tries).until === 'number';

function read(): Stored | Exclude<State, 'locked' | 'trial'> {
  let raw: string | null;
  try { raw = localStorage.getItem(ACCOUNT_KEY); } catch { return 'none'; }
  if (raw === null) return 'none';
  try {
    const s = JSON.parse(raw) as Partial<Stored> | null;
    if (typeof s?.v === 'number' && s.v > VERSION) return 'newer';
    if (s?.v !== VERSION || !(s.trial === true || isLock(s.lock))) return 'broken';
    return { ...s, v: VERSION, tries: isTries(s.tries) ? s.tries : undefined };
  } catch { return 'broken'; }
}

function write(next: Stored): boolean {
  try {
    if (read() === 'broken') { try { localStorage.setItem(`${ACCOUNT_KEY}.corrupt`, localStorage.getItem(ACCOUNT_KEY)!); } catch { /* no room for a copy */ } }
    localStorage.setItem(ACCOUNT_KEY, JSON.stringify(next));
    return true;
  } catch { return false; }
}

const no = (why: No['why'], wait?: number): No => ({ step: 'no', why, ...(wait ? { wait: Math.ceil(wait / 1000) } : {}) });
const IN: Answer = { step: 'in' };

/** Signed in for as long as this page lives: the device had no room to remember it. */
let here = false;
/** The address just proved right with its password, for the change of the password that follows. Memory only, five minutes at most. */
let proved: { address: string; until: number } | null = null;
/** The wrong tries on this page: all there is where there is no account to keep them with, or no room. */
let loose: Tries = { n: 0, until: 0 };

/** The sign-up, and the start over that puts it in the place of an account whose password is lost. */
async function make(address: string, password: string, over: boolean): Promise<Answer> {
  const may = (): No | null => {
    const s = read();
    return s === 'newer' ? no('newer') : typeof s === 'object' && s.lock && !over ? no('taken') : null;
  };
  if (!canLock()) return no('insecure');
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX || isEasy(password, address)) return no('easy');
  const before = may();
  if (before) return before;
  const lock = await makeLock(password, address, await roundsHere());
  // (another tab may have made one in the meantime)
  const after = may();
  if (after) return after;
  if (!write({ v: VERSION, in: true, lock })) return no('storage');
  here = false; loose = { n: 0, until: 0 };
  return IN;
}

/** Tries the address and the password: the one place where they are compared. */
async function check(address: string, password: string): Promise<{ no: No } | { stored: Stored; grow?: number }> {
  if (!canLock()) return { no: no('insecure') };
  const s = read();
  if (s === 'newer') return { no: no('newer') };
  const account = typeof s === 'object' && s.lock ? s : null;
  // (kept in memory too: where the device takes no more, the tries still count for as long as the page lives)
  const tries = (account?.tries?.n ?? 0) > loose.n ? account!.tries : loose;
  const now = Date.now();
  const n = tries?.n ?? 0;
  const left = (tries?.until ?? 0) - now;
  const keep = (t: Tries) => { loose = t; if (account) write({ ...account, tries: t }); };
  if (left > 0) {
    // (a clock set back would make the wait as long as the difference: never longer than it was)
    if (left > waitAfter(n)) keep({ n, until: now + waitAfter(n) });
    return { no: no('slow', Math.min(left, waitAfter(n))) };
  }
  // the try is written down before it is made, so many at once, or a page closed half way, count as well
  keep({ n: n + 1, until: now + waitAfter(n + 1) });
  const wrong = { no: no('credentials', waitAfter(n + 1)) };
  if (!account?.lock) {
    // nobody has an account here: as long a wait, and the very same answer
    await makeLock(password, address, await roundsHere());
    return wrong;
  }
  const { right, grow } = await tryLock(account.lock, password, address);
  const latest = read();
  // (changed or taken off in another tab while the calculation ran: what was right is not any more)
  if (!right || typeof latest !== 'object' || latest.lock?.hash !== account.lock.hash) return wrong;
  loose = { n: 0, until: 0 };
  return { stored: { ...latest, tries: undefined }, grow };
}

export interface DeviceAccounts extends Accounts {
  readonly kind: 'device';
  state(): State;
  /** Opens the trial account: no address, no password. Not over an account that has one. */
  trial(): Answer;
  /** Another password for the address just signed in with on this page (`signIn` first, always). */
  renew(password: string): Promise<Answer>;
  /** The password is lost: a new account takes the place of the old one. */
  startOver(form: { address: string; password: string }): Promise<Answer>;
  /** Takes the account off the device. The children's records are not its business (storage/family.ts). */
  remove(): boolean;
}

export const deviceAccounts: DeviceAccounts = {
  kind: 'device',
  asks: { name: false, consents: false, email: false },
  ways: () => Promise.resolve(['password']),
  state() {
    const s = read();
    return typeof s === 'string' ? s : s.lock ? 'locked' : 'trial';
  },
  open(): Open | null {
    const s = read();
    return typeof s === 'object' && (s.in || here) ? { trial: !s.lock } : null;
  },
  signUp: ({ address, password }) => make(address, password, false),
  startOver: ({ address, password }) => make(address, password, true),
  async signIn({ address, password }) {
    const c = await check(address, password);
    if ('no' in c) return c.no;
    here = !write({ ...c.stored, in: true });
    proved = { address, until: Date.now() + 5 * 60_000 };
    // a lock made when this device was busy, or years ago, grows now that the password is at hand
    if (c.grow) {
      const lock = await makeLock(password, address, c.grow);
      const s = read();
      if (typeof s === 'object' && s.lock?.hash === c.stored.lock?.hash) write({ ...s, lock });
    }
    return IN;
  },
  async renew(password) {
    const s = read();
    const who = proved;
    if (!who || Date.now() > who.until || typeof s !== 'object' || !s.lock) return no('credentials');
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX || isEasy(password, who.address)) return no('easy');
    const lock = await makeLock(password, who.address, await roundsHere());
    const latest = read();
    if (typeof latest !== 'object' || latest.lock?.hash !== s.lock.hash) return no('credentials');
    if (!write({ ...latest, lock, tries: undefined, in: true })) return no('storage');
    proved = null;
    return IN;
  },
  trial() {
    const s = read();
    if (s === 'newer') return no('newer');
    if (typeof s === 'object' && s.lock) return no('taken');
    return write({ v: VERSION, trial: true, in: true }) ? IN : no('storage');
  },
  // (the mark is left out, not turned to „false”: the record gets shorter, so it can be written even when the device is full)
  signOut() {
    here = false; proved = null;
    const s = read();
    if (typeof s === 'object') write({ ...s, in: undefined });
    return Promise.resolve();
  },
  remove() {
    here = false; proved = null; loose = { n: 0, until: 0 };
    try { localStorage.removeItem(ACCOUNT_KEY); localStorage.removeItem(`${ACCOUNT_KEY}.corrupt`); } catch { return false; }
    return read() === 'none';
  },
  // the ways still to come need a server to send a message or to speak with a provider
  begin: () => Promise.resolve(no('unknown')),
  back: () => Promise.resolve(no('unknown')),
  code: () => Promise.resolve(no('unknown')),
  link: () => Promise.resolve(no('unknown')),
  forgot: () => Promise.resolve(null),
};
