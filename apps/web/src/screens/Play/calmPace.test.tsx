import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultEndless } from '@/games/kit/Overlays';
import { SHORT_RUN_MS, offersCalm } from '@/games/kit/help';
import { SHELL_STRINGS } from '@/games/kit/strings';
import type { GameProps } from '@/games/kit/types';
import { GAMES, type GameModule } from '@/games/registry';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { Play } from '@/screens/Play/Play';
import '@/games/kit/Results';

const t = SHELL_STRINGS.ro;
let ms = 3000;
let stars = 0;
let runs = 0;
function Stub({ difficulty, onFinish, onExit }: GameProps) {
  const over = () => { runs++; onFinish({ mode: 'endless', difficulty, levelId: '', won: false, stars, score: 10, durationMs: ms, xp: 1 }); };
  return <><i data-pace="">{difficulty}</i><button onClick={over}>over</button><ResultEndless t={t} stars={stars} score={10} xp={1} newBest={false} best={90} still onRetry={() => {}} onExit={onExit} /></>;
}
const both = { ro: '', en: '' };
const withPaces = (...ids: string[]) => ({ Game: Stub, levels: [], units: [], layout: [], endless: { about: both, difficulties: ids.map((id) => ({ id, name: both, about: both })) } }) as unknown as GameModule;
function Where() { return <output>{useLocation().pathname}</output>; }
const open = (pace: string, module = withPaces('calm', 'classic', 'turbo')) => render(
  <MemoryRouter initialEntries={[`/joaca/sarpele/fara-sfarsit/${pace}`]}><Where /><Routes>
    <Route path="/joaca/sarpele/fara-sfarsit/:difficulty" element={<Play game={GAMES[0]!} module={module} />} />
    <Route path="*" element={null} />
  </Routes></MemoryRouter>);
const key = () => document.querySelector<HTMLButtonElement>('[data-calm-pace]');
const over = () => fireEvent.click(screen.getByRole('button', { name: 'over', hidden: true }));

beforeEach(() => {
  ms = 3000; stars = 0;
  // (what was offered before is forgotten by a run of some length)
  offersCalm(GAMES[0]!.id, 'turbo', { stars: 0, durationMs: SHORT_RUN_MS });
  act(() => useGamificationStore.setState({ data: emptyData() }));
});
afterEach(() => { act(() => useGamificationStore.getState().reset()); });

describe('the calm pace after a very short run (D-233)', () => {
  it.each(['classic', 'turbo'])('from %s one key leads to it, with a picture; the focus stays with playing again', async (pace) => {
    open(pace);
    await screen.findByText(t.exit);
    expect(key()).toBeNull();
    over();
    expect(key()).toHaveTextContent(t.calmer);
    expect(key()!.querySelector('svg')).not.toBeNull();
    expect(document.activeElement).toHaveTextContent(t.playAgain);
    // (a result takes no press in its first half second: kit/strayPress.ts)
    const now = performance.now() + 1000;
    vi.spyOn(performance, 'now').mockReturnValue(now);
    fireEvent.pointerDown(key()!);
    fireEvent.click(key()!);
    vi.restoreAllMocks();
    await waitFor(() => expect(document.querySelector('output')).toHaveTextContent('/joaca/sarpele/fara-sfarsit/calm'));
    expect(document.querySelector('[data-pace]')).toHaveTextContent('calm');
    over();
    expect(key()).toBeNull();
  });

  it('is not offered after a run of some length, nor one with a star, nor where the game has no calm pace', () => {
    open('turbo');
    ms = SHORT_RUN_MS; over();
    expect(key()).toBeNull();
    ms = 3000; stars = 1; over();
    expect(key()).toBeNull();
  });
  it('a game without it says nothing', () => { open('turbo', withPaces('classic', 'turbo')); over(); expect(key()).toBeNull(); });

  it('three short runs in a row are offered it, and then the child has seen it', () => {
    open('turbo');
    const seen = [1, 2, 3, 4, 5].map(() => { over(); return !!key(); });
    expect(seen).toEqual([true, true, true, false, false]);
    ms = 60_000; over();
    ms = 3000; over();
    expect(key()).not.toBeNull();
    expect(runs).toBeGreaterThan(6);
  });
});
