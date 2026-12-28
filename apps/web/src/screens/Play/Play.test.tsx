import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, RouterProvider, Routes, createMemoryRouter, useLocation } from 'react-router';
import { use, useEffect, useLayoutEffect, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoalSoFar, HeartHint, LastHeart, LostAid, RivalPassed, endlessRun } from '@/games/kit/help';
import { HudRewards } from '@/games/kit/Hud';
import { PauseMenu } from '@/games/kit/Overlays';
import { StandardIntro } from '@/games/kit/panels';
import { SHELL_STRINGS } from '@/games/kit/strings';
import { useSettings } from '@/platform/settings/settingsStore';
import type { GameProps } from '@/games/kit/types';
import { GAMES, type GameModule } from '@/games/registry';
import { ACHIEVEMENTS, dailyQuests, dayKey, emptyData, parseData, useGamificationStore } from '@/platform/gamification';
import { noMedals, useMedalStore } from '@/medals/store';
import { FROM_PAGE, leftFor } from './left';
import { Play } from './Play';

const game = GAMES[0]!;
const levels = [1, 2, 3].map((n) => ({ id: `u1-${n}`, unit: 1, index: n, boss: false, title: { ro: `N${n}`, en: `N${n}` }, goal: { ro: '', en: '' } }));

/** A game that ends at a press. */
function Stub({ levelId, help, onFinish, onNext, onExit, onOutOfHearts }: GameProps) {
  const over = (won: boolean) => () => onFinish({ mode: levelId ? 'adventure' : 'endless', levelId: levelId ?? '', won, stars: won ? 3 : 0, score: won ? 60 : 0, durationMs: 1000, xp: won ? 25 : 0 });
  return <><p>level {levelId}</p><p data-help="">{help}</p><p data-hint="">{use(HeartHint)}</p><p data-rival="">{use(RivalPassed)}</p><div data-band="">{use(HudRewards)}</div><p>{use(LastHeart) ? 'last heart' : ''}</p><button onClick={over(true)}>win</button><button onClick={over(false)}>lose</button><button onClick={onNext}>next</button><button onClick={onExit}>exit</button><button onClick={onOutOfHearts}>again</button></>;
}
const module = (endless = true): GameModule => ({
  Game: Stub, levels, units: [], layout: [{ id: 'unit-1', levels: levels.map((l) => l.id) }],
  ...(endless ? { endless: { about: { ro: '', en: '' }, difficulties: [{ id: 'calm', name: { ro: 'Liniștit', en: 'Calm' }, about: { ro: '', en: '' } }, { id: 'classic', name: { ro: 'Clasic', en: 'Classic' }, about: { ro: '', en: '' } }] } } : {}),
});
function Where() { const l = useLocation(); return <output data-state={JSON.stringify(l.state)}>{l.pathname}</output>; }
const at = () => document.querySelector('output')!.textContent;
const open = (path: string, m = module()) => render(
  <MemoryRouter initialEntries={[path]}>
    <Where />
    <Routes>
      <Route path="/joaca/sarpele/nivel/:levelId" element={<Play game={game} module={m} />} />
      <Route path="/joaca/sarpele/fara-sfarsit/:difficulty" element={<Play game={game} module={m} />} />
      <Route path="*" element={null} />
    </Routes>
  </MemoryRouter>,
);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => act(() => useGamificationStore.setState({ data: emptyData() })));
afterEach(() => act(() => useGamificationStore.getState().reset()));

describe('a sticker won', () => {
  it('is told on the run’s card, drawn, and not again by the run after', async () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { sarpele: { levels: {}, endlessBest: { calm: 5, turbo: 5 } } } } }));
    const Runs = (p: GameProps) => <Stub {...p} onFinish={(o) => p.onFinish({ ...o, difficulty: 'classic' })} />;
    open('/joaca/sarpele/fara-sfarsit/classic', { ...module(), Game: Runs });
    await act(async () => { await import('@/album/Won'); });
    press('win');
    expect(document.querySelector('[data-rival]')).toHaveTextContent('Abțibild nou: Trei șerpișori');
    await waitFor(() => expect(document.querySelector('[data-rival] svg')).not.toBeNull());
    press('win');
    expect(document.querySelector('[data-sticker-won]')).toBeNull();
  });
});

describe('a medal that grew', () => {
  const run = (n: number) => act(() => useGamificationStore.setState((s) => ({ data: { ...s.data, xp: { total: 500, byDay: { '2026-01-01': 500 } }, stats: { ...s.data.stats, runs: n, wins: n } } })));

  it('is named on the card of the level won, before the game’s own news, and waits, untold, for the page after the run', () => {
    act(() => useMedalStore.setState(noMedals()));
    run(1);
    const Card = (p: GameProps) => <><Stub {...p} /><p data-news-key="">{(use(RivalPassed) as { key?: string } | null)?.key}</p></>;
    open('/joaca/sarpele/nivel/u1-1', { ...module(), Game: Card });
    press('win');
    expect(document.querySelector('[data-medal-won]')).toHaveTextContent('Medalie nouă: Șarpele, din frunze');
    expect(document.querySelector('[data-news-key]')).toHaveTextContent('won');
    expect(document.querySelector('[data-band]')).toHaveTextContent('3 medalii noi');
    const { days, told } = useMedalStore.getState();
    expect(days).toMatchObject({ sarpele: [dayKey(Date.now())], levels: [dayKey(Date.now())] });
    expect(told).toEqual({});
    // (a run that changes no medal says nothing of one)
    press('win');
    expect(document.querySelector('[data-medal-won]')).toBeNull();
  });
});

describe('a level lost again and again (D-274)', () => {
  const tried = (tries: number) => act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { sarpele: { levels: { 'u1-1': { stars: 0 as const, bestScore: 1, completed: false, plays: tries, lost: true as const, help: 1, tries } }, endlessBest: {} } } } }));
  const Aided = (p: GameProps) => { const aid = use(LostAid); return <><Stub {...p} /><p data-aid="">{aid && `${aid.tries} ${aid.skip ? 'round' : ''} ${aid.other?.title ?? ''}`.trim()}</p>{aid?.skip && <button onClick={aid.skip}>round</button>}</>; };
  const aid = () => document.querySelector('[data-aid]')!.textContent;
  const game1 = () => useGamificationStore.getState().data.games.sarpele!;

  it('has the way round and another game from the fourth loss on, and going round opens the next level, for nothing', () => {
    tried(2);
    open('/joaca/sarpele/nivel/u1-1', { ...module(), Game: Aided });
    press('lose');
    expect(aid()).toBe('3');
    press('lose');
    expect(aid()).toMatch(/^4 round \S/);
    const gems = useGamificationStore.getState().data.gems;
    press('round');
    expect(at()).toBe('/joaca/sarpele/nivel/u1-2');
    expect(game1().levels['u1-1']).toMatchObject({ completed: false, skipped: true, stars: 0 });
    expect(useGamificationStore.getState().data.gems).toBe(gems);
  });

  it('has no way round the last level, where there is nothing to go on to', () => {
    const won = { stars: 1 as const, bestScore: 1, completed: true, plays: 1 };
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { sarpele: { levels: { 'u1-1': won, 'u1-2': won, 'u1-3': { ...won, stars: 0, completed: false, tries: 9 } }, endlessBest: {} } } } }));
    open('/joaca/sarpele/nivel/u1-3', { ...module(), Game: Aided });
    expect(aid()).toMatch(/^9 {2}\S/);
  });

  it('is won whole, and the friend is proud', () => {
    tried(5);
    open('/joaca/sarpele/nivel/u1-1', { ...module(), Game: Aided });
    press('win');
    expect(game1().levels['u1-1']).toMatchObject({ completed: true, stars: 3 });
    expect(game1().levels['u1-1']!.tries).toBeUndefined();
    expect(aid()).toBe('');
  });

  it('counts leaving a level that cannot be lost after a while as a try, and a glance at it as none', () => {
    const clock = vi.spyOn(Date, 'now');
    const start = Date.now();
    const m = { ...module(), Game: Aided, gentle: true as const };
    const one = open('/joaca/sarpele/nivel/u1-1', m);
    clock.mockReturnValue(start + 5_000);
    press('exit');
    expect(useGamificationStore.getState().data.games.sarpele).toBeUndefined();
    one.unmount();
    open('/joaca/sarpele/nivel/u1-1', m);
    clock.mockReturnValue(start + 60_000);
    press('exit');
    expect(game1().levels['u1-1']).toMatchObject({ tries: 1, plays: 0, completed: false });
    clock.mockRestore();
  });
});

describe('no hearts, and a game that asks for none', () => {
  const none = (more: object) => act(() => useGamificationStore.setState({ data: { ...emptyData(), hearts: { count: 0, regenFrom: Date.now() }, ...more } }));
  const lost = (help: number) => ({ levels: { 'u1-1': { stars: 0 as const, bestScore: 1, completed: false, plays: 3, lost: true as const, help } }, endlessBest: {} });
  const known = { levels: { 'u1-1': { stars: 3 as const, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
  const keys = () => screen.getAllByRole('button').map((b) => b.textContent);

  it('is named, the one played before; it comes first for a child whom the level has beaten again and again', () => {
    none({ games: { sarpele: lost(1), bucatele: known } });
    const first = open('/joaca/sarpele/nivel/u1-1');
    expect(keys().slice(0, 2)).toEqual(['Joacă fără sfârșit', 'Bucățele · nu\u00a0cere\u00a0inimi']);
    first.unmount();
    none({ games: { sarpele: lost(3), bucatele: known } });
    open('/joaca/sarpele/nivel/u1-1');
    expect(keys().slice(0, 2)).toEqual(['Bucățele · nu\u00a0cere\u00a0inimi', 'Joacă fără sfârșit']);
    press('Bucățele · nu\u00a0cere\u00a0inimi');
    expect(at()).toBe('/joaca/bucatele/nivel/urmatorul');
  });
});

describe('a pause on a device several children share', () => {
  const kids = (n: number, minutesAgo: number) => localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', at: Date.now() - minutesAgo * 60_000, gone: [], kids: [{ id: '', face: 'mimi' }, { id: 'abc234', face: 'oac' }].slice(0, n) }));
  const Paused = () => <PauseMenu t={SHELL_STRINGS.ro} onResume={() => {}} onRestart={() => {}} onExit={() => {}} />;
  const pause = () => open('/joaca/sarpele/nivel/u1-1', { ...module(), Game: Paused });
  const whose = () => document.querySelector('[data-whos-run]');
  // (the line comes in a file of its own, asked for as the screen opens)
  const settled = async () => { await act(async () => { await import('./WhosRun'); }); };
  afterEach(() => { vi.useRealTimers(); localStorage.removeItem('poiana.who.v1'); useSettings.setState({ classroomMode: false }); });

  it('after more than half an hour says whose run it is, by face and name, and asks nothing', async () => {
    kids(2, 40);
    pause();
    await settled();
    expect(whose()).toHaveTextContent('Aici joacă Mimi');
    expect(whose()!.querySelector('svg, img')).not.toBeNull();
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toHaveAccessibleDescription('Aici joacă Mimi');
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Continuă', 'De la capăt', 'Ieși']);
    expect(document.body.textContent).not.toContain('?');
  });

  it('says it once the half hour passes with the card up, and not before', async () => {
    vi.useFakeTimers();
    kids(2, 29);
    pause();
    await settled();
    expect(whose()).toBeNull();
    act(() => { vi.advanceTimersByTime(2 * 60_000); });
    expect(whose()).toHaveTextContent('Aici joacă Mimi');
  });

  it.each([['one child', 1, false], ['a class', 2, true]] as const)('says nothing with %s', async (_, n, classroomMode) => {
    kids(n, 40);
    useSettings.setState({ classroomMode });
    pause();
    await settled();
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(whose()).toBeNull();
  });
});

describe('the next level, by one address', () => {
  it('„the next level” is on the screen from the first look at it, and stays the same one as its address comes', () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { sarpele: { levels: { 'u1-1': { stars: 3, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} } } } }));
    const came: Array<string | undefined> = [];
    const seen: string[] = [];
    const Counted = (p: GameProps) => { const [id] = useState(p.levelId); useEffect(() => { came.push(id); }, [id]); return <Stub {...p} />; };
    // (what stands there each time the page is drawn anew: nothing did, before the address had changed)
    const Eye = () => { const { pathname } = useLocation(); useLayoutEffect(() => { seen.push(`${pathname.split('/').at(-1)}: ${document.body.textContent!.match(/level u\d-\d/)?.[0]}`); }, [pathname]); return null; };
    const m = { ...module(), Game: Counted };
    render(<MemoryRouter initialEntries={['/joaca/sarpele/nivel/urmatorul']}><Routes><Route path="/joaca/sarpele/nivel/:levelId" element={<><Play game={game} module={m} /><Eye /></>} /></Routes></MemoryRouter>);
    expect(seen).toEqual(['urmatorul: level u1-2', 'u1-2: level u1-2']);
    expect(came).toEqual(['u1-2']);
  });

  it('opens the first level not yet done', () => {
    const d = emptyData();
    d.games.sarpele = { levels: { 'u1-1': { stars: 1, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
    act(() => useGamificationStore.setState({ data: d }));
    open('/joaca/sarpele/nivel/urmatorul');
    expect(at()).toBe('/joaca/sarpele/nivel/u1-2');
    expect(screen.getByText('level u1-2')).toBeInTheDocument();
  });

  it('goes to the game’s page when every level is done', () => {
    const d = emptyData();
    d.games.sarpele = { levels: Object.fromEntries(levels.map((l) => [l.id, { stars: 1, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} };
    act(() => useGamificationStore.setState({ data: d }));
    open('/joaca/sarpele/nivel/urmatorul');
    expect(at()).toBe('/jocuri/sarpele/');
  });
});

describe('the day’s goal reached', () => {
  /** A child who has played before today: the first day of all has a way of its own (below). */
  const playedBefore = () => act(() => useGamificationStore.setState({ data: { ...emptyData(), xp: { total: 90, byDay: {} } } }));

  it('is told once on the way out, then goes on to the level that was asked for', () => {
    playedBefore();
    open('/joaca/sarpele/nivel/u1-1');
    press('win');
    press('next'); // (40 of 60: a good part of the way, and nothing said of what is left)
    expect(at()).toBe('/joaca/sarpele/nivel/u1-2');
    press('win');
    expect(screen.queryByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeNull(); // the game's own result first
    press('next');
    expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mai departe' })).toHaveFocus();
    press('Mai departe');
    expect(at()).toBe('/joaca/sarpele/nivel/u1-3');
    press('win');
    press('exit'); // the second time that day nothing stands in the way
    expect(at()).toBe('/jocuri/sarpele/');
  });

  it('the card of a run shows how far it brought the goal: from where the day stood, until it is reached; not on the first day', () => {
    const Card = (p: GameProps) => <><Stub {...p} /><div data-goal="">{use(GoalSoFar)}</div></>;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const bar = () => document.querySelector('[data-goal] [role=progressbar]')?.getAttribute('aria-valuetext');
      const later = () => act(() => void vi.advanceTimersByTime(1200));
      playedBefore();
      const { unmount } = open('/joaca/sarpele/nivel/u1-1', { ...module(), Game: Card });
      expect(bar()).toBeUndefined();
      press('win');
      expect(bar()).toBe('0 / 60');
      later();
      expect(bar()).toBe('40 / 60');
      press('lose');
      expect(bar()).toBeUndefined();
      press('win'); // (won again: 30)
      expect(bar()).toBe('40 / 60');
      later();
      expect(bar()).toBe('60 / 60');
      press('win');
      expect(bar()).toBeUndefined();
      unmount();
      act(() => useGamificationStore.setState({ data: emptyData() }));
      open('/joaca/sarpele/nivel/u1-1', { ...module(), Game: Card });
      press('win');
      expect(bar()).toBeUndefined();
    } finally { vi.useRealTimers(); }
  });

  it('on the first day of all nothing stands between the first win and the second level: it waits for the way out, once', () => {
    open('/joaca/sarpele/nivel/u1-1');
    press('win');
    press('next');
    expect(at()).toBe('/joaca/sarpele/nivel/u1-2');
    press('win');
    press('next');
    expect(at()).toBe('/joaca/sarpele/nivel/u1-3');
    press('exit');
    expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
    expect(document.querySelector('[data-news=xp]')).toHaveTextContent('Ai strâns 80 de XP azi'); // both levels are in it
    press('Mai departe');
    expect(at()).toBe('/jocuri/sarpele/');
  });

  it('lets the child stop there, back at the games', () => {
    open('/joaca/sarpele/nivel/u1-1');
    press('win');
    press('exit');
    press('Gata pe azi');
    expect(at()).toBe('/jocuri/');
    // (the page of games says goodbye: Games.tsx)
    expect(document.querySelector('output')!.dataset.state).toBe(JSON.stringify({ bye: dayKey(Date.now()) }));
  });

  it('a run that does not reach it goes straight on', () => {
    act(() => useGamificationStore.getState().setDailyGoal(60));
    open('/joaca/sarpele/nivel/u1-1');
    press('win');
    press('exit');
    expect(at()).toBe('/jocuri/sarpele/');
  });
});

describe('the way out of a run', () => {
  const trail = (state?: object) => {
    const router = createMemoryRouter([
      { path: '/joaca/sarpele/nivel/:levelId', element: <Play game={game} module={module()} /> },
      { path: '*', element: <Where /> },
    ], { initialEntries: ['/jocuri/', '/jocuri/sarpele/'], initialIndex: 1 });
    render(<RouterProvider router={router} />);
    return { router, play: () => act(() => router.navigate('/joaca/sarpele/nivel/urmatorul', { state })) };
  };

  it.each([[true, 'exit', '/jocuri/'], [true, 'next, exit', '/jocuri/'], [false, 'exit', '/jocuri/sarpele/']])('begun from the game’s page: %s; %s: the page stands where the level stood, and Back never opens the level left', async (fromPage, keys, before) => {
    const { router, play } = trail(fromPage ? FROM_PAGE : undefined);
    await play();
    expect(router.state.location.pathname).toBe('/joaca/sarpele/nivel/u1-1');
    if (keys !== 'exit') { press('win'); press('next'); expect(router.state.location.pathname).toBe('/joaca/sarpele/nivel/u1-2'); }
    press('exit');
    await waitFor(() => { if (document.querySelector('[data-news], [data-day-done]')) press('Mai departe'); expect(router.state.location.pathname).toBe('/jocuri/sarpele/'); });
    expect(leftFor('/jocuri/sarpele/')).toEqual({ level: keys === 'exit' ? 'u1-1' : 'u1-2' });
    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe(before);
  });
});

describe('a game’s first start panel', () => {
  const panel = () => document.querySelector('[data-first]');
  const show = (levelId: string) => <StandardIntro t={SHELL_STRINGS.ro} locale="ro" title="N1" level={{ unit: 1, index: 1, title: { ro: '', en: '' }, tip: { ro: 'Un sfat.', en: '' } }} goals={[{ icon: null, text: 'Mănâncă 5 mere.' }, { icon: null, text: 'Ai o șansă în plus.' }]} stars={['Termină nivelul']}
    extra={<button>Alt prieten</button>} coarse controls={{ touch: 'Glisează.', keys: '', caps: [] }} onStart={() => {}} onExit={() => {}} key={levelId} />;
  const withPanel = { ...module(), Game: ({ levelId }: GameProps) => show(levelId!) };

  it('says little until a level of that game is won: a key opens the rest, and a screen reader has it all along', () => {
    open('/joaca/sarpele/nivel/u1-1', withPanel);
    expect(panel()).not.toBeNull();
    for (const line of ['Mănâncă 5 mere.', 'Un sfat.', 'Termină nivelul', 'Glisează.']) expect(screen.getByText(line)).toBeInTheDocument();
    press('Cum se joacă');
    expect(panel()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cum se joacă' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus();
  });

  it('is whole from the first level won on, whatever was won in other games', () => {
    const d = emptyData();
    d.games.livada = { levels: { 'u1-1': { stars: 3, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
    act(() => useGamificationStore.setState({ data: d }));
    const { unmount } = open('/joaca/sarpele/nivel/u1-1', withPanel);
    expect(panel()).not.toBeNull();
    unmount();
    d.games.sarpele = { levels: { 'u1-1': { stars: 1, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
    act(() => useGamificationStore.setState({ data: { ...d } }));
    open('/joaca/sarpele/nivel/u1-2', withPanel);
    expect(panel()).toBeNull();
  });
});

describe('what the first day tells', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 10, 12) }); });
  afterEach(() => { vi.useRealTimers(); });

  it.each([[90, true], [0, false]])('with %i XP from before, the goal, the day in a row and the rival have pills: %s', (total, told) => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), xp: { total, byDay: total ? { '2026-06-10': 30 } : {} } } }));
    open('/joaca/sarpele/nivel/u1-1');
    press('win');
    const band = document.querySelector('[data-band]')!;
    expect(band).toHaveTextContent('+40 XP');
    for (const line of [/Ținta zilei/, /la rând/, /Ai trecut de/]) expect(line.test(band.textContent!), String(line)).toBe(told);
    if (!told) { press('exit'); expect(document.querySelector('[data-news=passed]')).toBeNull(); }
  });
});

describe('a rival passed, on the result', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 10, 12) }); });
  afterEach(() => { vi.useRealTimers(); });

  it.each([[90, /^Ai trecut de .+!$/], [0, /^$/]])('with %i XP from before today: a child who has met the league is told, one on the first day of all is not', (total, line) => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), xp: { total, byDay: {} }, /* (its medal begun: one that grows takes the line) */ games: { sarpele: { levels: {}, endlessBest: { calm: 5 } } }, achievements: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a.tiers.length])) } }));
    open('/joaca/sarpele/nivel/u1-1');
    press('win');
    expect(document.querySelector('[data-rival]')!.textContent).toMatch(line);
  });
});

describe('no hearts left', () => {
  const none = (gems = 0) => act(() => useGamificationStore.setState({ data: { ...emptyData(), gems, hearts: { count: 0, regenFrom: Date.now() } } }));

  it('leads to a run that wins one back, and offers no refill the child cannot pay', () => {
    none(40);
    open('/joaca/sarpele/nivel/u1-1');
    expect(screen.getByRole('heading', { name: 'Inimile se odihnesc' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Umple inimile/ })).toBeNull();
    expect(document.querySelector('button:disabled')).toBeNull();
    press('Joacă fără sfârșit');
    // (the calm pace, for a child who has just lost and has no best score yet)
    expect(at()).toBe('/joaca/sarpele/fara-sfarsit/calm');
    press('win');
    expect(useGamificationStore.getState().data.hearts.count).toBe(1); // 60 points: the 50 it speaks of are true
  });

  it('the card of a level lost is told when that was the last heart, and only then', () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), hearts: { count: 2, regenFrom: Date.now() } } }));
    open('/joaca/sarpele/nivel/u1-1');
    press('lose'); // (the level's first loss takes none, D-241)
    expect(useGamificationStore.getState().data.hearts.count).toBe(2);
    press('lose');
    expect(screen.queryByText('last heart')).toBeNull();
    press('lose');
    expect(screen.getByText('last heart')).toBeInTheDocument();
  });

  it('a game with levels only leads to the other games, not to a wait', () => {
    none();
    open('/joaca/sarpele/nivel/u1-1', module(false));
    press('Alege alt joc');
    expect(at()).toBe('/jocuri/');
  });

  it('offers the refill when the gems are there', () => {
    none(400);
    open('/joaca/sarpele/nivel/u1-1');
    press(/Umple inimile/);
    expect(screen.getByText('level u1-1')).toBeInTheDocument();
  });
});

describe('what the card of a run promises', () => {
  const help = () => document.querySelector('[data-help]')!.textContent;
  const hint = () => document.querySelector('[data-hint]')!.textContent;
  const readAgain = () => { const kept = JSON.stringify(useGamificationStore.getState().data); act(() => useGamificationStore.setState({ data: parseData(JSON.parse(kept)) })); };

  it('a level lost begins with help the next time, on a page loaded again too, until it is won (D-246)', () => {
    const page = open('/joaca/sarpele/nivel/u1-1', { ...module(), eases: true });
    expect(help()).toBe('0');
    press('lose');
    expect(help()).toBe('1');
    page.unmount();
    readAgain();
    const next = open('/joaca/sarpele/nivel/u1-1', { ...module(), eases: true });
    expect(help()).toBe('1');
    press('win');
    next.unmount();
    readAgain();
    open('/joaca/sarpele/nivel/u1-1', { ...module(), eases: true });
    expect(help()).toBe('0');
  });

  it.each([['more', 4, 3], ['new', 4, 0]] as const)('help that goes on growing („%s”) ends with the first win: a replay for the stars is not made easier by it (D-275)', (eases, before, after) => {
    const page = open('/joaca/sarpele/nivel/u1-1', { ...module(), eases });
    for (let i = 0; i < 4; i++) press('lose');
    expect(help()).toBe(`${before}`);
    press('win');
    for (let i = 0; i < 5; i++) press('lose');
    expect(help()).toBe(`${after}`);
    page.unmount();
    open('/joaca/sarpele/fara-sfarsit/calm', { ...module(), eases });
    expect(help()).toBe('0');
  });

  it('an endless run that won no heart back says how one comes, only to a child who has none left (D-246)', () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), hearts: { count: 0, regenFrom: Date.now() } } }));
    const page = open('/joaca/sarpele/fara-sfarsit/calm');
    press('lose');
    expect(hint()).toBe('La 50 de puncte primești o inimă înapoi.');
    press('win'); // (60 points)
    expect(hint()).toBe('');
    page.unmount();
    act(() => useGamificationStore.setState({ data: { ...emptyData(), hearts: { count: 1, regenFrom: Date.now() } } }));
    open('/joaca/sarpele/fara-sfarsit/calm');
    press('lose');
    expect(hint()).toBe('');
  });
});

describe('leaving an endless run', () => {
  // (a day with „Câștigă 30 de XP” among its quests)
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 10, 12) }); });
  afterEach(() => { vi.useRealTimers(); });

  it('keeps what was done in it: the score is the record, and the goal it reached is told on the way out', () => {
    const day = dayKey(Date.now());
    const nearly = Object.fromEntries(dailyQuests(day).map((q) => [q.id, q.target - 1]));
    act(() => useGamificationStore.setState({ data: { ...emptyData(), xp: { total: 90, byDay: { [day]: 40 } }, quests: { day, progress: nearly, claimed: [] } } }));
    open('/joaca/sarpele/fara-sfarsit/classic');
    endlessRun.keep = () => press('win');
    press('exit');
    endlessRun.keep = () => {};
    expect(Object.values(useGamificationStore.getState().data.games.sarpele!.endlessBest)).toEqual([60]);
    expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
    expect(screen.getByText(/de deschis la Misiuni/)).toBeInTheDocument(); // the quest that very run finished
  });

  it('tells the game’s page which pace it was, so its endless card is in view there; and from which level, so the map is', () => {
    const state = () => document.querySelector('output')!.getAttribute('data-state');
    const { unmount } = open('/joaca/sarpele/fara-sfarsit/classic');
    press('exit');
    expect([at(), state()]).toEqual(['/jocuri/sarpele/', '{"endless":"classic"}']);
    unmount();
    open('/joaca/sarpele/nivel/u1-1');
    press('exit');
    expect([at(), state()]).toEqual(['/jocuri/sarpele/', '{"level":"u1-1"}']);
  });
});
