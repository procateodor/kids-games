import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import fix01 from '../__fixtures__/levels/fix-01.json';
import fix02 from '../__fixtures__/levels/fix-02.json';
import { registerEngine } from '../registry';
import { parseLevel } from '../loadLevel';
import { countStreak, GameHost, type AttemptSummary } from '../host/GameHost';
import { resetVoiceNotice } from '../host/StartGate';
import { renderWithI18n } from '@/test/i18n';
import { pointerPolicy } from '../input/pointer';

registerEngine('tap-count', () => import('../__fixtures__/tap-count'));
const press = (el: HTMLElement) => fireEvent.click(el, { detail: 0 });   // keyboard activation path of useTap

async function mount(raw: unknown, extra: Partial<Parameters<typeof GameHost>[0]> = {}) {
  const loaded = await parseLevel(raw);
  const onCompleted = vi.fn<(a: AttemptSummary) => void>();
  const onAbandoned = vi.fn<(a: AttemptSummary) => void>();
  const onNavigate = vi.fn();
  const r = await renderWithI18n(
    <GameHost loaded={loaded} siblings={[{ id: 'fix-01', order: 1, title: 'A', completed: false }, { id: 'fix-02', order: 2, title: 'B', completed: false }]}
      nextLevelId="fix-02" bandComplete={false} onCompleted={onCompleted} onAbandoned={onAbandoned} onNavigate={onNavigate} {...extra} />,
  );
  return { ...r, onCompleted, onAbandoned, onNavigate };
}
const solveFix01 = async () => {
  const tap = screen.getByTestId('fixture-tap');
  for (let i = 0; i < 3; i++) {
    press(tap);
    await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent(String(i + 1)));
    await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
  }
  press(screen.getByTestId('fixture-check'));
  await waitFor(() => expect(screen.getByTestId('success-overlay')).toBeInTheDocument(), { timeout: 5000 });
};
const sleep = (ms: number) => act(() => new Promise<void>((r) => setTimeout(r, ms)));
const startPlaying = async () => {
  press(await screen.findByTestId('start-gate'));
  await waitFor(() => expect(screen.getByTestId('fixture-tap')).not.toHaveAttribute('aria-disabled'), { timeout: 3000 });
};

describe('GameHost with the fixture engine', () => {
  beforeEach(() => pointerPolicy.reset());

  it('goes from loading to success, records the completion once, and offers the two child buttons', async () => {
    const { onCompleted, onNavigate } = await mount(fix01);
    await startPlaying();
    const tap = screen.getByTestId('fixture-tap');
    for (let i = 0; i < 3; i++) {
      press(tap);
      await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent(String(i + 1)));
      await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
    }
    press(screen.getByTestId('fixture-check'));
    await waitFor(() => expect(screen.getByTestId('success-overlay')).toBeInTheDocument(), { timeout: 5000 });
    expect(onCompleted).toHaveBeenCalledOnce();
    expect(onCompleted.mock.calls[0]![0]).toMatchObject({ moves: 3, runs: 1, retries: 0, restarts: 0 });
    expect(screen.getByRole('button', { name: /Mai departe/ })).toBeInTheDocument();
    press(screen.getByTestId('success-primary'));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith({ levelId: 'fix-02' }));   // after the closing (160)
  }, 10_000);

  it('a retry plays the shared feedback; restart remounts the scene from its start', async () => {
    const { onCompleted } = await mount(fix02);
    await startPlaying();
    // fix-02 has a demo; any tap skips it.
    press(screen.getByTestId('fixture-tap'));
    await waitFor(() => expect(screen.getByTestId('fixture-tap')).not.toHaveAttribute('aria-disabled'));
    press(screen.getByTestId('fixture-check'));
    await waitFor(() => expect(screen.getByTestId('success-overlay')).toBeInTheDocument(), { timeout: 5000 });
    expect(onCompleted).toHaveBeenCalledOnce();
    press(screen.getByTestId('success-secondary'));       // „Din nou”
    await waitFor(() => expect(screen.queryByTestId('success-overlay')).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent('0'));
  }, 10_000);

  it('shows a hint on demand and records an abandon on unmount after a move', async () => {
    const { unmount, onAbandoned } = await mount(fix01);
    await startPlaying();
    press(screen.getByTestId('hud-hint'));
    const bubble = await screen.findByTestId('hint-bubble');
    expect(bubble).toHaveAttribute('data-anchor', 'tap');
    // one rule (review round 2): the hint's sentence in its bubble, the instruction stays in the banner
    expect(bubble).toHaveTextContent('Apasă butonul verde.');
    expect(screen.getByTestId('instruction-banner')).toHaveTextContent('Apasă butonul verde, apoi bifa.');
    press(screen.getByTestId('fixture-tap'));
    await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent('1'));
    act(() => unmount());
    expect(onAbandoned).toHaveBeenCalledOnce();
    expect(onAbandoned.mock.calls[0]![0]).toMatchObject({ moves: 1, hintsShown: 1 });
  });

  it('a failed run plays the shared retry and then the failedRuns hint automatically', async () => {
    await mount(fix01);
    await startPlaying();
    press(screen.getByTestId('fixture-tap'));
    await waitFor(() => expect(screen.getByTestId('fixture-check')).not.toHaveAttribute('aria-disabled'));
    press(screen.getByTestId('fixture-check'));         // 1 ≠ 3: a run that ends in feedback/retry
    expect(await screen.findByTestId('retry-nudge')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent('0'));
    const bubble = await screen.findByTestId('hint-bubble', {}, { timeout: 3000 });
    expect(bubble).toHaveTextContent('Numără apăsările.');
  });

  it('the teacher bar opens with Escape and leaves without a question', async () => {
    const { onNavigate } = await mount(fix01);
    await startPlaying();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(await screen.findByTestId('teacher-bar')).toBeInTheDocument();
    press(screen.getByTestId('teacher-exit'));
    expect(onNavigate).toHaveBeenCalledWith('exit');
  });

  it('draws the HUD, the banner and the teacher bar in the chrome layer, outside the scaled stage (D-102)', async () => {
    await mount(fix01);
    await startPlaying();
    expect(screen.getByTestId('hud').closest('[data-testid="stage"]')).toBeNull();
    expect(screen.getByTestId('instruction-banner').closest('[data-testid="stage"]')).toBeNull();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect((await screen.findByTestId('teacher-bar')).closest('[data-testid="stage"]')).toBeNull();
  });

  it('a band end hangs the band on the line and also offers the album', async () => {
    const { onNavigate } = await mount(fix01, { bandComplete: true, bandStickers: ['carrot/sun', 'apple/sky'], bandLabels: { current: 'A', next: 'B' } });
    await startPlaying();
    const tap = screen.getByTestId('fixture-tap');
    for (let i = 0; i < 3; i++) {
      press(tap);
      await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent(String(i + 1)));
      await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
    }
    press(screen.getByTestId('fixture-check'));
    await waitFor(() => expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'band'), { timeout: 5000 });
    press(screen.getByTestId('success-tertiary'));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('album'));
  }, 10_000);

  it('„Din nou” then N: the closing is not raced, nothing navigates (review round 1)', async () => {
    const { onNavigate } = await mount(fix01);
    await startPlaying();
    await solveFix01();
    press(screen.getByTestId('success-secondary'));
    fireEvent.keyDown(window, { key: 'n' });
    await waitFor(() => expect(screen.queryByTestId('success-overlay')).not.toBeInTheDocument());
    await sleep(400);
    expect(onNavigate).not.toHaveBeenCalled();
    expect(screen.getByTestId('fixture-count')).toHaveTextContent('0');
  }, 10_000);

  it('„Mai departe” then R: navigates once and does not restart; N alone goes through the same closing', async () => {
    const { onNavigate } = await mount(fix01);
    await startPlaying();
    await solveFix01();
    fireEvent.keyDown(window, { key: 'n' });
    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.keyDown(window, { key: 'n' });
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith({ levelId: 'fix-02' }));
    await sleep(400);
    expect(onNavigate).toHaveBeenCalledOnce();
    expect(screen.getByTestId('host-state')).toHaveAttribute('data-phase', 'success');
  }, 10_000);

  it('an action chosen just before unmount never fires afterwards', async () => {
    const { onNavigate, unmount } = await mount(fix01);
    await startPlaying();
    await solveFix01();
    press(screen.getByTestId('success-primary'));
    act(() => unmount());
    await sleep(400);
    expect(onNavigate).not.toHaveBeenCalled();
  }, 10_000);

  it('while the overlay is up the scene and the HUD are inert', async () => {
    await mount(fix01);
    await startPlaying();
    expect(screen.getByTestId('hud').closest('[inert]')).toBeNull();
    await solveFix01();
    expect(screen.getByTestId('fixture-tap').closest('[inert]')).not.toBeNull();
    expect(screen.getByTestId('hud').closest('[inert]')).not.toBeNull();
    expect(screen.getByTestId('success-primary').closest('[inert]')).toBeNull();
  }, 10_000);

  it('a solve with no retry and no hint is „perfect” (the shiny sticker); a hint takes that away', async () => {
    await mount(fix01);
    await startPlaying();
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-shiny', 'true');
    press(screen.getByTestId('success-secondary'));
    await waitFor(() => expect(screen.getByTestId('fixture-tap')).not.toHaveAttribute('aria-disabled'), { timeout: 3000 });
    press(screen.getByTestId('hud-hint'));
    await screen.findByTestId('hint-bubble');
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).not.toHaveAttribute('data-shiny');
  }, 15_000);

  it('the last level shows the game finale only when every level is done; otherwise „Mai departe” leads to the one left', async () => {
    const r1 = await mount(fix01, { nextLevelId: null });
    await startPlaying();
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'level');
    press(screen.getByTestId('success-primary'));
    await waitFor(() => expect(r1.onNavigate).toHaveBeenCalledWith({ levelId: 'fix-02' }));
    act(() => r1.unmount());

    await mount(fix01, { nextLevelId: null, siblings: [{ id: 'fix-01', order: 1, title: 'A', completed: false }, { id: 'fix-02', order: 2, title: 'B', completed: true }] });
    await startPlaying();
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'game');
  }, 20_000);

  it('still stuck after three failed runs: the level\'s demo plays again, once', async () => {
    await mount(fix02);
    await startPlaying();
    await waitFor(() => expect(screen.queryByTestId('ghost-hand')).not.toBeInTheDocument(), { timeout: 4000 });
    const tap = screen.getByTestId('fixture-tap');
    for (let run = 0; run < 3; run++) {
      for (let i = 0; i < 2; i++) {
        press(tap);
        await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent(String(i + 1)));
        await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
      }
      expect(screen.queryByTestId('ghost-hand')).not.toBeInTheDocument();
      press(screen.getByTestId('fixture-check'));         // 2 ≠ 1: a failed run
      await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent('0'));
      await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
    }
    expect(await screen.findByTestId('ghost-hand')).toBeInTheDocument();
  }, 20_000);

  it('the teacher bar gives focus back to the button that opened it', async () => {
    await mount(fix01);
    await startPlaying();
    const opener = screen.getByTestId('hud-teacher');
    opener.focus();
    press(opener);
    expect(await screen.findByTestId('teacher-bar')).toBeInTheDocument();
    expect(document.activeElement).not.toBe(opener);
    press(screen.getByRole('button', { name: 'Închide' }));
    await waitFor(() => expect(screen.queryByTestId('teacher-bar')).not.toBeInTheDocument());
    expect(document.activeElement).toBe(opener);
  });
});

describe('GameHost, review round 2', () => {
  beforeEach(() => { pointerPolicy.reset(); resetVoiceNotice(); });

  it('the finale shows the first time the game becomes complete, even on a level that is not the last', async () => {
    await mount(fix01, { nextLevelId: 'fix-02', siblings: [{ id: 'fix-01', order: 1, title: 'A', completed: false }, { id: 'fix-02', order: 2, title: 'B', completed: true }] });
    await startPlaying();
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'game');
  }, 10_000);

  it('a level replayed after a finished game is a replay (no finale) unless it is the last level', async () => {
    await mount(fix01, { nextLevelId: 'fix-02', siblings: [{ id: 'fix-01', order: 1, title: 'A', completed: true }, { id: 'fix-02', order: 2, title: 'B', completed: true }] });
    await startPlaying();
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'level-replay');
  }, 10_000);

  it('„Din nou” then a second solve: a replay, no new sticker claimed', async () => {
    await mount(fix01);
    await startPlaying();
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'level');
    expect(screen.getByTestId('success-overlay')).toHaveTextContent('Ai câștigat un abțibild nou!');
    press(screen.getByTestId('success-secondary'));
    await waitFor(() => expect(screen.getByTestId('fixture-tap')).not.toHaveAttribute('aria-disabled'), { timeout: 3000 });
    await solveFix01();
    expect(screen.getByTestId('success-overlay')).toHaveAttribute('data-variant', 'level-replay');
    expect(screen.getByTestId('success-overlay')).not.toHaveTextContent('Ai câștigat un abțibild nou!');
  }, 15_000);

  it('Escape on the success screen opens no teacher bar (the chrome is inert under the overlay)', async () => {
    await mount(fix01);
    await startPlaying();
    await solveFix01();
    fireEvent.keyDown(window, { key: 'Escape' });
    await sleep(50);
    expect(screen.queryByTestId('teacher-bar')).not.toBeInTheDocument();
    expect(screen.getByTestId('game-host')).toHaveAttribute('data-overlay');
  }, 10_000);

  it('focus moved inside the overlay before „Mai departe” appears stays where it is', async () => {
    await mount(fix01);
    await startPlaying();
    await solveFix01();
    const again = screen.getByTestId('success-secondary');
    act(() => again.focus());
    await sleep(900);
    expect(document.activeElement).toBe(again);
  }, 10_000);

  it('nothing focused: the dialog takes focus when it appears, never a button on its own (D-122); Tab reaches „Mai departe”', async () => {
    await mount(fix01);
    await startPlaying();
    await solveFix01();
    await sleep(900);
    expect(document.activeElement).toBe(screen.getByTestId('success-overlay'));
    expect(screen.getByTestId('success-primary')).not.toBe(document.activeElement);
  }, 10_000);

  it('a key stops the intro\'s ghost hand', async () => {
    await mount(fix02);
    press(await screen.findByTestId('start-gate'));
    await screen.findByTestId('ghost-hand', {}, { timeout: 3000 });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => expect(screen.queryByTestId('ghost-hand')).not.toBeInTheDocument());
  }, 10_000);

  it('the struggle demo stops when the level is solved', async () => {
    await mount(fix02);
    await startPlaying();
    await waitFor(() => expect(screen.queryByTestId('ghost-hand')).not.toBeInTheDocument(), { timeout: 4000 });
    const tap = screen.getByTestId('fixture-tap');
    for (let run = 0; run < 3; run++) {
      for (let i = 0; i < 2; i++) {
        press(tap);
        await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent(String(i + 1)));
        await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
      }
      press(screen.getByTestId('fixture-check'));
      await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent('0'));
      await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
    }
    expect(await screen.findByTestId('ghost-hand')).toBeInTheDocument();
    press(tap);                                          // fix-02's target is one tap
    await waitFor(() => expect(screen.getByTestId('fixture-count')).toHaveTextContent('1'));
    await waitFor(() => expect(tap).not.toHaveAttribute('aria-disabled'));
    press(screen.getByTestId('fixture-check'));
    await waitFor(() => expect(screen.getByTestId('host-state')).toHaveAttribute('data-phase', 'success'));
    await waitFor(() => expect(screen.queryByTestId('ghost-hand')).not.toBeInTheDocument());
  }, 20_000);

  it('the voice notice, once dismissed, stays away for the page load, without touching sessionStorage', async () => {
    sessionStorage.clear();
    const first = await mount(fix01);
    const notice = await screen.findByTestId('voice-notice', {}, { timeout: 3000 });
    press(notice.querySelector('button')!);
    await waitFor(() => expect(screen.queryByTestId('voice-notice')).not.toBeInTheDocument());
    expect(sessionStorage.length).toBe(0);
    act(() => first.unmount());
    await mount(fix01);
    await screen.findByTestId('start-gate');
    await sleep(100);
    expect(screen.queryByTestId('voice-notice')).not.toBeInTheDocument();
  }, 10_000);
});

describe('the first-try streak', () => {
  beforeEach(() => { countStreak(false); });
  it('counts consecutive first-try solves, reports the third once and starts again; a miss resets it', () => {
    expect([countStreak(true), countStreak(true), countStreak(true), countStreak(true)]).toEqual([1, 2, 3, 1]);
    expect(Object.keys(sessionStorage).filter((k) => k.includes('streak'))).toEqual([]);   // memory only (privacy)
    expect(countStreak(false)).toBe(0);
    expect(countStreak(true)).toBe(1);
  });
});
