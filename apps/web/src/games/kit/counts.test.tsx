import { render, screen } from '@testing-library/react';
import { GameStage } from './GameStage';
import { Hud, scoreChip } from './Hud';
import { ResultEndless, bestLine } from './Overlays';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;

describe('totals on the panels (D-176)', () => {
  it('shows a score and a record short from ten thousand up, and keeps the whole number for a screen reader', () => {
    render(<ResultEndless t={t} stars={2} score={11_500} xp={12} newBest={false} best={146_200} still onRetry={() => {}} onExit={() => {}} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toMatch(/11,5\s?K/);
    expect(dialog.textContent).toContain('11500');
    expect(dialog.textContent).toMatch(/146\s?K/);
    expect(dialog.textContent).toContain('146200');
    // under a thousand the number is written out once, with nothing hidden
    expect(dialog.textContent).toContain('+12');
  });

  it('writes a record under a thousand out in full, once', () => {
    const { container } = render(<p>{bestLine(t, 960)}</p>);
    expect(container.textContent).toBe(t.best(960));
  });
});

describe('the numbers of the bar and of the board’s words', () => {
  const none = () => {};
  const bar = (score: number, goal: { value: number; max: number; label: string } | null = null) => (
    <Hud t={t} title="Fără sfârșit" progress={goal} chips={[scoreChip(t, score)]} muted still canPause onPause={none} onExit={none} onToggleSound={none} />
  );
  it('have the thousands’ point, whole however large, and the goal’s count too', () => {
    const { container, rerender } = render(bar(960));
    const chip = () => container.querySelector('.tabular-nums.rounded-2xl')!.textContent;
    expect(chip()).toBe('Scor960');
    rerender(bar(1130));
    expect(chip()).toBe('Scor1.130');
    rerender(bar(12_345, { value: 1130, max: 2500, label: 'Puncte' }));
    expect(chip()).toBe('Scor12.345');
    expect(container.querySelector('[data-hud-count]')!.textContent).toBe('Puncte 1.130 / 2.500');
  });
  it('are written in the page’s language in the words of the board as well', () => {
    const board = () => <GameStage gameId="x" hud={null} wrapRef={{ current: null }} canvasRef={{ current: null }} boardLabel="Scor 1130. Au trecut 960 din 12345." said="">{null}</GameStage>;
    const { unmount } = render(board());
    expect(screen.getByRole('img', { name: 'Scor 1.130. Au trecut 960 din 12.345.' })).toBeInTheDocument();
    unmount();
    document.documentElement.lang = 'en';
    try {
      render(board());
      expect(screen.getByRole('img', { name: 'Scor 1,130. Au trecut 960 din 12,345.' })).toBeInTheDocument();
    } finally { document.documentElement.lang = ''; }
  });
});
