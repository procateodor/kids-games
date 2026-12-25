import { afterEach, describe, expect, it, vi } from 'vitest';
import { madeUp, quickLocks } from '@/test/secrets';
import { AIM, LEAST, addressOf, isEasy, isLock, makeLock, roundsHere, tryLock } from './secret';

afterEach(() => { vi.restoreAllMocks(); });
/** Each look at the clock is this much later than the one before. */
const slow = (ms: number) => { let t = 0; vi.spyOn(performance, 'now').mockImplementation(() => (t += ms)); };

describe('what is kept of a password', () => {
  it('opens for the same password and address only, really calculated', async () => {
    const p = madeUp();
    const lock = await makeLock(p, 'Ana', 1000);
    expect((await tryLock(lock, p, ' ANA ')).right).toBe(true);
    expect((await tryLock(lock, `${p}x`, 'ana')).right).toBe(false);
    expect((await tryLock(lock, p, 'ane')).right).toBe(false);
    expect(isLock(lock)).toBe(true);
    // PBKDF2-SHA-256, as any other program would do it
    const salt = Uint8Array.from([...atob(lock.salt)].map((c) => c.charCodeAt(0)).concat(...new TextEncoder().encode('ana')));
    const { pbkdf2Sync } = await import('node:crypto');
    expect(pbkdf2Sync(p.normalize('NFKC'), salt, 1000, 32, 'sha256').toString('base64')).toBe(lock.hash);
  });

  it('never looks the same twice, and holds neither the password nor the address', async () => {
    const p = madeUp();
    quickLocks();
    const [a, b] = [await makeLock(p, 'ana@example.test', 5), await makeLock(p, 'ana@example.test', 5)];
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
    expect(JSON.stringify(a)).not.toMatch(new RegExp(`ana|${p}`));
  });

  it('counts an accent typed in two ways as one', async () => {
    quickLocks();
    const p = `${madeUp()}ă`;
    expect((await tryLock(await makeLock(p.normalize('NFC'), 'a', 5), p.normalize('NFD'), 'a')).right).toBe(true);
  });

  it('works as long as the device can bear: the aim on a quick one, never under the least on a slow one', async () => {
    quickLocks();
    slow(20); expect(await roundsHere()).toBe(AIM);
    slow(250); expect(await roundsHere()).toBe(300_000);
    slow(5000); expect(await roundsHere()).toBe(LEAST);
  });

  it('says when a lock could be stronger by now, and not for a little', async () => {
    quickLocks();
    const p = madeUp();
    const lock = await makeLock(p, 'a', 100_000);
    slow(100); expect((await tryLock(lock, p, 'a')).grow).toBe(AIM);
    slow(1400); expect((await tryLock(lock, p, 'a')).grow).toBeUndefined();
  });

  it('knows a lock from anything else', () => {
    const ok = { salt: btoa('s'.repeat(16)), hash: btoa('h'.repeat(32)), rounds: 5 };
    expect(isLock(ok)).toBe(true);
    for (const bad of [null, 'x', {}, { ...ok, salt: 'x' }, { ...ok, hash: '§' }, { ...ok, rounds: 0 }, { ...ok, rounds: 1e9 }, { ...ok, rounds: '5' }]) expect(isLock(bad)).toBe(false);
  });
});

describe('a password tried first by anyone', () => {
  it.each(['aaaaaaaaaaaa', '1234567890', 'qwertyuiop', 'abababababab', 'parola1234', 'Parola123456', 'password123', 'poiana12345'])('%s is refused', (p) => expect(isEasy(p, 'ana')).toBe(true));
  it('and so is the address itself', () => {
    expect(isEasy('ana.popescu@example.test', 'Ana.Popescu@example.test')).toBe(true);
    expect(isEasy('ana.popescu12', 'ana.popescu@example.test')).toBe(true);
  });
  it('one made up, or a few words, is not', () => {
    expect(isEasy(madeUp(), 'ana')).toBe(false);
    expect(isEasy(['trei', 'mere', 'pe', 'masă'].join(' '), 'ana')).toBe(false);
  });
  it('an address counts the same however it is typed', () => expect(addressOf('  Ana@Example.test ')).toBe('ana@example.test'));
});
