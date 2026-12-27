import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { appSound } from '@/platform/audio/appSound';
import { emptyData, type GamificationData } from '@/platform/gamification';
import { MedalKey } from './MedalKey';
import { DayMedals, MedalNews, MedalsBefore } from './News';
import { Shelf } from './Shelf';
import { afterLoss, cleanMedals, meetMedals, noMedals, noteWon, useMedalStore } from './store';
import { GAMES } from '@/games/registry';

const levels = (n: number, stars: 1 | 3 = 1) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, { stars, bestScore: 1, completed: true, plays: 1 }]));
const at = (n: number, stars: 1 | 3 = 1, more: Partial<GamificationData> = {}): GamificationData => ({ ...emptyData(), games: { sarpele: { levels: levels(n, stars), endlessBest: {} } }, ...more });
const put = (state: Partial<ReturnType<typeof noMedals>>) => act(() => useMedalStore.setState({ ...noMedals(), ...state }));
const page = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
const place = (id: string) => document.querySelector<HTMLElement>(`[data-medal-place="${id}"]`)!;
/** The drawings and the big view are files of their own. */
const loaded = async () => { await act(async () => { await Promise.all([import('./art'), import('./Big'), import('./Moment')]); }); };
beforeEach(() => put({}));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); act(() => useMedalStore.setState(cleanMedals(null))); });

describe('the shelf', () => {
  it('has a place for every game, in the games’ order, and one for each feat; a place says what it asks', async () => {
    page(<Shelf data={at(8)} locale="ro" still />);
    await loaded();
    const games = within(screen.getByRole('list', { name: 'Medaliile jocurilor' })).getAllByRole('button');
    expect(games.map((b) => b.dataset.medalPlace)).toEqual(GAMES.map((g) => g.id));
    expect(within(screen.getByRole('list', { name: 'Medaliile poienii' })).getAllByRole('button')).toHaveLength(9);
    expect(place('sarpele')).toHaveAccessibleName('Șarpele, medalie din lemn');
    expect(place('racheta')).toHaveAccessibleName('Racheta, loc gol. Câștigă primul nivel');
  });

  it('shows the medal nearest to its next step, with one key to the run that brings it', () => {
    page(<Shelf data={at(15)} locale="ro" still />);
    const next = document.querySelector<HTMLElement>('[data-next-medal]')!;
    expect(next.dataset.nextMedal).toBe('sarpele');
    expect(next).toHaveTextContent('Termină 16 niveluri');
    expect(within(next).getByRole('link', { name: 'Joacă Șarpele' })).toHaveAttribute('href', '/joaca/sarpele/nivel/urmatorul');
  });

  it('opens a medal large: what for, since when, how it grows, the way on, and the key that wears it', async () => {
    put({ days: { sarpele: ['', '2027-01-12'] } });
    vi.useFakeTimers({ now: new Date(2027, 1, 1), toFake: ['Date'] });
    page(<Shelf data={at(9)} locale="ro" still />);
    await loaded();
    // (its part is loaded: the press and all that comes of it are done here, with no clock to wait by)
    await act(async () => { fireEvent.click(place('sarpele')); });
    const big = screen.getByRole('dialog');
    expect(big).toHaveAccessibleName('Șarpele');
    expect(big).toHaveAccessibleDescription('din lemn · Ai terminat 8 niveluri · 12 ianuarie');
    expect(within(big).getAllByRole('listitem').map((li) => [li.dataset.step, li.dataset.won])).toEqual([['leaf', 'true'], ['wood', 'true'], ['silver', undefined], ['gold', undefined], ['crystal', undefined]]);
    expect(within(big).getByRole('progressbar', { name: 'Termină 16 niveluri' })).toHaveAttribute('aria-valuenow', '9');
    expect(within(big).getByRole('link', { name: 'Joacă Șarpele' })).toBeInTheDocument();
    fireEvent.click(within(big).getByRole('button', { name: 'Poartă medalia' }));
    expect(useMedalStore.getState().worn).toEqual(['sarpele']);
    fireEvent.click(within(big).getByRole('button', { name: 'Dă jos medalia' }));
    expect(useMedalStore.getState().worn).toEqual([]);
  });

  it('a gold medal’s key goes to a level that still has a star to give', async () => {
    const d = at(24, 3);
    d.games.sarpele!.levels['u2-3']!.stars = 1;
    page(<Shelf data={d} locale="en" still />);
    await loaded();
    fireEvent.click(place('sarpele'));
    expect(within(await screen.findByRole('dialog')).getByRole('link', { name: /^Play/ })).toHaveAttribute('href', '/joaca/sarpele/nivel/u2-3');
  });

  it('days in a row are never asked for: no key, and a whole medal has none either', async () => {
    page(<Shelf data={at(24, 3)} locale="ro" still />);
    await loaded();
    for (const id of ['streak', 'sarpele']) {
      fireEvent.click(place(id));
      const big = await screen.findByRole('dialog');
      expect(within(big).queryByRole('link')).toBeNull();
      fireEvent.keyDown(big, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    }
  });
});

describe('a game’s own page', () => {
  it('has its medal beside the name, which opens large', async () => {
    page(<MedalKey game={GAMES[0]!} data={at(3)} locale="ro" still />);
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'Șarpele, medalie din frunze' }));
    expect(await screen.findByRole('dialog')).toHaveAccessibleName('Șarpele');
  });
});

describe('the moment of winning', () => {
  afterEach(() => { afterLoss.on = false; });
  const play = (from: number, to: number) => { act(() => { meetMedals(at(from)); noteWon(at(from), at(to), '2027-01-12'); }); return at(to); };
  const moment = () => document.querySelector<HTMLElement>('[data-moment]');

  it('waits where the child arrives from a loss, and is told whole at the next arrival, a new visit too', async () => {
    put({ met: false });
    const d = play(0, 1);
    afterLoss.on = true;
    const sad = page(<MedalNews data={d} locale="ro" still />);
    await loaded();
    await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
    expect(moment()).toBeNull();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    sad.unmount();
    // (a tab closed meanwhile begins with no loss behind it; what was not told is in the record)
    expect(cleanMedals(JSON.parse(localStorage.getItem('poiana.medals.v1')!).state).told).toEqual({});
    afterLoss.on = false;
    page(<MedalNews data={d} locale="ro" still />);
    await waitFor(() => expect(moment()).not.toBeNull());
  });

  it('tells once, all together, the most precious first; a press ends it', async () => {
    put({ met: false });
    const d = play(15, 16);
    d.stats.foodTotal = 100;
    const first = page(<MedalNews data={d} locale="ro" still />);
    await loaded();
    await waitFor(() => expect(moment()).not.toBeNull());
    expect(moment()).toHaveTextContent('Medalii noi!Șarpele, de argint');
    expect([...document.querySelectorAll<HTMLElement>('[data-with]')].map((e) => e.dataset.with)).toEqual(['food']);
    expect(screen.getByRole('status')).toHaveTextContent('Medalii noi: Șarpele, de argint, și încă una');
    fireEvent.click(moment()!);
    expect(moment()).toBeNull();
    first.unmount();
    page(<MedalNews data={d} locale="ro" still />);
    await loaded();
    expect(moment()).toBeNull();
  });

  it('with motion on a press lets the page through at once, while what is drawn over it lifts', async () => {
    put({ met: false });
    page(<MedalNews data={play(0, 1)} locale="ro" still={false} />);
    await loaded();
    await waitFor(() => expect(moment()).not.toBeNull());
    fireEvent.click(moment()!);
    expect(moment()!.style.pointerEvents).toBe('none');
    await waitFor(() => expect(moment()).toBeNull());
  });

  it('any key ends it, and that key does nothing else', async () => {
    put({ met: false });
    page(<MedalNews data={play(0, 1)} locale="ro" still />);
    await loaded();
    await waitFor(() => expect(moment()).not.toBeNull());
    const key = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    act(() => { window.dispatchEvent(key); });
    expect(key.defaultPrevented).toBe(true);
    expect(moment()).toBeNull();
  });

  it('comes after the page’s own joys: a chest and its gems, and what came to the meadow', async () => {
    put({ met: false });
    const d = play(0, 1);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const chest = document.body.appendChild(document.createElement('div'));
    chest.setAttribute('role', 'dialog');
    page(<><p data-grew="duck" /><MedalNews data={d} locale="ro" still /></>);
    const wait = async (ms: number) => { await act(async () => { vi.advanceTimersByTime(ms); await Promise.all([import('./art'), import('./Moment')]); }); };
    await wait(3000);
    expect(moment()).toBeNull();
    // its gems on their way
    chest.removeAttribute('role');
    chest.style.cssText = '--sticker-border:4.2';
    await wait(1000);
    expect(moment()).toBeNull();
    chest.remove();
    await wait(1000);
    vi.useRealTimers();
    await waitFor(() => expect(moment()).not.toBeNull());
  });

  it('waits where the page tells it in its own way: the goodbye card, after which nothing is left to tell', async () => {
    put({ met: false });
    const d = play(7, 8);
    page(<><MedalNews data={d} locale="ro" still quiet /><DayMedals data={d} locale="ro" /></>);
    await loaded();
    expect(moment()).toBeNull();
    expect(document.querySelector('[data-day-medals]')).toHaveTextContent('Medaliile de azi: Șarpele, din lemn');
    expect(useMedalStore.getState().told.sarpele).toBe(2);
  });
});

describe('who played before there were medals', () => {
  it('finds one card, once, and no moment for each', async () => {
    put({ met: false });
    const d = at(16, 3, { achievements: { food: 2 } });
    page(<><MedalNews data={d} locale="ro" still /><MedalsBefore data={d} locale="ro" /></>);
    await loaded();
    expect(document.querySelector('[data-moment]')).toBeNull();
    // (the snake’s, the levels’, the three stars’ and the snacks’)
    expect(screen.getByRole('heading', { name: 'Ai deja 4 medalii!' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Vezi medaliile' })).toHaveAttribute('href', '/jocuri/profil/#medalii');
    fireEvent.click(screen.getByRole('button', { name: 'Bine!' }));
    expect(screen.queryByRole('heading')).toBeNull();
    expect(useMedalStore.getState().before).toBe(false);
  });
});

describe('what is heard (D-259)', () => {
  const ears = () => { const a = appSound(); return { medal: vi.spyOn(a, 'medal'), land: vi.spyOn(a, 'land'), spin: vi.spyOn(a, 'spin'), wear: vi.spyOn(a, 'wear') }; };

  it('the turn into the new material, once, with those won with it; with motion off as it appears, and no landing', async () => {
    const heard = ears();
    put({ met: false });
    act(() => { meetMedals(at(15)); noteWon(at(15), at(16), '2027-01-12'); });
    const d = at(16);
    d.stats.foodTotal = 100;
    page(<MedalNews data={d} locale="ro" still />);
    await loaded();
    await waitFor(() => expect(heard.medal).toHaveBeenCalled());
    expect(heard.medal.mock.calls).toEqual([['silver', 1]]);
    expect(heard.land).not.toHaveBeenCalled();
  });

  it('a medal turned by a press and put on; not as it opens, nor taken off', async () => {
    const heard = ears();
    page(<Shelf data={at(9)} locale="ro" still={false} />);
    await loaded();
    fireEvent.click(place('sarpele'));
    const big = await screen.findByRole('dialog');
    expect(heard.spin).not.toHaveBeenCalled();
    fireEvent.click(within(big).getByRole('button', { name: 'Învârte medalia' }));
    expect(heard.spin).toHaveBeenCalledTimes(1);
    fireEvent.click(within(big).getByRole('button', { name: 'Poartă medalia' }));
    fireEvent.click(within(big).getByRole('button', { name: 'Dă jos medalia' }));
    expect(heard.wear).toHaveBeenCalledTimes(1);
  });
});
