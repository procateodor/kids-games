import { render, screen } from '@testing-library/react';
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
