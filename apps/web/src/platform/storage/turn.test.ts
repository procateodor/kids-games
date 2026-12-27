import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, tell, toFront } from '@/test/pages';

/** When the games ask who plays: the rule, and the mark of the last time somebody was here, over days, tabs and clocks. */
const WHO = 'poiana.who.v1';
const MIN = 60_000, HOUR = 60 * MIN;
const START = new Date(2027, 0, 13, 17, 0).getTime();
const stops: Array<() => void> = [];
let hidden = false;
const list = () => JSON.parse(localStorage.getItem(WHO)!) as { now: string; at?: number; kids: unknown[] };
const later = (ms: number) => vi.setSystemTime(Date.now() + ms);
const press = () => window.dispatchEvent(new Event('pointerdown'));
/** The game's own marks on the page (Overlays.tsx): a card before or after a run, or none over a run that goes on. */
const GAME = (inside: string) => `<div data-game="sarpele">${inside}</div>`;
const REST = (kind: string, inside = '') => `<div data-scrim data-rest="${kind}">${inside}</div>`;
/** The address is a page of the games. */
const at = (path: string) => window.history.replaceState(null, '', path);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: START });
  hidden = false;
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  at('/jocuri/');
});
afterEach(() => { stops.splice(0).forEach((s) => s()); vi.useRealTimers(); vi.restoreAllMocks(); at('/'); document.body.innerHTML = ''; });

/** A page of the app from its load; `asked` counts how often an open page went to ask. */
async function open() {
  const p = await openPage();
  const { asks, wanted } = await import('@/platform/storage/turn');
  const page = { ...p, asks, wanted, asked: 0, to: '', atStart: asks() };
  stops.push(p.follow.startFollowing((to) => { page.asked++; page.to = to; }));
  return page;
}
/** Two children, and the question that comes with the second answered: the first goes on. */
async function two() {
  const p = await open();
  const kid = p.family.addKid('oac') as { id: string };
  await p.family.play('');
  return { p, id: kid.id };
}

describe('when the games ask who plays', () => {
  it('one child: never, and nothing is written for it', async () => {
    const p = await open();
    press(); playOnce(p); later(26 * HOUR); toFront(); press();
    expect([p.asks(), p.asked, (await open()).atStart, localStorage.getItem(WHO)]).toEqual([false, 0, false, null]);
  });

  it('a child is added: the next step into the games asks who plays, once, and so with a third', async () => {
    const p = await open();
    p.family.addKid('oac');
    expect([p.asks(), (await open()).atStart]).toEqual([true, true]);
    press();
    expect(p.asks()).toBe(true);                       // (the adult's presses are no answer)
    expect(await p.family.play('')).toBe('here');
    expect([p.asks(), (await open()).atStart]).toEqual([false, false]);
    p.family.addKid('mimi');
    expect([p.asks(), (await open()).atStart]).toEqual([true, true]);
  });

  it('the first opening of a day asks, once: chosen, it is not asked again for the pages after, a reload or an update', async () => {
    await two();
    later(20 * HOUR);
    const p = await open();
    expect(p.atStart).toBe(true);
    press(); p.game.getState().sync();
    expect(p.asks()).toBe(true);                       // a press is not an answer
    expect(await p.family.play('', '/jocuri/misiuni/')).toBe('here');
    expect(p.asks()).toBe(false);
    later(5 * MIN);
    expect((await open()).atStart).toBe(false);
  });

  it('a list from before there was a mark asks once', async () => {
    localStorage.setItem(WHO, JSON.stringify({ v: 1, now: '', kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }] }));
    const p = await open();
    expect(p.atStart).toBe(true);
    await p.family.play('');
    expect((await open()).atStart).toBe(false);
  });

  it('another child chosen: their page comes at the address that was asked for, and does not ask again', async () => {
    const { id } = await two();
    later(20 * HOUR);
    const p = await open();
    expect(await p.family.play(id, '/joaca/sarpele/nivel/u1-1')).toBe('away');
    expect(p.loads).toEqual(['joaca/sarpele/nivel/u1-1']);
    const q = await open();
    expect([q.who, q.atStart]).toEqual([id, false]);
  });

  it('while somebody plays it never comes, however long; a short time away neither; half an hour does', async () => {
    const { p } = await two();
    for (let i = 0; i < 12; i++) { later(10 * MIN); press(); }
    expect([p.asks(), (await open()).atStart]).toEqual([false, false]);
    later(29 * MIN);
    expect((await open()).atStart).toBe(false);
    later(31 * MIN);
    expect((await open()).atStart).toBe(true);
  });

  it('midnight is nothing by itself: the same visit goes on', async () => {
    const { p } = await two();
    while (new Date().getHours() !== 0) { later(5 * MIN); press(); }
    expect([p.asks(), (await open()).atStart]).toEqual([false, false]);
  });

  it('a game played with a controller, without a key or a finger, counts as being here', async () => {
    const { p } = await two();
    later(20 * MIN); playOnce(p);
    later(20 * MIN);
    expect(p.asks()).toBe(false);
  });

  it('class mode: never', async () => {
    const { p } = await two();
    p.settings.getState().set('classroomMode', true);
    later(20 * HOUR); toFront();
    expect([p.asks(), p.asked, (await open()).atStart]).toEqual([false, 0, false]);
  });

  it('a clock set back or forward asks once and then goes on from the new time', async () => {
    for (const by of [-30 * 24 * HOUR, 400 * 24 * HOUR]) {
      localStorage.clear();
      await two();
      later(by);
      const p = await open();
      expect(p.atStart).toBe(true);
      await p.family.play('');
      expect((await open()).atStart).toBe(false);
    }
    // a clock that is put right by a few minutes is no reason
    await two(); later(-5 * MIN);
    expect((await open()).atStart).toBe(false);
  });

  it('a page that only comes back to the front asks too, but in a game it waits until the game is left', async () => {
    const { p } = await two();
    hidden = true; toFront(); later(20 * MIN); hidden = false; toFront();
    expect(p.asked).toBe(0);
    later(20 * HOUR); toFront();
    expect(p.asked).toBe(1);
    at('/joaca/sarpele/nivel/u1-1'); document.body.innerHTML = GAME(''); toFront(); press(); playOnce(p);
    expect([p.asked, p.asks()]).toEqual([1, true]);    // (the router asks on the way out: router.tsx)
  });

  it('woken on a card before or after a run it asks at once; in a run, played or paused, it does not', async () => {
    const { p } = await two();
    later(5 * HOUR);
    const asked = (path: string, html: string) => { at(path); document.body.innerHTML = html; p.asked = 0; p.to = ''; toFront(); return p.asked ? p.to : null; };
    const level = '/joaca/sarpele/nivel/u1-2';
    expect(asked(level, GAME(REST('start')))).toBe(level);
    expect(asked('/joaca/sarpele/fara-sfarsit/calm?a=1', GAME(REST('result')))).toBe('/joaca/sarpele/fara-sfarsit/calm?a=1');
    // a level won: on to the path, where each child's own next level is marked
    expect(asked(level, GAME(REST('result', '<button data-back-to-path></button>')))).toBe('/jocuri/sarpele/');
    // what the game's page shows without the game (no hearts, the day's goal)
    expect(asked(level, '<main></main>')).toBe(level);
    expect(asked(level, GAME(''))).toBeNull();
    expect(asked(level, GAME('<div data-scrim><button>Continuă</button></div>'))).toBeNull();
    // the picture of a card that melts away over a run that has begun
    expect(asked(level, GAME('<div data-rest="start" data-leaving></div>'))).toBeNull();
    const duo = '/joaca/sarpele/in-doi';
    expect(['setup', 'pond', 'play', 'done', 'end'].map((s) => asked(duo, `<div data-duo="${s}"></div>`))).toEqual([duo, null, null, null, duo]);
    // not a page of the games
    expect(asked('/cont', '')).toBeNull();
  });

  it('„Înapoi la hartă” on an old card: after the question the map, not the level again', async () => {
    const { p } = await two();
    later(5 * HOUR);
    at('/joaca/sarpele/nivel/u1-2');
    document.body.innerHTML = GAME(REST('result', '<button id="again"></button><button data-leaves></button>'));
    document.querySelector<HTMLElement>('[data-leaves]')!.click();
    expect(p.to).toBe('/jocuri/sarpele/');
    document.querySelector<HTMLElement>('#again')!.click();
    expect(p.to).toBe('/joaca/sarpele/nivel/u1-2');
  });

  it('a press on a page left in sight: the question comes and the press does nothing; in a run it plays on', async () => {
    const { p } = await two();
    let done = 0;
    const press = (path: string, html: string) => {
      at(path); document.body.innerHTML = html;
      document.querySelector('[data-press]')!.addEventListener('click', (e) => { done++; e.preventDefault(); });
      p.asked = done = 0;
      document.querySelector<HTMLElement>('[data-press]')!.click();
      return [p.asked, done];
    };
    const key = '<button data-press>x</button>';
    const level = '/joaca/sarpele/nivel/u1-2';
    expect([press('/jocuri/misiuni/', key), press(level, GAME(REST('result', key)))]).toEqual([[0, 1], [0, 1]]);
    later(2 * HOUR);
    expect(press('/jocuri/misiuni/', key)).toEqual([1, 0]);
    for (const card of ['start', 'result']) expect(press(level, GAME(REST(card, key)))).toEqual([1, 0]);
    expect(press('/joaca/sarpele/in-doi', `<div data-duo="end">${key}</div>`)).toEqual([1, 0]);
    // in a run: „Continuă” goes on with it; „De la capăt” would begin another
    expect(press(level, GAME(`<div data-scrim>${key}</div>`))).toEqual([0, 1]);
    expect(press(level, GAME('<div data-scrim><button data-again data-press>x</button></div>'))).toEqual([1, 0]);
    // a link: the router asks on the way, and then goes on to where it leads
    expect(press('/jocuri/', '<a href="/jocuri/misiuni/" data-press>x</a>')).toEqual([0, 1]);
    expect(press('/cont', key)).toEqual([0, 1]);
    p.settings.getState().set('classroomMode', true);
    expect(press('/jocuri/misiuni/', key)).toEqual([0, 1]);
  });

  it('another child chosen in another tab: a press here leads to their page, but a run goes on to its end', async () => {
    const { p: a, id } = await two();
    const b = await open();
    await b.family.play(id);
    at('/joaca/sarpele/nivel/u1-1'); document.body.innerHTML = GAME('<button>x</button>');
    document.querySelector('button')!.click();
    expect(a.asked).toBe(0);
    document.body.innerHTML = GAME(REST('result', '<button>x</button>'));
    document.querySelector('button')!.click();
    expect(a.asked).toBe(1);
  });

  it('is another child’s only if a page loaded now would be that child’s: a list nobody can read right leads round and round nowhere', async () => {
    const KIDS = [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }];
    const lists: unknown[] = [
      { now: 'abc234', kids: KIDS }, { v: 9, now: 'abc234', kids: KIDS, more: 1 }, { now: 'zzz999', kids: KIDS }, { now: 'abc234', kids: KIDS, gone: ['abc234'] }, { now: 'a b', kids: [...KIDS, { id: 'a b' }] },
      { now: 7, kids: [...KIDS, { id: 7 }] }, { now: 'abc234', kids: 'x' }, { now: 'abc234', kids: [null, 3] }, { kids: KIDS }, null, 5,
    ];
    const found: unknown[] = [];
    for (const it of lists) {
      localStorage.clear();
      const old = await open();                           // the first child's page, before the list was written
      localStorage.setItem(WHO, JSON.stringify(it));
      const was = old.elsewhere();
      found.push(was);
      if (was) expect(old.family.family().now).not.toBe(old.who);
      await open();                                       // (the first page to load it may have put it right, and makes way: follow.ts)
      expect((await open()).elsewhere(), JSON.stringify(it)).toBe(false);
    }
    expect(found).toEqual([true, true, ...Array(9).fill(false)]);
  });

  it('two tabs: what is answered or played in one counts in the other', async () => {
    const { p: a, id } = await two();
    const b = await open();
    later(20 * HOUR);
    expect([a.asks(), b.asks()]).toEqual([true, true]);
    expect(await b.family.play('')).toBe('here');
    tell(WHO); toFront();
    expect([a.asked, a.asks(), a.loads]).toEqual([0, false, []]);
    // long in one, then back to the other
    for (let i = 0; i < 5; i++) { later(12 * MIN); await b.family.play(''); }
    toFront();
    expect([a.asked, a.asks()]).toEqual([0, false]);
    // the other child, chosen in one: the other tab makes way for them, and nobody is asked again
    later(20 * HOUR);
    await b.family.play(id);
    toFront(); await vi.waitFor(() => expect(a.loads).toEqual(['again']));
    expect(a.asked).toBe(0);
  });

  it('a device with no room left: the child who is marked goes in, and is not asked again on that page', async () => {
    await two();
    later(20 * HOUR);
    const p = await open();
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === WHO) throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); });
    expect([await p.family.play(''), p.asks()]).toEqual(['here', false]);
    // and whoever goes on playing is not asked every half an hour
    for (let m = 0; m < 45; m += 3) { later(3 * MIN); press(); }
    expect(p.asks()).toBe(false);
    later(31 * MIN);
    expect(p.asks()).toBe(true);
  });

  it('a list of a newer version keeps all it has beside the turn and the time', async () => {
    const newer = { v: 2, now: '', kids: [{ id: '', face: 'tup', age: 1 }, { id: 'abc234', face: 'oac' }], more: { a: 1 } };
    localStorage.setItem(WHO, JSON.stringify(newer));
    const p = await open();
    await p.family.play('');
    expect(list()).toEqual({ ...newer, at: START });
  });

  it('the page to go on to is one of the games, and nothing else', async () => {
    const { wanted } = await open();
    const to = (spre: string) => wanted(new URLSearchParams({ spre }).toString());
    expect(['/jocuri', '/jocuri/', '/jocuri/clasament/?a=1', '/joaca/sarpele/nivel/u1-1'].map(to)).toEqual(['/jocuri', '/jocuri/', '/jocuri/clasament/?a=1', '/joaca/sarpele/nivel/u1-1']);
    expect(['', '/', '/cont', '//rau.test', 'https://rau.test/jocuri/', 'javascript:0', '/jocurile', '/jocuri/../cont', '/jocuri/..//rau.test', '/jocuri/%2e%2e/cont', '/\\rau.test/jocuri', 'http://'].map(to)).toEqual(Array(12).fill(null));
    expect(['/jocuri?a=1', '/jocuri/clasament/../misiuni/', 'jocuri/'].map(to)).toEqual(['/jocuri?a=1', '/jocuri/misiuni/', '/jocuri/']);
  });
});
