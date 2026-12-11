import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import fix01 from '../__fixtures__/levels/fix-01.json';
import fix02 from '../__fixtures__/levels/fix-02.json';
import { registerEngine } from '../registry';
import { parseLevel } from '../loadLevel';
import { GameHost, type AttemptSummary } from '../host/GameHost';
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
    expect(await screen.findByTestId('hint-bubble')).toHaveAttribute('data-anchor', 'tap');
    expect(screen.getByTestId('instruction-banner')).toHaveTextContent('Apasă butonul verde.');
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
});
