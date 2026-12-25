import { afterEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, runsOf, tell, type Page } from '@/test/pages';
import { madeUp, quickLocks } from '@/test/secrets';
import { FACES } from './family';

/** The same order of things for the same number (mulberry32). */
const dice = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
type Tab = Page & { stop(): void };
const tabs: Tab[] = [];
const openTab = async (at: number) => {
  tabs[at]?.stop();
  const p = await openPage();
  const account = (await import('@/platform/account/device')).deviceAccounts;
  tabs[at] = Object.assign(p, { stop: p.follow.startFollowing() });
  return account;
};
afterEach(() => { tabs.splice(0).forEach((t) => t.stop()); vi.restoreAllMocks(); });

describe('records never mix and are never lost', () => {
  it.each([1, 2, 3, 4, 5, 6])('whatever the order of playing, switching, adding, removing, signing in and out, a full device and two tabs (%i)', async (seed) => {
    quickLocks();
    const rnd = dice(seed);
    const one = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)]!;
    const accounts = [await openTab(0), await openTab(1)];
    /** What each child has won, kept beside the device: the two must always agree. */
    const runs = new Map<string, number>([['', 0]]);
    let made: { address: string; password: string } | null = null;
    const secrets: string[] = [];
    const form = () => { const f = { address: `om-${madeUp().slice(0, 6)}`, password: madeUp() }; secrets.push(f.address, f.password); return f; };
    const everyTabHears = () => { for (const k of Object.keys(localStorage)) tell(k); };
    const said: string[] = [];

    for (let step = 0; step < 45; step++) {
      const at = rnd() < 0.5 ? 0 : 1;
      const tab = tabs[at]!;
      const account = accounts[at]!;
      const what = one(['play', 'play', 'play', 'switch', 'switch', 'add', 'remove', 'reload', 'in', 'out', 'up', 'wrong', 'over', 'trial', 'off', 'full']);
      said.push(`${at}:${what}`);
      if (what === 'play' && runs.has(tab.who)) { playOnce(tab); runs.set(tab.who, runs.get(tab.who)! + 1); }
      if (what === 'switch') await tab.family.play(one([...runs.keys()]));
      if (what === 'add' && runs.size < 6) { const kid = tab.family.addKid(one(FACES)); if (typeof kid !== 'string') runs.set(kid.id, 0); }
      if (what === 'remove' && runs.size > 2) { const id = one([...runs.keys()]); if (tab.family.removeKid(id) === null) { runs.delete(id); if (id === tab.who) tab.loads.push('gone'); } }
      if (what === 'up') { const f = form(); if ((await account.signUp({ ...f, locale: 'ro' })).step === 'in') made = f; }
      if (what === 'over') { const f = form(); if ((await account.startOver(f)).step === 'in') made = f; }
      if (what === 'in' && made) expect((await account.signIn(made)).step).toBe('in');
      if (what === 'wrong') await account.signIn(form());
      if (what === 'out') await account.signOut();
      if (what === 'trial') account.trial();
      if (what === 'off') { account.remove(); made = null; }
      if (what === 'full') {
        const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        tab.family.addKid('oac'); await tab.family.play(one([...runs.keys()])); tab.family.removeKid(one([...runs.keys()])); await account.signUp({ ...form(), locale: 'ro' }); await account.signOut();
        spy.mockRestore();
        // (a page that could not write starts again, as after „Nu se mai salvează”; signing out may not have been kept)
        tab.loads.push('again');
      }
      everyTabHears();
      await Promise.resolve();
      if (what === 'reload' || tab.loads.length) accounts[at] = await openTab(at);
      const other = tabs[1 - at]!;
      if (!runs.has(other.who)) accounts[1 - at] = await openTab(1 - at);

      const where = `${seed}: ${said.join(' ')}`;
      expect(tab.family.family().kids.map((k) => k.id).sort(), where).toEqual([...runs.keys()].sort());
      expect(Object.fromEntries([...runs.keys()].map((id) => [id, runsOf(id)])), where).toEqual(Object.fromEntries(runs));
      for (const t of tabs) expect(t.game.getState().data.stats.runs, where).toBe(runs.get(t.who));
      // whatever was typed never reaches the device
      const all = JSON.stringify({ ...localStorage });
      for (const s of secrets) expect(all.includes(s), 'something typed was kept').toBe(false);
    }
  });
});
