import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newClock, useGameLoop } from '@/games/kit/run';
import type { GameProps } from '@/games/kit/types';
import { GAMES, type GameModule } from '@/games/registry';
import { emptyData, selectEndlessBest, useGamificationStore } from '@/platform/gamification';
import { Play } from '@/screens/Play/Play';

const ID = GAMES[0]!.id;
const both = { ro: '', en: '' };
let run = { ...newClock(), s: { status: 'playing', score: 0, cfg: { mode: 'endless' } } };
function Stub({ mode, difficulty, bestScore = 0, onFinish }: GameProps) {
  const end = () => { const { score } = run.s; run.s.status = 'lost'; onFinish({ mode, difficulty, levelId: '', won: score > bestScore, stars: 1, score, durationMs: 60_000, xp: 5 }); };
  useGameLoop({ clock: () => run, running: () => false, stepMs: () => 16, step: () => {}, ended: end, draw: () => {} });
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

it('leaves a better record alone', () => {
  act(() => useGamificationStore.getState().noteBest(ID, 'calm', 900));
  open();
  run.s.score = 420;
  const was = data();
  aside();
  expect(data()).toBe(was);
});
