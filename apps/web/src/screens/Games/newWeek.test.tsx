import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyData, useGamificationStore, type GamificationData } from '@/platform/gamification';
import { defaultHubMemory, useHub } from '@/platform/hub/hubStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { DayMeadow } from './DayMeadow';
import { Games } from './Games';
import { MyMeadow } from './MyMeadow';

// (parts loaded on their own, here before the page asks for them)
const parts = () => Promise.all([import('./Meadow'), import('./WeekCard'), import('./TodayThree')]);
await parts();
/**
 * The parts come onto the page. React keeps what follows a placeholder back for 300 ms, and the week's card has a second one
 * in it (the meadow): with every file long here, most of a `waitFor`'s second went by on that, and a busy machine took the
 * rest. Inside `act` nothing is kept back.
 */
const come = () => act(async () => { await parts(); });

// the first day of a new week; the one before began on 28 December
const MON = new Date(2027, 0, 4, 17).getTime();
const won = (n: number, stars: 1 | 2 | 3 = 3) => ({ levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, { stars, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} });
const child = (): GamificationData => {
  const d = emptyData();
  d.games = { sarpele: won(4), livada: won(3) };
  d.stats = { ...d.stats, runs: 7, wins: 7 };
  d.xp = { total: 180, byDay: { '2026-12-28': 40, '2026-12-30': 90, '2027-01-02': 50 } };
  d.league = { weekStart: '2027-01-04', tier: 1, pending: { weekStart: '2026-12-28', rank: 2, xp: 180, fromTier: 0, toTier: 1, outcome: 'promoted', gems: 50 } };
  return d;
};
// (with only the favourites shown, of which there are none: the list of all the games is not what is looked at here)
const page = () => render(<MemoryRouter initialEntries={['/jocuri/?favorite=1']}><Games /></MemoryRouter>);
const card = () => document.querySelector('[data-week]');

describe('the first look of a new week', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: MON, toFake: ['Date'] });
    useSettings.setState({ reducedMotion: 'on' });
    act(() => {
      useGamificationStore.setState({ data: child() });
      useHub.setState({ ...defaultHubMemory, grown: 5, week: { start: '2026-12-28', stars: 6, levels: 2, seen: { sarpele: 2 } } });
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useSettings.setState({ reducedMotion: 'system' });
    act(() => { useGamificationStore.getState().reset(); useHub.setState({ ...defaultHubMemory }); });
  });

  it('is the picture of the week before, with the step up in it and one key; then the day begins as ever', async () => {
    page();
    await come();
    await waitFor(() => expect(card()).not.toBeNull());
    expect(card()).toHaveAccessibleName('Ce săptămână frumoasă!');
    expect(screen.getByRole('img', { name: 'Ai jucat 3 zile' }).querySelectorAll('[data-character=sori]')).toHaveLength(3);
    for (const fact of ['+15', '+5', '180', 'Șarpele', 'Livada', 'Bravo! Ai urcat în Liga de Argint!']) expect(card()).toHaveTextContent(fact);
    // one good thing at a time: the day's card waits behind it, and the league's news are not told twice
    expect(document.querySelector('[data-today]')).toBeNull();
    expect(document.querySelectorAll('[data-league-news]')).toHaveLength(1);
    expect(card()!.querySelectorAll('button, a')).toHaveLength(1);
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Super!' })); });
    expect(card()).toBeNull();
    expect(document.querySelector('[data-today] [data-pad-start]')).not.toBeNull();
    expect(document.querySelector('[data-league-news]')).toBeNull();
    expect(useGamificationStore.getState().data.league.pending).toBeNull();
    expect(document.activeElement).toHaveAttribute('id', 'games-title');
    expect(useHub.getState()).toMatchObject({ news: null, week: { start: '2027-01-04', stars: 21, levels: 7 } });
  });

  it('waits for the next visit when the child has just said „Gata pe azi”: a goodbye, and no key to play', async () => {
    const after = (bye: string) => render(<MemoryRouter initialEntries={[{ pathname: '/jocuri/', search: '?favorite=1', state: { bye } }]}><Games /></MemoryRouter>);
    after('2027-01-04');
    expect(screen.getByRole('region', { name: 'Pe curând!' }).querySelectorAll('button, a')).toHaveLength(0);
    expect(card()).toBeNull();
    expect(document.querySelector('[data-pad-start], [data-today]')).toBeNull();
    expect(useHub.getState().news).not.toBeNull();
    cleanup();
    // the same entry of the history, opened the day after
    vi.setSystemTime(MON + 86_400_000);
    after('2027-01-04');
    await come();
    await waitFor(() => expect(card()).not.toBeNull());
    expect(document.querySelector('[data-bye]')).toBeNull();
  });

  it('the goodbye is said once: not after a reload, not after „Jocuri” is pressed, not on a tablet that slept on it', async () => {
    vi.useFakeTimers({ now: MON, toFake: ['Date', 'setInterval', 'clearInterval'] });
    const bye = () => document.querySelector('[data-bye]');
    let state: unknown;
    const Kept = () => { state = useLocation().state as unknown; return <Link to="/jocuri/?favorite=1">iar</Link>; };
    const open = (mark: unknown) => render(<MemoryRouter initialEntries={[{ pathname: '/jocuri/', search: '?favorite=1', state: mark }]}><Kept /><Games /></MemoryRouter>);
    open({ bye: '2027-01-04' });
    expect(bye()).not.toBeNull();
    // what a reload, the way back or the next child's page finds in the history
    await waitFor(() => expect(state).toBeNull());
    expect(bye()).not.toBeNull();
    act(() => { fireEvent.click(screen.getByRole('link', { name: 'iar' })); });
    await waitFor(() => expect(bye()).toBeNull());
    cleanup();
    open(state);
    expect(bye()).toBeNull();
    cleanup();
    open({ bye: '2027-01-04' });
    act(() => { vi.advanceTimersByTime(20 * 60_000); });
    expect(bye()).not.toBeNull();
    act(() => { vi.setSystemTime(MON + 15 * 3_600_000); vi.advanceTimersByTime(30_000); });
    expect(bye()).toBeNull();
    await come();
    await waitFor(() => expect(card()).not.toBeNull());
  });

  it('a child back after three weeks is welcomed, sees the days they last played, and not a word of the others', async () => {
    vi.setSystemTime(MON + 21 * 86_400_000);
    page();
    await come();
    await waitFor(() => expect(card()).not.toBeNull());
    expect(card()).toHaveAccessibleName('Bine ai revenit! Uite ce frumos ai jucat!');
    expect(card()!.querySelectorAll('[data-character=sori]')).toHaveLength(3);
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Super!' })); });
    expect(document.querySelector('[data-today]')).toHaveAttribute('data-today', 'back');
  });

  it('what came to the meadow in the week before is still told once its picture is closed, all of it by name', async () => {
    act(() => useHub.setState({ grown: 2 }));
    page();
    await come();
    await waitFor(() => expect(card()).not.toBeNull());
    expect(useHub.getState().grown).toBe(2);
    act(() => { fireEvent.click(screen.getByRole('button', { name: 'Super!' })); });
    expect(document.querySelector('[data-grew]')).toHaveTextContent('Uite ce e nou în poiana ta: o căsuță de păsări și un iaz cu o rățușcă!');
  });

  it('stays until it is seen, and a wiped progress takes it away', async () => {
    page().unmount();
    expect(useHub.getState().news).toMatchObject({ days: 3, stars: 15 });
    page();
    await come();
    await waitFor(() => expect(card()).not.toBeNull());
    act(() => { useGamificationStore.setState({ data: emptyData() }); });
    await waitFor(() => expect(useHub.getState().news).toBeNull());
    expect(card()).toBeNull();
  });

  it('three games for today stand under it from the first run on, as pictures', async () => {
    const first = page();
    await come();
    await waitFor(() => expect(document.querySelectorAll('[data-three-game]')).toHaveLength(3));
    expect([...document.querySelectorAll('[data-three] li')].map((li) => li.textContent?.match(/Nou|Îl știi/)?.[0])).toContain('Nou');
    first.unmount();
    act(() => { useGamificationStore.setState({ data: emptyData() }); });
    page();
    expect(document.querySelector('[data-three]')).toBeNull();
  });
});

describe('the end of the day', () => {
  afterEach(() => act(() => { useGamificationStore.getState().reset(); useHub.setState({ ...defaultHubMemory }); }));

  it('is in the child’s own meadow: what came today is named and springs up, and is not news again on the hub', async () => {
    act(() => { useGamificationStore.setState({ data: child() }); useHub.setState({ grown: 2, played: { livada: 9 } }); });
    const end = render(<DayMeadow locale="ro" still />);
    expect(document.querySelector('[data-grew]')).toHaveTextContent('Uite ce e nou în poiana ta: o căsuță de păsări și un iaz cu o rățușcă!');
    await come();
    await waitFor(() => expect(document.querySelector('[data-things="4"]')).not.toBeNull());
    expect(document.querySelector('[data-buddy]')).toHaveAttribute('data-buddy', 'mimi');
    expect(useHub.getState().grown).toBe(4);
    end.unmount();
    render(<DayMeadow locale="ro" still />);
    expect(document.querySelector('[data-grew]')).toBeNull();
  });
});

describe('the meadow on the quests’ page', () => {
  afterEach(() => act(() => useHub.setState({ ...defaultHubMemory })));

  it('shows by name all that has come, how near the next is, and the friends of the games played last', async () => {
    act(() => useHub.setState({ played: { livada: 5, sarpele: 9, culesul: 2, perechile: 1 } }));
    render(<MyMeadow data={child()} now={MON} locale="ro" still />);
    expect([...document.querySelectorAll('[data-came]')].map((e) => e.getAttribute('data-came'))).toEqual(['flowers', 'mushroom', 'birdhouse', 'pond']);
    expect(screen.getByRole('list', { name: 'Au venit în poiană' })).toHaveTextContent('o căsuță de păsări');
    expect(screen.getByText('Încă 9 stele și poiana ta primește un zmeu!')).toBeInTheDocument();
    expect([...document.querySelectorAll('#poiana [data-buddy]')].map((e) => e.getAttribute('data-buddy'))).toEqual(['tup', 'mimi', 'martinel']);
    await come();
    await waitFor(() => expect(document.querySelector('#poiana [data-things="4"]')).not.toBeNull());
  });
});
