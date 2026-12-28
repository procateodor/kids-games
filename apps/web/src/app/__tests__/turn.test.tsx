import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { RouterProvider, createBrowserRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import * as family from '@/platform/storage/family';
import { unsaved } from '@/platform/storage/safeStorage';
import { WHO_KEY } from '@/platform/storage/who';
import { faces } from '@/screens/Family/route';
import { renderWithI18n } from '@/test/i18n';
import { turn } from '../router';

/** The question before the games, through the router as the app has it: which pages wait for it, and where they go on. */
const HOUR = 3_600_000;
const loads: string[] = [];
const drawn: string[] = [];
const Page = ({ name }: { name: string }) => { drawn.push(name); return <h1>{name}</h1>; };
let day = 0;
beforeEach(() => {
  loads.length = 0; drawn.length = 0;
  Object.assign(family.page, { load: (p: string) => { loads.push(p); }, can: async () => true });
  // (every test is on a day of its own: what a page knows by itself lasts as long as the page)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 1, ++day, 8).getTime() });
  family.addKid('oac');
  vi.setSystemTime(Date.now() + 10 * HOUR);
});
afterEach(() => { vi.restoreAllMocks(); unsaved.clear(); vi.useRealTimers(); window.history.replaceState(null, '', '/'); });

async function start(path: string) {
  window.history.replaceState(null, '', path);
  const router = createBrowserRouter([
    { path: '/', element: <Page name="prima" /> },
    { ...turn, children: ['/jocuri', '/jocuri/clasament', '/jocuri/profil', '/joaca/sarpele/nivel/:levelId'].map((p) => ({ path: p, element: <Page name={p} /> })) },
    { path: '/cine', ...faces }, { path: '/cine/nou', ...faces }, { path: '/cont/*', element: <Page name="cont" /> },
  ]);
  await renderWithI18n(<RouterProvider router={router} />);
  await waitFor(() => expect(router.state.navigation.state).toBe('idle'));
  return router;
}
const here = () => window.location.pathname + window.location.search;
const face = (name: string | RegExp) => screen.findByRole('button', { name });

describe('the games open with „Cine se joacă?” after a while away', () => {
  it.each(['/jocuri/', '/jocuri/clasament/', '/jocuri/profil/?a=1', '/joaca/sarpele/nivel/u1-1'])('%s: the question first, nothing of the page before it, then on to it with one press', async (path) => {
    await start(path);
    const title = await screen.findByRole('heading', { name: 'Cine se joacă?' });
    await waitFor(() => expect(title).toHaveFocus());     // (it takes the focus a moment after it is there)
    expect(drawn).toEqual([]);
    // the one who played last is marked, in the picture and in words; there is no way round the faces to the games
    const last = await face('Țup, a jucat ultima dată');
    expect([last.getAttribute('aria-current'), last.hasAttribute('data-pad-start')]).toEqual(['true', true]);
    expect(screen.queryByRole('link', { name: 'Înapoi la jocuri' })).toBeNull();
    fireEvent.click(last);
    await waitFor(() => expect(here()).toBe(path));
    // (the address changes a moment before the page is drawn: on a busy machine the look fell between the two)
    await waitFor(() => expect(drawn).not.toEqual([]));
    expect(loads).toEqual([]);
  });

  it('another child goes on to the same page, as a page of their own', async () => {
    await start('/jocuri/clasament/');
    fireEvent.click(await face('Oac'));
    await waitFor(() => expect(loads).toEqual(['jocuri/clasament/']));
    expect(drawn).toEqual([]);
  });

  it('a child has just been added: it is asked at the very next step into the games, once', async () => {
    const router = await start('/jocuri/');
    fireEvent.click(await face(/^Țup/));
    await screen.findByRole('heading', { name: '/jocuri' });
    await act(() => router.navigate('/cont'));
    family.addKid('mimi');
    await act(() => router.navigate('/jocuri'));
    await screen.findByRole('heading', { name: 'Cine se joacă?' });
    expect(await face('Mimi')).toBeTruthy();
    fireEvent.click(await face(/^Țup/));
    await screen.findByRole('heading', { name: '/jocuri' });
    await act(() => router.navigate('/jocuri/clasament'));
    await screen.findByRole('heading', { name: '/jocuri/clasament' });
  });

  it('the question has a place for a new child too: they begin on the hub, and leaving the step leaves the question as it was', async () => {
    const list = localStorage.getItem(WHO_KEY);
    const router = await start('/jocuri/clasament');
    fireEvent.click(await screen.findByRole('link', { name: 'Copil nou' }));
    await screen.findByRole('heading', { name: 'Copil nou' });
    fireEvent.click(screen.getByRole('button', { name: 'Înapoi' }));
    await screen.findByRole('heading', { name: 'Cine se joacă?' });
    expect([here(), localStorage.getItem(WHO_KEY)]).toEqual(['/cine/?spre=%2Fjocuri%2Fclasament', list]);
    fireEvent.click(screen.getByRole('link', { name: 'Copil nou' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Alt copil nou' }));
    fireEvent.click(await face('Nori'));
    fireEvent.click(await face('Hai la joacă!'));
    await waitFor(() => expect(loads).toEqual(['jocuri/']));
    expect([family.family().kids.length, router.state.location.pathname]).toEqual([3, '/cine/nou/']);
  });

  it('from the first page: back leads there again, not to the question', async () => {
    const router = await start('/');
    await act(() => router.navigate('/jocuri/'));
    fireEvent.click(await face(/^Țup/));
    await screen.findByRole('heading', { name: '/jocuri' });
    await act(async () => { window.history.back(); await new Promise((r) => setTimeout(r, 30)); });
    await screen.findByRole('heading', { name: 'prima' });
  });

  it('the first page and the adults’ pages do not ask; whoever leaves the question unanswered meets it again', async () => {
    const router = await start('/jocuri/');
    await face(/^Țup/);
    await act(() => router.navigate('/cont'));
    expect(screen.getByRole('heading', { name: 'cont' })).toBeTruthy();
    await act(() => router.navigate('/jocuri'));
    await screen.findByRole('heading', { name: 'Cine se joacă?' });
  });

  it('answered: no page after it asks; a while later the next one does, but a level that is open stays', async () => {
    const router = await start('/jocuri/');
    fireEvent.click(await face(/^Țup/));
    await screen.findByRole('heading', { name: '/jocuri' });
    await act(() => router.navigate('/joaca/sarpele/nivel/u1-1'));
    expect(here()).toBe('/joaca/sarpele/nivel/u1-1');
    vi.setSystemTime(Date.now() + HOUR);
    await act(() => router.revalidate());
    expect(here()).toBe('/joaca/sarpele/nivel/u1-1');
    await act(() => router.navigate('/jocuri/clasament'));
    await screen.findByRole('heading', { name: 'Cine se joacă?' });
    expect(here()).toBe('/cine/?spre=%2Fjocuri%2Fclasament');
  });

  it('a page that is open asks when it is told to (it came back to the front), in its own place in the history', async () => {
    const router = await start('/jocuri/');
    fireEvent.click(await face(/^Țup/));
    await screen.findByRole('heading', { name: '/jocuri' });
    vi.setSystemTime(Date.now() + HOUR);
    const n = window.history.length;
    await act(() => router.revalidate());
    await screen.findByRole('heading', { name: 'Cine se joacă?' });
    expect(window.history.length).toBe(n);
  });

  it('answered in another tab: this one goes on by itself, or loads the page of the child who was chosen', async () => {
    await start('/jocuri/clasament/');
    await face(/^Țup/);
    const s = JSON.parse(localStorage.getItem(WHO_KEY)!) as { now: string; kids: { id: string }[] };
    localStorage.setItem(WHO_KEY, JSON.stringify({ ...s, now: s.kids[1]!.id, at: Date.now() }));
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: WHO_KEY })); });
    await waitFor(() => expect(loads).toEqual(['jocuri/clasament/']));
    localStorage.setItem(WHO_KEY, JSON.stringify({ ...s, at: Date.now() }));
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: WHO_KEY })); });
    await screen.findByRole('heading', { name: '/jocuri/clasament' });
  });

  it('from „Cine se joacă?” itself, on the way back to the games: the faces stay, and a press goes on', async () => {
    await start('/cine/');
    await face(/^Țup/);
    fireEvent.click(screen.getByRole('link', { name: 'Înapoi la jocuri' }));
    await waitFor(() => expect(here()).toContain('spre='));
    expect(screen.getByRole('heading', { name: 'Cine se joacă?' })).toBeVisible();
    fireEvent.click(await face('Țup, a jucat ultima dată'));
    await screen.findByRole('heading', { name: '/jocuri' });
  });

  /** In another tab the other child is chosen, a moment ago. */
  const inAnotherTab = () => { const s = JSON.parse(localStorage.getItem(WHO_KEY)!) as { kids: { id: string }[] }; localStorage.setItem(WHO_KEY, JSON.stringify({ ...s, now: s.kids[1]!.id, at: Date.now() })); };

  it('another tab has chosen another child: the next page comes as theirs, and nobody is asked again', async () => {
    const router = await start('/joaca/sarpele/nivel/u1-1');
    fireEvent.click(await face(/^Țup/));
    await screen.findByRole('heading', { name: '/joaca/sarpele/nivel/:levelId' });
    inAnotherTab();
    await act(() => router.revalidate());
    expect([here(), loads]).toEqual(['/joaca/sarpele/nivel/u1-1', []]);      // (the level that is open stays)
    drawn.length = 0;
    await act(() => router.navigate('/jocuri/clasament/'));
    await waitFor(() => expect(loads).toEqual(['jocuri/clasament/']));
    expect([drawn, screen.queryByRole('button', { name: /Țup/ })]).toEqual([[], null]);
  });

  it.each([['offline', async () => { Object.assign(family.page, { can: async () => false }); }, /internet/], ['a win that is only in memory', async () => {
    const real = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === 'poiana.won') throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); });
    unsaved.set('poiana.won', '1');
  }, /nu mai are loc/]] as const)(
    'their page cannot come (%s): the faces do, with the reason, and the one who is here can go on', async (_, spoil, why) => {
      const router = await start('/jocuri/');
      fireEvent.click(await face(/^Țup/));
      await screen.findByRole('heading', { name: '/jocuri' });
      inAnotherTab();
      await spoil();
      await act(() => router.navigate('/jocuri/clasament/'));
      expect(await screen.findByText(why)).toBeTruthy();
      expect(loads).toEqual([]);
      fireEvent.click(await face('Țup, se joacă acum'));
      await screen.findByRole('heading', { name: '/jocuri/clasament' });
    });

  it('the tapping that brought the question chooses nobody', async () => {
    let now = 1_000_000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    fireEvent.pointerDown(document.body);
    now += 200;
    await start('/jocuri/');
    const oac = await face('Oac');
    const tap = () => { fireEvent.pointerDown(oac); fireEvent.click(oac); };
    now += 100; tap();
    await new Promise((r) => setTimeout(r, 450));
    expect(loads).toEqual([]);
    now += 700; tap();
    await waitFor(() => expect(loads).toEqual(['jocuri/']));
  });

  it('one child, or class mode: straight to the page', async () => {
    act(() => useSettings.getState().set('classroomMode', true));
    await start('/jocuri/');
    expect(here()).toBe('/jocuri/');
    act(() => useSettings.getState().set('classroomMode', false));
    document.body.innerHTML = '';
    family.removeKid(family.family().kids[1]!.id);
    await start('/jocuri/');
    expect(here()).toBe('/jocuri/');
  });
});
