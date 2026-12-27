import { useContext } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RivalPassed } from '@/games/kit/help';
import { newClock, useGameLoop } from '@/games/kit/run';
import type { GameProps } from '@/games/kit/types';
import { GAMES, type GameModule } from '@/games/registry';
import { emptyData, parseData, selectEndlessBest, useGamificationStore } from '@/platform/gamification';
import { settle } from '@/platform/gamification/settle';
import { page } from '@/platform/storage/family';
import { Play } from '@/screens/Play/Play';

const ID = GAMES[0]!.id;
const both = { ro: '', en: '' };
let run = { ...newClock(), s: { status: 'playing', score: 0, cfg: { mode: 'endless' } } };
function Stub({ mode, difficulty, bestScore = 0, onFinish }: GameProps) {
  const outcome = () => ({ mode, difficulty, levelId: '', won: run.s.score > bestScore, stars: 1, score: run.s.score, durationMs: 60_000, xp: 5 });
  const end = () => { run.s.status = 'lost'; onFinish(outcome()); };
  useGameLoop({ outcome, clock: () => run, running: () => false, stepMs: () => 16, step: () => {}, ended: end, draw: () => {} });
  return <><output>{bestScore}</output><button onClick={end}>end</button></>;
}
const module = { Game: Stub, levels: [], units: [], layout: [], endless: { about: both, difficulties: [{ id: 'calm', name: both, about: both }] } } as unknown as GameModule;
const open = () => render(<MemoryRouter initialEntries={['/x/calm']}><Routes><Route path="/x/:difficulty" element={<Play game={GAMES[0]!} module={module} />} /></Routes></MemoryRouter>);
const data = () => useGamificationStore.getState().data;
const kept = () => selectEndlessBest(data(), ID, 'calm');
const aside = () => act(() => { window.dispatchEvent(new Event('pagehide')); });

beforeEach(() => { run = { ...newClock(), s: { status: 'playing', score: 0, cfg: { mode: 'endless' } } }; act(() => useGamificationStore.setState({ data: emptyData() })); });
afterEach(() => { vi.restoreAllMocks(); act(() => useGamificationStore.getState().reset()); });

it('a run on the screen as the page is closed or put aside keeps its record, and goes on', () => {
  open();
  aside();
  expect(kept()).toBe(0);
  run.s.score = 420;
  aside();
  expect(kept()).toBe(420);
  run.s.score = 500;
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
  expect(kept()).toBe(500);
  expect([run.s.status, data().xp.total]).toEqual(['playing', 0]);
});

it('counts once: the child who comes back ends it as ever, against the record it had begun with', () => {
  act(() => useGamificationStore.getState().noteBest(ID, 'calm', 300));
  open();
  run.s.score = 420;
  aside();
  aside();
  expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('300');
  fireEvent.click(screen.getByRole('button', { name: 'end' }));
  expect([kept(), data().xp.total, data().stats.runs]).toEqual([420, 5, 1]);
  expect(data().stats.wins).toBe(1);
  // (over: nothing more is kept of it)
  run.s.score = 900;
  aside();
  expect(kept()).toBe(420);
});

it('what the run wins is told at its end, though the page was put aside after it was won', () => {
  const stickers = () => document.querySelector('[data-sticker-won]')?.getAttribute('data-sticker-won');
  function Told() { return <>{useContext(RivalPassed)}</>; }
  const told = { ...module, Game: (p: GameProps) => <><Stub {...p} /><Told /></>, endless: module.endless } as GameModule;
  act(() => { for (const pace of ['classic', 'turbo']) useGamificationStore.getState().noteBest(ID, pace, 5); });
  render(<MemoryRouter initialEntries={['/x/calm']}><Routes><Route path="/x/:difficulty" element={<Play game={GAMES[0]!} module={told} />} /></Routes></MemoryRouter>);
  run.s.score = 420;
  aside();
  // (another tab does better meanwhile, and keeps it)
  act(() => useGamificationStore.getState().noteBest(ID, 'calm', 700));
  run.s.score = 500;
  fireEvent.click(screen.getByRole('button', { name: 'end' }));
  expect(data().stickers).toEqual([`${ID}/trei`]);
  expect(stickers()).toBe(`${ID}/trei`);
  expect(kept()).toBe(700);
});

it('leaves a better record alone', () => {
  act(() => useGamificationStore.getState().noteBest(ID, 'calm', 900));
  open();
  run.s.score = 420;
  const was = data();
  aside();
  expect(data()).toBe(was);
});

/*
 * The rest of such a run: counted once, by the page that plays it or by a later one. The locks are the browser's own rule
 * (one holder, the next in line when it lets go, all let go as a page dies), in as many lines as it takes.
 */
describe('a run whose page may never come back', () => {
  type Job = { cb(lock: object | null): unknown; done(v?: unknown): void };
  let line: Map<string, Job[]>;
  const next = (name: string) => {
    const job = line.get(name)?.[0];
    if (job) void Promise.resolve(job.cb({ name })).then(() => { if (line.get(name)?.[0] === job) { line.get(name)!.shift(); job.done(); next(name); } });
  };
  /** The page dies: whatever it held is free. */
  const dies = () => { for (const [name, jobs] of line) if (jobs.shift()) next(name); };
  const rest = () => act(async () => { await vi.dynamicImportSettled(); for (let i = 0; i < 8; i++) await Promise.resolve(); });
  const counted = () => [data().stats.runs, data().xp.total, data().pending];
  const show = () => act(() => { window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true })); });

  beforeEach(() => {
    line = new Map();
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator) as Navigator, { locks: { request: (name: string, a: unknown, b?: Job['cb']) => new Promise((done) => {
      const cb = (b ?? a) as Job['cb'];
      const jobs = line.get(name) ?? [];
      line.set(name, jobs);
      if (b && jobs.length) { void Promise.resolve(cb(null)).then(done); return; }
      if (jobs.push({ cb, done }) === 1) next(name);
    }) } }));
  });
  afterEach(() => { vi.unstubAllGlobals(); });
  const hide = () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    hidden.mockRestore();
  };
  const played = async (score = 420) => { open(); await rest(); run.s.score = score; };

  it('is counted at the next start, once', async () => {
    await played();
    hide();
    dies();
    await settle();
    expect(counted()).toEqual([1, 5, undefined]);
    expect(data().stats.wins).toBe(1);
    await settle();
    expect(counted()).toEqual([1, 5, undefined]);
  });

  it('is left alone while its page lives, and that page counts it as it ends', async () => {
    await played();
    hide();
    await settle();
    expect(counted()).toMatchObject([0, 0, { outcome: { gameId: ID, score: 420 } }]);
    run.s.score = 600;
    fireEvent.click(screen.getByRole('button', { name: 'end' }));
    expect(counted()).toEqual([1, 5, undefined]);
    dies();
    await rest();
    expect([counted(), kept()]).toEqual([[1, 5, undefined], 600]);
  });

  it('left by the way back out of the game, it is counted there and then', async () => {
    const { unmount } = open();
    await rest();
    run.s.score = 420;
    hide();
    unmount();
    expect(counted()).toEqual([1, 5, undefined]);
  });

  it('counts no more on a page brought back after another has counted it: that page starts afresh', async () => {
    vi.spyOn(page, 'can').mockResolvedValue(true);
    const again = vi.spyOn(page, 'again').mockReturnValue();
    await played();
    aside();
    await settle();
    expect(counted()).toEqual([1, 5, undefined]);
    show();
    await rest();
    expect(again).toHaveBeenCalledOnce();
    // (and should it not get away)
    run.s.score = 900;
    hide();
    fireEvent.click(screen.getByRole('button', { name: 'end' }));
    expect([counted(), kept()]).toEqual([[1, 5, undefined], 900]);
  });

  it('goes on on a page brought back before that', async () => {
    const again = vi.spyOn(page, 'again').mockReturnValue();
    await played();
    aside();
    show();
    await rest();
    await settle();
    expect(data().stats.runs).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'end' }));
    expect(counted()).toEqual([1, 5, undefined]);
    expect(again).not.toHaveBeenCalled();
  });

  it('counts for the day it was played on, but never in a day already over for the record', async () => {
    const outcome = { gameId: ID, mode: 'endless' as const, difficulty: 'calm', won: true, stars: 1 as const, score: 420, foodEaten: 0, maxLength: 0, durationMs: 1, powerUpsUsed: 0, xp: 5 };
    const [then, now] = [new Date(2026, 4, 5, 18).getTime(), new Date(2026, 4, 6, 9).getTime()];
    vi.spyOn(Date, 'now').mockReturnValue(now);
    for (const [seen, day] of [[then, '2026-05-05'], [now, '2026-05-06']] as const) {
      act(() => { useGamificationStore.setState({ data: emptyData() }); useGamificationStore.getState().sync(seen); useGamificationStore.getState().notePending({ id: 'a', at: then, outcome }); });
      await settle();
      expect(data().xp.byDay).toEqual({ [day]: 5 });
    }
  });

  it('keeps only its record where the browser has no locks', async () => {
    vi.stubGlobal('navigator', Object.create(navigator, { locks: { value: undefined } }));
    await played();
    aside();
    expect([kept(), data().pending]).toEqual([420, undefined]);
  });

  it('a record without the field, or with half of it, is read as one with none', () => {
    const { pending, ...old } = emptyData();
    expect(pending).toBeUndefined();
    expect(parseData(old)).toEqual(emptyData());
    expect(parseData({ ...old, gems: 7, pending: { id: 'a', at: 1, outcome: { gameId: 'x' } } })).toEqual({ ...emptyData(), gems: 7 });
  });
});
