import { describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, runsOf, type Page } from '@/test/pages';

const WHO = 'poiana.who.v1';
const list = () => JSON.parse(localStorage.getItem(WHO)!) as { v: number; now: string; kids: { id: string; face: string }[]; gone: string[] };
const settingsOf = (id: string) => (JSON.parse(localStorage.getItem(id ? `poiana.settings.v1@${id}` : 'poiana.settings.v1')!) as { state: Record<string, unknown> }).state;
/** A device where the first child has played, and a second has been added. */
async function two() {
  const p = await openPage();
  playOnce(p); playOnce(p);
  const kid = p.family.addKid('mimi');
  if (typeof kid === 'string') throw new Error(kid);
  return { p, id: kid.id };
}
/** Storage that takes no more: every write, or only those of one key. */
const full = (only?: string) => {
  const real = Storage.prototype.setItem;
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
    if (!only || k === only) throw new DOMException('full', 'QuotaExceededError');
    real.call(this, k, v);
  });
};

describe('one child (every device until a grown-up adds another)', () => {
  it('plays under the very keys there always were, and nothing new is written', async () => {
    const p = await openPage();
    p.follow.startFollowing()();
    playOnce(p);
    expect(p.who).toBe('');
    expect(p.keyOf('poiana.avatar.v1')).toBe('poiana.avatar.v1');
    expect(p.several()).toBe(false);
    expect(p.family.family()).toEqual({ now: '', kids: [{ id: '', face: 'tup' }], newer: false });
    expect(Object.keys(localStorage)).toEqual(['poiana.gamification.v1']);
  });

  it('keeps what an older version of the app stored: it is the first child’s, before and after another is added', async () => {
    const old = await openPage();
    playOnce(old);
    const before = localStorage.getItem('poiana.gamification.v1');
    const p = await openPage();
    expect(p.game.getState().data.stats.runs).toBe(1);
    p.family.addKid('oac');
    expect(localStorage.getItem('poiana.gamification.v1')).toBe(before);
    expect(list()).toMatchObject({ v: 1, now: '', kids: [{ id: '', face: 'tup' }, { face: 'oac' }] });
  });
});

describe('several children', () => {
  it('has at most six, each with another face and an id made at random', async () => {
    const p = await openPage();
    for (const f of ['mimi', 'mimi', 'mimi', 'nori', 'tup'] as const) expect(p.family.addKid(f)).toMatchObject({ id: expect.stringMatching(/^[a-z2-9]{6}$/) as string });
    expect(p.family.addKid('sori')).toBe('full');
    const { kids } = p.family.family();
    expect(kids).toHaveLength(6);
    expect(new Set(kids.map((k) => k.face)).size).toBe(6);
    expect(new Set(kids.map((k) => k.id)).size).toBe(6);
  });

  it('gives each a record of their own: a switch is one page over and another begun', async () => {
    const { p, id } = await two();
    p.hub.getState().toggleFavourite('racheta');
    expect(await p.family.play(id)).toBe('away');
    expect(p.loads).toEqual(['jocuri/']);
    const q = await openPage();
    expect(q.who).toBe(id);
    expect(q.game.getState().data.stats.runs).toBe(0);
    expect(q.hub.getState().favourites).toEqual([]);
    playOnce(q);
    expect([runsOf(''), runsOf(id)]).toEqual([2, 1]);
    expect(await q.family.play('')).toBe('away');
    const r = await openPage();
    expect([r.who, r.game.getState().data.stats.runs, r.hub.getState().favourites]).toEqual(['', 2, ['racheta']]);
  });

  it('keeps each child’s meadow and picture of the week apart; a new child starts with none', async () => {
    const { p, id } = await two();
    const memory = (q: Page) => { const { grown, week, news } = q.hub.getState(); return { grown, week, news }; };
    const none = { grown: null, week: null, news: null };
    const ofFirst = { grown: 7, week: { start: '2026-12-21', stars: 9, levels: 4, seen: { sarpele: 4 } }, news: { start: '2026-12-14', stars: 6, levels: 3, xp: 40, days: 2, games: ['sarpele'] } };
    p.hub.getState().remember(ofFirst);
    await p.family.play(id);
    const q = await openPage();
    expect([q.who, memory(q)]).toEqual([id, none]);
    const ofSecond = { grown: 1, week: { start: '2026-12-21', stars: 0, levels: 0, seen: {} }, news: null };
    q.hub.getState().remember(ofSecond);
    await q.family.play('');
    const r = await openPage();
    expect(memory(r)).toEqual(ofFirst);
    r.hub.getState().remember({ news: null });         // (the first one has seen the picture and put it away)
    await r.family.play(id);
    const second = await openPage();
    expect(memory(second)).toEqual(ofSecond);
    // a third one, who comes later, starts with none as well
    const third = second.family.addKid('oac') as { id: string };
    await second.family.play(third.id);
    expect(memory(await openPage())).toEqual(none);
  });

  it('gives each child an album of their own', async () => {
    const { p, id } = await two();
    p.game.getState().addStickers(['sarpele/mere']);
    await p.family.play(id);
    const q = await openPage();
    expect(q.game.getState().data.stickers).toEqual([]);
    q.game.getState().addStickers(['racheta/luna']);
    await q.family.play('');
    expect((await openPage()).game.getState().data.stickers).toEqual(['sarpele/mere']);
  });

  it('keeps each child’s own settings, and the tablet’s language, sound and class mode whoever plays', async () => {
    const p = await openPage();
    p.settings.getState().set('locale', 'en');
    p.settings.getState().set('theme', 'contrast');
    const kid = p.family.addKid('ilinca') as { id: string };
    // (the new child starts in the language of now, without the contrast one pair of eyes needs)
    expect(settingsOf(kid.id)).toMatchObject({ locale: 'en', theme: 'system' });
    p.settings.getState().set('muted', false);                      // (an answer to „Vrei sunet?”: nobody is asked again)
    p.settings.getState().set('sfxVolume', 0.3);
    await p.family.play(kid.id);
    const q = await openPage();
    expect(q.settings.getState()).toMatchObject({ locale: 'en', theme: 'system', muted: false, soundAsked: 3, sfxVolume: 0.3 });
    q.settings.getState().set('locale', 'ro');
    q.settings.getState().set('muted', true);
    await q.family.play('');
    const r = await openPage();
    expect(r.settings.getState()).toMatchObject({ locale: 'ro', theme: 'contrast', muted: true });   // (the language is the family's)
  });

  it('a second child on a device that has kept nothing yet: the turn stays with the first', async () => {
    localStorage.clear();
    const p = await openPage();
    p.family.addKid('oac');
    expect([list().now, list().kids.map((k) => k.face)]).toEqual(['', ['tup', 'oac']]);
  });

  it('tells the one who plays here from the one who played last', async () => {
    const { p, id } = await two();
    expect(await p.family.play('')).toBe('here');
    expect(await p.family.play(id)).toBe('away');
    // still this page: a press on its own face takes the turn back without a new page
    expect(p.family.family().now).toBe(id);
    expect(await p.family.play('')).toBe('here');
    expect(p.family.family().now).toBe('');
    expect(await p.family.play('nobody')).toBe('gone');
  });

  it('changes a face, never to one another child has', async () => {
    const { p, id } = await two();
    expect(p.family.changeFace(id, 'sori')).toBeNull();
    expect(p.family.changeFace(id, 'tup')).toBeNull();
    expect(p.family.family().kids).toEqual([{ id: '', face: 'tup' }, { id, face: 'sori' }]);
  });
});

describe('the server’s classes', () => {
  it('signing out lets every child go from its class and touches nothing else of theirs', async () => {
    const { p, id } = await two();
    const key = `poiana.settings.v1@${id}`;
    const before = settingsOf(id);
    localStorage.setItem(key, JSON.stringify({ version: 1, state: { ...before, activeClassId: 'c-1' } }));
    p.family.leaveClasses();
    expect(settingsOf(id)).toEqual({ ...before, activeClassId: 'local' });
  });
});

describe('a switch that cannot be made is not made', () => {
  it('without the internet and before the app is saved on the device, the child stays and nothing changes', async () => {
    const { p, id } = await two();
    p.family.page.can = async () => false;
    const before = { ...localStorage };
    expect(await p.family.play(id)).toBe('offline');
    expect({ ...localStorage }).toEqual(before);
    expect(p.loads).toEqual([]);
  });

  it('with no room for who plays, the same', async () => {
    const { p, id } = await two();
    const spy = full(WHO);
    expect(await p.family.play(id)).toBe('storage');
    spy.mockRestore();
    expect(p.loads).toEqual([]);
    expect(p.family.family().now).toBe('');
  });

  it('interrupted before its one write, the next start finds the one who played; after it, the other', async () => {
    const { p, id } = await two();
    // (the power goes as who plays is about to be written: the tablet's settings had already been handed on)
    const spy = full(WHO);
    await p.family.play(id);
    spy.mockRestore();
    expect((await openPage()).who).toBe('');
    // (the page dies right after the write, before another is asked for)
    const q = await openPage();
    q.family.page.load = () => { throw new Error('gone'); };
    await expect(q.family.play(id)).rejects.toThrow('gone');
    const r = await openPage();
    expect([r.who, runsOf(''), runsOf(id)]).toEqual([id, 2, 0]);
  });
});

describe('adding a child when the device is full', () => {
  it('leaves nothing behind, at whichever write the room ends', async () => {
    const p = await openPage();
    playOnce(p);
    const before = { ...localStorage };
    for (const only of [undefined, WHO]) {
      const spy = full(only);
      expect(p.family.addKid('nori')).toBe('storage');
      spy.mockRestore();
      expect({ ...localStorage }).toEqual(before);
    }
  });
});

describe('a new child from „Cine se joacă?”', () => {
  it('is in the list and plays, in one write; the first child’s record is not touched, and nobody is asked who plays', async () => {
    const p = await openPage();
    playOnce(p); playOnce(p);
    const before = localStorage.getItem('poiana.gamification.v1');
    const writes = vi.spyOn(Storage.prototype, 'setItem');
    expect(await p.family.welcome('mimi')).toBe('away');
    expect(writes.mock.calls.filter(([k]) => k === WHO)).toHaveLength(1);
    const { now, kids } = list();
    expect([p.loads, kids, runsOf(''), runsOf(now)]).toEqual([['jocuri/'], [{ id: '', face: 'tup' }, { id: now, face: 'mimi' }], 2, 0]);
    expect(localStorage.getItem('poiana.gamification.v1')).toBe(before);
    writes.mockRestore();
    const q = await openPage();
    const { asks } = await import('./turn');
    expect([q.who, q.game.getState().data.stats.runs, q.settings.getState().welcomed, asks()]).toEqual([now, 0, p.settings.getState().welcomed, false]);
    playOnce(q);
    expect([runsOf(''), runsOf(now)]).toEqual([2, 1]);
  });

  it('nobody is added where their page could not come, nor where something won or the list finds no room, nor to a full or a newer list', async () => {
    const p = await openPage();
    playOnce(p);
    const kept = () => JSON.stringify({ ...localStorage });
    let before = kept();
    p.family.page.can = async () => false;
    expect(await p.family.welcome('mimi')).toBe('offline');
    p.family.page.can = async () => true;
    let spy = full(WHO);
    expect(await p.family.welcome('mimi')).toBe('storage');
    spy.mockRestore();
    expect([kept(), p.loads]).toEqual([before, []]);
    spy = full('poiana.gamification.v1');
    playOnce(p);
    expect(await p.family.welcome('mimi')).toBe('storage');
    spy.mockRestore();
    expect([kept(), p.loads]).toEqual([before, []]);
    for (const f of ['mimi', 'oac', 'nori', 'sori', 'ilinca'] as const) p.family.addKid(f);
    expect(p.family.hasRoom()).toBe(false);
    expect(await p.family.welcome('martinel')).toBe('full');
    localStorage.setItem(WHO, JSON.stringify({ ...list(), v: 9, kids: list().kids.slice(0, 2) }));
    before = localStorage.getItem(WHO)!;
    expect([p.family.hasRoom(), await p.family.welcome('martinel'), localStorage.getItem(WHO)]).toEqual([false, 'newer', before]);
  });

  it('knows who has done nothing yet: not one who has played, or has a character; one alone on the device is its child', async () => {
    const p = await openPage();
    expect(p.family.unplayed()).toEqual([]);
    playOnce(p);
    const [a, b, c] = (['mimi', 'oac', 'nori'] as const).map((f) => (p.family.addKid(f) as { id: string }).id);
    expect(p.family.unplayed().map((k) => k.id)).toEqual([a, b, c]);
    localStorage.setItem(`poiana.avatar.v1@${a}`, JSON.stringify({ state: { look: { pieces: { kind: 'fox' } } }, version: 1 }));
    expect(await p.family.play(b!)).toBe('away');
    playOnce(await openPage());
    expect((await openPage()).family.unplayed().map((k) => k.id)).toEqual([c]);
  });

  it('a wish marked, or a name turned, is a child’s own before their first game: the next new child is not given that place', async () => {
    const p = await openPage();
    playOnce(p);
    const [a, b, c] = (['mimi', 'oac', 'nori'] as const).map((f) => (p.family.addKid(f) as { id: string }).id);
    const { emptyAvatar } = await import('@/avatar/store');
    for (const [id, own] of [[a, { wish: 'pal/balaur' }], [b, { name: { noun: 'fox', word: 'happy' } }], [c, {}]] as const) localStorage.setItem(`poiana.avatar.v1@${id}`, JSON.stringify({ state: { ...emptyAvatar, ...own }, version: 1 }));
    expect(p.family.unplayed().map((k) => k.id)).toEqual([c]);
  });
});

describe('leaving a page on a full device', () => {
  it('a switch waits until what was won is kept: it stays and says so, then goes with everything', async () => {
    const { p, id } = await two();
    const spy = full('poiana.gamification.v1');
    playOnce(p); playOnce(p);
    expect(await p.family.play(id)).toBe('storage');
    expect([p.loads, list().now, p.game.getState().data.stats.runs]).toEqual([[], '', 4]);
    spy.mockRestore();                                 // (somebody made room)
    expect(await p.family.play(id)).toBe('away');
    expect(runsOf('')).toBe(4);
  });

  it('a child taken off while the switch to them waits: the switch is off, and nobody’s record begins', async () => {
    const { p, id } = await two();
    const other = await openPage();
    p.family.page.can = async () => { other.family.removeKid(id); return true; };
    expect(await p.family.play(id)).toBe('gone');
    expect([p.loads, list().now]).toEqual([[], '']);
    // even if the word of whose turn it is came last, the page is for a child there is
    localStorage.setItem(WHO, JSON.stringify({ ...list(), now: id }));
    const q = await openPage();
    q.follow.startFollowing()();
    playOnce(q);
    await vi.waitFor(() => expect(q.loads).toEqual(['again']));
    expect([(await openPage()).who, list().now, runsOf(id)]).toEqual(['', '', 0]);
    // (and where even that word finds no room, the page does not load over and over)
    localStorage.setItem(WHO, JSON.stringify({ ...list(), now: id }));
    const r = await openPage();
    const spy = full(WHO);
    r.follow.startFollowing()();
    spy.mockRestore();
    await new Promise((done) => setTimeout(done, 20));
    expect(r.loads).toEqual([]);
  });
});

describe('taking a child off', () => {
  it('removes everything they had and nothing of the others’', async () => {
    const { p, id } = await two();
    await p.family.play(id);
    const q = await openPage();
    playOnce(q);
    q.hub.getState().toggleFavourite('oricare');
    localStorage.setItem(`poiana.gamification.v1@${id}.corrupt`, 'x');
    localStorage.setItem(`poiana.avatar.v1@${id}`, '{}');
    localStorage.setItem(`poiana.goana.runner@${id}`, 'oac');
    // the page of that very child: it writes nothing more, so the record does not come back
    expect(q.family.removeKid(id)).toBeNull();
    playOnce(q);
    q.settings.getState().set('locale', 'en');
    expect(Object.keys(localStorage).filter((k) => k.includes(id))).toEqual([]);
    expect(list()).toMatchObject({ now: '', gone: [id] });
    expect(runsOf('')).toBe(2);
  });

  it('may be the first one too: only their keys go, and the next child plays on', async () => {
    const { p, id } = await two();
    localStorage.setItem('poiana.goana.runner', 'oac');
    localStorage.setItem('poiana.offline.v1', 'b1');
    expect(p.family.removeKid('')).toBeNull();
    expect(Object.keys(localStorage).sort()).toEqual(['poiana.offline.v1', `poiana.settings.v1@${id}`, WHO].sort());
    const q = await openPage();
    expect(q.who).toBe(id);
    expect(q.family.family().kids).toEqual([{ id, face: 'mimi' }]);
  });

  it('never leaves the device without a child', async () => {
    const p = await openPage();
    expect(p.family.removeKid('')).toBe('last');
  });

  it('is not half done when the device is full: the list lets go first, or nothing does', async () => {
    const { p, id } = await two();
    const spy = full(WHO);
    expect(p.family.removeKid(id)).toBe('storage');
    spy.mockRestore();
    expect(p.family.family().kids).toHaveLength(2);
    expect(localStorage.getItem(`poiana.settings.v1@${id}`)).not.toBeNull();
    // what was let go to make room is back, since nothing was deleted
    p.hub.getState().toggleFavourite('sarpele');
    localStorage.setItem('poiana.gamification.v1.corrupt', 'x');
    const before = { ...localStorage };
    for (const remove of [() => p.family.removeKid(''), () => p.family.renewKid(''), () => p.family.removeAll()]) {
      const again = full(WHO);
      expect(remove()).toBe('storage');
      again.mockRestore();
      expect({ ...localStorage }).toEqual(before);
    }
  });

  it('what a sleeping tab writes for them afterwards goes at the next start', async () => {
    const { p, id } = await two();
    p.family.removeKid(id);
    localStorage.setItem(`poiana.gamification.v1@${id}`, localStorage.getItem('poiana.gamification.v1')!);
    const q = await openPage();
    expect(q.family.family().kids).toHaveLength(1);
    q.follow.startFollowing()();
    expect(localStorage.getItem(`poiana.gamification.v1@${id}`)).toBeNull();
  });

  it('everyone at once: one new child is left, with the language and the look of now', async () => {
    const { p, id } = await two();
    p.settings.getState().set('locale', 'en');
    expect(p.family.removeAll()).toBeNull();
    playOnce(p);
    // (an id of their own: a page still open for one of those before is nobody's)
    const { now } = list();
    expect(now).toMatch(/^[a-z2-9]{6}$/);
    expect(Object.keys(localStorage).sort()).toEqual([`poiana.settings.v1@${now}`, WHO].sort());
    expect(list()).toMatchObject({ kids: [{ id: now }], gone: ['', id] });
    const q = await openPage();
    expect([q.who, q.game.getState().data.stats.runs, q.settings.getState().locale, q.several()]).toEqual([now, 0, 'en', false]);
  });

  it('one who begins again: the same friend, nothing else, and nothing of the others’', async () => {
    const { p, id } = await two();
    localStorage.setItem(`poiana.gamification.v1@${id}`, localStorage.getItem('poiana.gamification.v1')!);
    expect(p.family.renewKid(id)).toBeNull();
    const [first, second] = list().kids;
    expect([first, second!.face, second!.id === id, list().now]).toEqual([{ id: '', face: 'tup' }, 'mimi', false, '']);
    expect([runsOf(''), runsOf(id), runsOf(second!.id)]).toEqual([2, 0, 0]);
    // the only child there is, on their own page
    p.family.removeKid(second!.id);
    expect(p.family.renewKid('')).toBeNull();
    playOnce(p);
    const q = await openPage();
    expect([q.who, q.game.getState().data.stats.runs, runsOf(''), q.family.family().kids.map((k) => k.face)]).toEqual([list().now, 0, 0, ['tup']]);
  });

  it('a full device can still be emptied: the longer list finds the room of what goes', async () => {
    const { p, id } = await two();
    p.hub.getState().toggleFavourite('sarpele');
    const size = () => Object.entries({ ...localStorage }).reduce((n, [k, v]) => n + k.length + String(v).length, 0);
    const room = size();
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (size() - (localStorage.getItem(k)?.length ?? -k.length) + v.length > room) throw new DOMException('full', 'QuotaExceededError');
      real.call(this, k, v);
    });
    expect(p.family.removeKid('')).toBeNull();
    spy.mockRestore();
    expect(list()).toMatchObject({ now: id, gone: [''] });
    expect(runsOf('')).toBe(0);
  });
});

describe('an older version of the app, served again for a while after the first child was taken off', () => {
  /** It knows the plain names only: there is nothing under them, so it begins anew, and a child plays. */
  const older = (runs: number) => {
    localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { stats: { runs } } }, version: 2 }));
    localStorage.setItem('poiana.hub.v1', JSON.stringify({ state: { favourites: ['racheta'] }, version: 1 }));
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { locale: 'en' }, version: 1 }));
    localStorage.setItem('poiana.goana.runner', 'oac');
  };
  const plain = () => Object.keys(localStorage).filter((k) => !k.includes('@') && k !== WHO);
  const start = async () => { const p = await openPage(); p.follow.startFollowing()(); return p; };

  it.each(['removeKid', 'renewKid'] as const)('%s: what was played there becomes a child of its own, and the others keep theirs', async (how) => {
    const { p, id } = await two();
    expect(p.family[how]('')).toBeNull();
    const kids = list().kids;
    const a = await start();
    playOnce(a);
    const mine = a.who;
    older(25);
    const b = await start();
    const fresh = list().kids.at(-1)!;
    expect(list().kids).toEqual([...kids, fresh]);
    expect([fresh.id === '' || fresh.id === id || fresh.id === mine, new Set(list().kids.map((k) => k.face)).size]).toEqual([false, kids.length + 1]);
    expect([runsOf(fresh.id), runsOf(mine), localStorage.getItem(`poiana.goana.runner@${fresh.id}`), settingsOf(fresh.id).locale]).toEqual([25, 1, 'oac', 'en']);
    expect([plain(), b.who, list().now, b.loads]).toEqual([[], mine, mine, []]);
    // it is a child like the others from here on
    await b.family.play(fresh.id);
    const c = await start();
    expect([c.who, c.game.getState().data.stats.runs, c.hub.getState().favourites, list().kids.length]).toEqual([fresh.id, 25, ['racheta'], kids.length + 1]);
    // and a second time the same
    older(3);
    await start();
    expect([list().kids.length, runsOf(fresh.id), runsOf(list().kids.at(-1)!.id)]).toEqual([kids.length + 2, 25, 3]);
  });

  it('was only opened: nobody has played, so nobody is added', async () => {
    const { p } = await two();
    p.family.removeKid('');
    const kids = list().kids;
    localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { stats: { runs: 0 }, gems: 0, saves: {} } }, version: 2 }));
    localStorage.setItem('poiana.hub.v1', JSON.stringify({ state: { favourites: [], played: {}, grown: 0 }, version: 1 }));
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true }, version: 1 }));
    await start();
    expect([list().kids, plain()]).toEqual([kids, []]);
  });

  it('no room to move all of it: it stays where it is, whole, until there is', async () => {
    const { p } = await two();
    p.family.removeKid('');
    older(25);
    const before = { ...localStorage };
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k.startsWith('poiana.goana.runner@')) throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); });
    await start();
    spy.mockRestore();
    expect({ ...localStorage }).toEqual(before);
    await start();
    expect([list().kids.length, runsOf(list().kids[1]!.id)]).toEqual([2, 25]);
  });
});

describe('a list that is broken, lost or not of this version', () => {
  it('a list that has lost the first child: they are found again by what they have played, and not by settings alone', async () => {
    const { id } = await two();
    const kept = localStorage.getItem('poiana.gamification.v1')!;
    localStorage.setItem(WHO, JSON.stringify({ v: 1, now: id, kids: [{ id, face: 'tup' }] }));
    const p = await openPage();
    p.follow.startFollowing()();
    expect([list().now, list().kids]).toEqual([id, [{ id, face: 'tup' }, { id: '', face: 'martinel' }]]);
    expect(runsOf('')).toBe(2);
    localStorage.setItem(WHO, JSON.stringify({ v: 1, now: id, kids: [{ id, face: 'tup' }] }));
    localStorage.removeItem('poiana.gamification.v1');
    localStorage.setItem('poiana.settings.v1', '{"state":{"welcomed":true},"version":1}');
    expect((await openPage()).family.family().kids.map((k) => k.id)).toEqual([id]);
    localStorage.setItem('poiana.gamification.v1', kept);
    localStorage.setItem(WHO, JSON.stringify({ v: 1, now: id, kids: [{ id, face: 'tup' }], gone: [''], swept: false }));
    expect((await openPage()).family.family().kids.map((k) => k.id)).toEqual([id]);
  });

  it.each([
    ['no turn in it', { v: 1, kids: [{ id: 'abc234', face: 'oac' }] }],
    ['a turn that cannot be read', { v: 1, now: 'a b', kids: [{ id: 'abc234', face: 'oac' }] }],
    ['newer, the turn of one who is gone', { v: 2, now: 'zzz999', kids: [{ id: 'abc234', face: 'oac', age: 1 }], gone: ['zzz999'], more: 1 }],
    ['newer, no turn in it', { v: 2, kids: [{ id: 'abc234', face: 'oac' }] }],
  ])('%s: the page makes way once, and the next one is a child’s', async (_, bad) => {
    localStorage.setItem(WHO, JSON.stringify(bad));
    const seen: string[][] = [];
    for (let i = 0; i < 3; i++) {
      const p = await openPage();
      p.follow.startFollowing()();
      await new Promise((done) => setTimeout(done, 5));
      seen.push([p.who, ...p.loads]);
    }
    expect(seen[0]!.slice(1)).toEqual(['again']);
    expect(seen.slice(1)).toEqual([['abc234'], ['abc234']]);
    expect(list()).toMatchObject(bad.v === 2 ? { ...bad, now: 'abc234' } : { now: 'abc234', kids: bad.kids });
  });

  it('a list that something puts back damaged each time: one reload, not one after the other, and the page keeps what is won', async () => {
    const bad = JSON.stringify({ v: 1, kids: [{ id: 'abc234', face: 'oac' }] });
    const loads: string[] = [];
    let p!: Page;
    for (let i = 0; i < 3; i++) {
      localStorage.setItem(WHO, bad);
      p = await openPage();
      p.follow.startFollowing()();
      await new Promise((done) => setTimeout(done, 5));
      loads.push(...p.loads);
    }
    expect(loads).toEqual(['again']);
    playOnce(p);
    expect(runsOf('')).toBe(1);
    window.history.replaceState(null, '');
  });

  it('a newer list this version cannot follow is left as it is, and nothing reloads', async () => {
    const newer = JSON.stringify({ v: 2, now: 'a.b', kids: [{ id: 'a.b', face: 'oac' }] });
    localStorage.setItem(WHO, newer);
    const p = await openPage();
    p.follow.startFollowing()();
    await new Promise((done) => setTimeout(done, 5));
    expect([p.loads, localStorage.getItem(WHO)]).toEqual([[], newer]);
  });

  it('broken: the first child plays, the others are found by their records, the broken value is kept aside', async () => {
    const { id } = await two();
    for (const bad of ['{', '5', '"x"', 'null', '[]', '{"now":7,"kids":"x"}', '{"now":"../x","kids":[{"id":"a b"}]}']) {
      localStorage.setItem(WHO, bad);
      const p = await openPage();
      expect(p.who).toBe('');
      expect(p.family.family().kids.map((k) => k.id)).toEqual(['', id]);
      p.follow.startFollowing()();
      expect(list().kids.map((k) => k.id)).toEqual(['', id]);
      expect(p.several()).toBe(true);
    }
    expect(localStorage.getItem(`${WHO}.corrupt`)).toBe('[]');
    expect(runsOf('')).toBe(2);
  });

  it('two tabs that add a child at the same time: both children are there after the next start', async () => {
    const { p, id } = await two();
    const before = localStorage.getItem(WHO)!;
    const other = p.family.addKid('nori') as { id: string };
    localStorage.setItem(WHO, before);                   // the other tab wrote the list it had read a moment before
    const q = await openPage();
    expect(q.family.family().kids.map((k) => k.id)).toEqual(['', id, other.id]);
  });

  it('newer: whose turn it is may change, and nothing else of it', async () => {
    const { id } = await two();
    const newer = { v: 2, now: '', kids: [{ id: '', face: 'tup', age: 'x' }, { id, face: 'mimi' }], gone: [], groups: { a: [id] } };
    localStorage.setItem(WHO, JSON.stringify(newer));
    const p = await openPage();
    expect(p.family.family().newer).toBe(true);
    expect([p.family.addKid('nori'), p.family.removeKid(id), p.family.removeAll(), p.family.changeFace(id, 'nori')]).toEqual(['newer', 'newer', 'newer', 'newer']);
    expect(await p.family.play(id)).toBe('away');
    expect(JSON.parse(localStorage.getItem(WHO)!)).toEqual({ ...newer, now: id, at: expect.any(Number) as number });
  });

  it('the first child, once gone, does not come back by what was left when the deletion was cut short; it goes at the next start', async () => {
    const { p, id } = await two();
    const left = localStorage.getItem('poiana.gamification.v1')!;
    expect(p.family.removeKid('')).toBeNull();
    localStorage.setItem('poiana.gamification.v1', left);                          // (the power went before all of it was gone)
    for (const it of [JSON.stringify({ ...list(), swept: false }), '{"v":1,"kids":"x","gone":[""]}']) {
      localStorage.setItem(WHO, it);
      const q = await openPage();
      expect(q.family.family().kids.map((k) => k.id)).toEqual([id]);
    }
    (await openPage()).follow.startFollowing()();
    expect(localStorage.getItem('poiana.gamification.v1')).toBeNull();
  });

  it('nobody in it at all: the first child plays, and what they win from then on stays', async () => {
    localStorage.setItem(WHO, '{"v":1,"kids":[],"gone":[""]}');
    const p = await openPage();
    p.follow.startFollowing()();
    playOnce(p);
    (await openPage()).follow.startFollowing()();
    expect([p.who, runsOf(''), list().gone]).toEqual(['', 1, []]);
  });

  it('newer: nothing is deleted on its word, whatever it now means by „gone”', async () => {
    const { id } = await two();
    localStorage.setItem(`poiana.gamification.v1@${id}`, 'theirs');
    localStorage.setItem(WHO, JSON.stringify({ v: 2, now: '', kids: [{ id: '' }, { id }], gone: [id, ''] }));
    (await openPage()).follow.startFollowing()();
    expect([localStorage.getItem(`poiana.gamification.v1@${id}`), runsOf('')]).toEqual(['theirs', 2]);
  });

  it('what this version does not know in an entry stays when another entry changes', async () => {
    const { p, id } = await two();
    localStorage.setItem(WHO, JSON.stringify({ ...list(), kids: [{ id: '', face: 'tup', later: 1 }, { id, face: 'mimi' }], later: 2 }));
    p.family.changeFace(id, 'sori');
    expect(list()).toMatchObject({ later: 2, kids: [{ later: 1 }, { face: 'sori' }] });
  });

  it('no storage at all: one child, and nobody can be added', async () => {
    const p = await openPage();
    const spies = (['getItem', 'setItem'] as const).map((m) => vi.spyOn(Storage.prototype, m).mockImplementation(() => { throw new DOMException('blocked', 'SecurityError'); }));
    expect(p.family.family().kids).toEqual([{ id: '', face: 'tup' }]);
    expect(p.family.addKid('oac')).toBe('storage');
    expect(p.several()).toBe(false);
    spies.forEach((s) => s.mockRestore());
  });
});

describe('the first paint', () => {
  it('takes the look of the child who plays, and the first child’s when who plays cannot be read', async () => {
    const { readFileSync } = await import('node:fs');
    const script = readFileSync('src/design/theme-init.js', 'utf8');
    const paint = () => { document.documentElement.removeAttribute('data-theme'); new Function(script)(); return document.documentElement.getAttribute('data-theme'); };
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { theme: 'dark' }, version: 1 }));
    localStorage.setItem('poiana.settings.v1@abc234', JSON.stringify({ state: { theme: 'contrast' }, version: 1 }));
    expect(paint()).toBe('dark');
    localStorage.setItem(WHO, JSON.stringify({ v: 1, now: 'abc234' }));
    expect(paint()).toBe('contrast');
    for (const bad of ['{', 'null', '7']) { localStorage.setItem(WHO, bad); expect(paint()).toBe('dark'); }
    document.documentElement.classList.remove('dark');
  });
});
