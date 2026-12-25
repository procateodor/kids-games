import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { madeUp, quickLocks } from '@/test/secrets';
import type { DeviceAccounts } from './device';

const KEY = 'poiana.account.v1';
const kept = () => JSON.parse(localStorage.getItem(KEY)!) as { v: number; in?: true; trial?: true; lock?: { rounds: number; hash: string }; tries?: { n: number; until: number } };
/** A page of the app: its memory starts afresh. */
const open = async (): Promise<DeviceAccounts> => { vi.resetModules(); return (await import('./device')).deviceAccounts; };
const address = 'ana@example.test';
const why = (a: object) => ('why' in a ? a.why : 'in');
const full = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
let password = '';
let asked: number[] = [];
beforeEach(() => { password = madeUp(); asked = quickLocks(); });
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

/** An account made and signed out of, on a page opened again. */
async function made() {
  const a = await open();
  expect(await a.signUp({ address, password, locale: 'ro' })).toEqual({ step: 'in' });
  await a.signOut();
  return open();
}

describe('an account made on the device', () => {
  it('is open at once, stays open on the next page, and closes when signed out of', async () => {
    const a = await open();
    expect([a.state(), a.open()]).toEqual(['none', null]);
    await a.signUp({ address, password, locale: 'ro' });
    expect([a.state(), a.open()]).toEqual(['locked', { trial: false }]);
    const b = await open();
    expect(b.open()).toEqual({ trial: false });
    await b.signOut();
    expect([b.open(), (await open()).open(), b.state()]).toEqual([null, null, 'locked']);
    expect(await b.signIn({ address: ' ANA@example.test', password })).toEqual({ step: 'in' });
    expect((await open()).open()).toEqual({ trial: false });
  });

  it('keeps the lock and marks, nothing that was typed', async () => {
    await made();
    expect(Object.keys(kept()).sort()).toEqual(['lock', 'v']);
    expect(Object.keys(kept().lock!).sort()).toEqual(['hash', 'rounds', 'salt']);
    expect(kept().lock!.rounds).toBeGreaterThanOrEqual(100_000);
    expect(JSON.stringify({ ...localStorage })).not.toMatch(new RegExp(`${password}|example`, 'i'));
  });

  it('is never written over by another sign-up, even one made in another tab meanwhile', async () => {
    const a = await made();
    const before = localStorage.getItem(KEY);
    expect(why(await a.signUp({ address: 'dan', password: madeUp(), locale: 'ro' }))).toBe('taken');
    expect(localStorage.getItem(KEY)).toBe(before);
    localStorage.clear();
    const [one, two] = [await open(), await open()];
    const both = await Promise.all([one.signUp({ address, password, locale: 'ro' }), two.signUp({ address: 'dan', password: madeUp(), locale: 'ro' })]);
    expect(both.map(why).sort()).toEqual(['in', 'taken']);
  });

  it('asks for ten characters that are not tried first by anyone', async () => {
    const a = await open();
    for (const p of [password.slice(0, 9), 'x'.repeat(200), 'z'.repeat(12), address]) expect(why(await a.signUp({ address, password: p, locale: 'ro' }))).toBe('easy');
    expect(localStorage.length).toBe(0);
  });
});

describe('a wrong password', () => {
  it('gets the same answer as an address nobody has, after the same work, with or without an account', async () => {
    const a = await made();
    asked.length = 0;
    const answers = [await a.signIn({ address, password: madeUp() }), await a.signIn({ address: 'dan', password })];
    const work = asked.filter((n) => n >= 100_000).length;
    localStorage.clear();
    asked.length = 0;
    const b = await open();
    answers.push(await b.signIn({ address, password }), await b.signIn({ address: 'dan', password }));
    expect(answers).toEqual(Array(4).fill({ step: 'no', why: 'credentials' }));
    expect(asked.filter((n) => n >= 100_000).length).toBe(work);
  });

  it('waits after the fifth: 30 seconds, then twice as long, a quarter of an hour at most; the right one is not even tried', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const a = await made();
    const wrong = () => a.signIn({ address, password: 'x'.repeat(12) });
    for (let i = 0; i < 4; i++) expect(await wrong()).toEqual({ step: 'no', why: 'credentials' });
    expect(await wrong()).toEqual({ step: 'no', why: 'credentials', wait: 30 });
    asked.length = 0;
    expect(await (await open()).signIn({ address, password })).toEqual({ step: 'no', why: 'slow', wait: 30 });
    expect(asked).toEqual([]);
    for (const wait of [60, 120, 240, 480, 900, 900]) {
      vi.setSystemTime(Date.now() + 900_000);
      expect(await wrong()).toEqual({ step: 'no', why: 'credentials', wait });
    }
    vi.setSystemTime(Date.now() + 900_000);
    expect(await a.signIn({ address, password })).toEqual({ step: 'in' });
    expect(kept().tries).toBeUndefined();
  });

  it('counts the same for many tries at once, for a page closed half way and for a device that takes no more', async () => {
    const a = await made();
    const many = await Promise.all(Array.from({ length: 12 }, () => a.signIn({ address, password: madeUp() })));
    expect(many.filter((x) => why(x) === 'credentials')).toHaveLength(5);
    localStorage.clear();
    const b = await made();
    void b.signIn({ address, password: madeUp() });
    expect(kept().tries?.n).toBe(1);
    const spy = full();
    const c = await open();
    for (let i = 0; i < 4; i++) await c.signIn({ address, password: madeUp() });
    expect(why(await c.signIn({ address, password }))).toBe('slow');
    spy.mockRestore();
  });

  it('a clock set back does not make the wait longer than it was', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const a = await made();
    for (let i = 0; i < 5; i++) await a.signIn({ address, password: madeUp() });
    vi.setSystemTime(Date.now() - 86_400_000 * 365);
    expect(await a.signIn({ address, password })).toEqual({ step: 'no', why: 'slow', wait: 30 });
    vi.setSystemTime(Date.now() + 31_000);
    expect(why(await a.signIn({ address, password }))).toBe('in');
  });
});

describe('the lock grows with the devices', () => {
  it('at a good sign-in, and the same password still opens it', async () => {
    const a = await made();
    localStorage.setItem(KEY, JSON.stringify({ ...kept(), lock: { ...kept().lock, rounds: 100_000 } }));
    let t = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (t += 50));
    await a.signIn({ address, password });
    expect(kept().lock!.rounds).toBe(600_000);
    await a.signOut();
    expect(why(await a.signIn({ address, password }))).toBe('in');
  });
});

describe('another password', () => {
  it('asks for the one of now first, on this page and not long ago', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const a = await made();
    const next = madeUp();
    expect(why(await a.renew(next))).toBe('credentials');
    await a.signIn({ address, password });
    expect(why(await a.renew('scurt'))).toBe('easy');
    expect(why(await a.renew(next))).toBe('in');
    expect(why(await a.renew(madeUp()))).toBe('credentials');
    await a.signOut();
    expect(why(await a.signIn({ address, password }))).toBe('credentials');
    expect(why(await a.signIn({ address, password: next }))).toBe('in');
    vi.setSystemTime(Date.now() + 6 * 60_000);
    expect(why(await a.renew(madeUp()))).toBe('credentials');
  });

  it('not kept when there is no room: the old one still opens', async () => {
    const a = await made();
    await a.signIn({ address, password });
    const spy = full();
    expect(why(await a.renew(madeUp()))).toBe('storage');
    spy.mockRestore();
    await a.signOut();
    expect(why(await a.signIn({ address, password }))).toBe('in');
  });
});

describe('the password is lost', () => {
  it('says that no message can come, and a new account takes the place of the old one; the children’s keys stay', async () => {
    localStorage.setItem('poiana.gamification.v1', 'stars');
    localStorage.setItem('poiana.who.v1', 'kids');
    const a = await made();
    expect(await a.forgot(address)).toBeNull();
    const next = madeUp();
    expect(why(await a.startOver({ address: 'ana2', password: next }))).toBe('in');
    await a.signOut();
    expect(why(await a.signIn({ address, password }))).toBe('credentials');
    expect(why(await a.signIn({ address: 'ana2', password: next }))).toBe('in');
    expect([localStorage.getItem('poiana.gamification.v1'), localStorage.getItem('poiana.who.v1')]).toEqual(['stars', 'kids']);
  });
});

describe('the trial account', () => {
  it('opens with one key and no password, gives way to one’s own, never the other way round', async () => {
    const a = await open();
    expect(why(a.trial())).toBe('in');
    expect([a.state(), a.open()]).toEqual(['trial', { trial: true }]);
    await a.signOut();
    expect([a.open(), a.state()]).toEqual([null, 'trial']);
    a.trial();
    await a.signUp({ address, password, locale: 'ro' });
    expect(a.open()).toEqual({ trial: false });
    expect(why(a.trial())).toBe('taken');
    expect(kept().trial).toBeUndefined();
  });
});

describe('taking the account off the device', () => {
  it('leaves nothing of it, a set-aside copy included, and nothing of the children’s is touched', async () => {
    localStorage.setItem('poiana.gamification.v1', 'stars');
    const a = await made();
    localStorage.setItem(`${KEY}.corrupt`, 'x');
    expect(a.remove()).toBe(true);
    expect(Object.keys(localStorage)).toEqual(['poiana.gamification.v1']);
    expect([a.state(), a.open()]).toEqual(['none', null]);
  });
});

describe('a record that cannot be used', () => {
  it('broken: nobody is signed in, and a new account keeps the old value aside', async () => {
    for (const bad of ['{', 'null', '5', '{"v":1}', '{"v":1,"lock":{"salt":"x"}}', '{"v":"1","trial":true}']) {
      localStorage.clear();
      localStorage.setItem(KEY, bad);
      const a = await open();
      expect([a.state(), a.open()], bad).toEqual(['broken', null]);
      expect(why(await a.signIn({ address, password }))).toBe('credentials');
      expect(localStorage.getItem(KEY)).toBe(bad);
      expect(why(await a.signUp({ address, password, locale: 'ro' }))).toBe('in');
      expect(localStorage.getItem(`${KEY}.corrupt`)).toBe(bad);
    }
  });

  it('of a newer version: it is left as it is', async () => {
    const raw = JSON.stringify({ v: 2, in: true, keys: [] });
    localStorage.setItem(KEY, raw);
    const a = await open();
    expect([a.state(), a.open()]).toEqual(['newer', null]);
    await a.signOut();
    expect([await a.signIn({ address, password }), await a.signUp({ address, password, locale: 'ro' }), await a.startOver({ address, password }), a.trial()].map(why)).toEqual(Array(4).fill('newer'));
    expect(localStorage.getItem(KEY)).toBe(raw);
  });

  it('no room: no account is made, and one that is there opens for this page', async () => {
    let spy = full();
    const a = await open();
    expect([why(await a.signUp({ address, password, locale: 'ro' })), why(a.trial()), a.open()]).toEqual(['storage', 'storage', null]);
    spy.mockRestore();
    const b = await made();
    spy = full();
    expect(why(await b.signIn({ address, password }))).toBe('in');
    expect(b.open()).toEqual({ trial: false });
    await b.signOut();
    expect(b.open()).toBeNull();
    spy.mockRestore();
  });

  it('a page that is not secure has no WebCrypto: no account, and nothing weaker in its place', async () => {
    const a = await open();
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) });
    expect([await a.signUp({ address, password, locale: 'ro' }), await a.signIn({ address, password })].map(why)).toEqual(['insecure', 'insecure']);
    vi.unstubAllGlobals();
    expect(localStorage.length).toBe(0);
  });
});
