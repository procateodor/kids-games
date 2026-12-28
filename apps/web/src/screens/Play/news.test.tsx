import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { use } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LostAid } from '@/games/kit/help';
import type { GameProps } from '@/games/kit/types';
import { GAMES, type GameModule } from '@/games/registry';
import { afterLoss, useMedalStore } from '@/medals/store';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { Play } from '@/screens/Play/Play';

const levels = [1, 2, 3].map((n) => ({ id: `u1-${n}`, unit: 1, index: n, boss: false, title: { ro: `N${n}`, en: `N${n}` }, goal: { ro: '', en: '' } }));
let small = 25;
function Stub({ levelId, onFinish, onNext, onExit, onOutOfHearts }: GameProps) {
  const over = (won: boolean) => () => onFinish({ mode: levelId ? 'adventure' : 'endless', levelId: levelId ?? '', won, stars: won ? 1 : 0, score: won ? 60 : 0, durationMs: 1000, xp: won ? small : 0 });
  const aid = use(LostAid);
  return <>{aid?.skip && <button onClick={aid.skip}>round</button>}<button onClick={over(true)}>win</button><button onClick={over(false)}>lose</button><button onClick={onNext}>next</button><button onClick={onExit}>exit</button><button onClick={onOutOfHearts}>again</button></>;
}
const module: GameModule = {
  Game: Stub, levels, units: [], layout: [{ id: 'unit-1', levels: levels.map((l) => l.id) }],
  endless: { about: { ro: '', en: '' }, difficulties: [{ id: 'calm', name: { ro: 'L', en: 'C' }, about: { ro: '', en: '' } }, { id: 'classic', name: { ro: 'C', en: 'C' }, about: { ro: '', en: '' } }] },
} as unknown as GameModule;
function Where() { return <output>{useLocation().pathname}</output>; }
const open = (path: string) => render(
  <MemoryRouter initialEntries={[path]}><Where /><Routes>
    <Route path="/joaca/sarpele/nivel/:levelId" element={<Play game={GAMES[0]!} module={module} />} />
    <Route path="/joaca/sarpele/fara-sfarsit/:difficulty" element={<Play game={GAMES[0]!} module={module} />} />
    <Route path="*" element={null} />
  </Routes></MemoryRouter>);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
// (the goal of one level)
beforeEach(() => { small = 25; act(() => useGamificationStore.setState({ data: { ...emptyData(), dailyGoal: 10, xp: { total: 90, byDay: {} } } })); });
afterEach(() => { vi.useRealTimers(); act(() => useGamificationStore.getState().reset()); });

it('the goal reached, then the last heart lost: on the way to the endless run the news is told', () => {
  act(() => useGamificationStore.setState((s) => ({ data: { ...s.data, hearts: { count: 1, regenFrom: Date.now() } } })));
  open('/joaca/sarpele/nivel/u1-1');
  press('win'); press('lose'); press('lose'); press('again'); // (the first loss takes no heart, D-241)
  expect(screen.getByRole('heading', { name: 'Inimile se odihnesc' })).toBeInTheDocument();
  press('Joacă fără sfârșit');
  expect(document.querySelector('output')!.textContent).toBe('/joaca/sarpele/nivel/u1-1');
  expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
});
it('the goal reached before midnight, a short run after it: the news speaks of one day', () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 10, 23, 58) });
  open('/joaca/sarpele/nivel/u1-1');
  press('win');
  vi.setSystemTime(new Date(2026, 5, 11, 0, 2));
  small = 3;
  press('win');
  press('exit');
  expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
  expect(document.querySelector('[data-news=xp]')!.textContent).toBe('Ai strâns 35 de XP azi');
});

describe('a goal reached, then a level that will not come', () => {
  const news = () => screen.queryByRole('heading', { name: 'Ținta de azi e atinsă!' });
  const at = () => document.querySelector('output')!.textContent;
  const confetti = () => document.querySelector('[data-slot="confetti"]');
  /** The first day of all: the first level won, the second lost until the way round it is there. */
  const beaten = (hearts: number) => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), hearts: { count: hearts, regenFrom: Date.now() } } }));
    open('/joaca/sarpele/nivel/u1-1');
    press('win'); press('next');
    for (let i = 0; i < 4; i++) press('lose');
  };

  it('with no heart left the way round goes to the path without a cheer, which comes at the end of the next run', () => {
    beaten(3);
    press('round');
    expect(news()).toBeNull();
    expect(at()).toBe('/jocuri/sarpele/');
    cleanup();
    act(() => useGamificationStore.setState((s) => ({ data: { ...s.data, hearts: { count: 5, regenFrom: null } } })));
    open('/joaca/sarpele/nivel/u1-3');
    press('win'); press('exit');
    expect(news()).toBeInTheDocument();
    expect(confetti()).not.toBeNull();
  });
  it('with hearts it goes to the next level, and the news with it', () => {
    beaten(5);
    press('round');
    expect(news()).toBeNull();
    expect(at()).toBe('/joaca/sarpele/nivel/u1-3');
    press('exit');
    expect(news()).toBeInTheDocument();
  });
  it('the medals wait with it: after a loss and the way round, until a run that does not end so; the record keeps them untold', () => {
    beaten(3);
    expect(afterLoss.on).toBe(true);
    press('round');
    expect(afterLoss.on).toBe(true);
    expect(useMedalStore.getState().told).toEqual({});
    cleanup();
    act(() => useGamificationStore.setState((s) => ({ data: { ...s.data, hearts: { count: 5, regenFrom: null } } })));
    open('/joaca/sarpele/nivel/u1-3');
    expect(afterLoss.on).toBe(false);
    press('lose');
    expect(afterLoss.on).toBe(true);
    press('win');
    expect(afterLoss.on).toBe(false);
  });
  it('told right after a loss it has no confetti', () => {
    beaten(5);
    press('exit');
    expect(news()).toBeInTheDocument();
    expect(confetti()).toBeNull();
  });
});
