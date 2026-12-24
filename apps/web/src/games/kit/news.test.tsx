import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EarnedXp } from './help';
import { ResultWon, endedBy } from './Overlays';
import { StandardResult } from './panels';
import { SHELL_STRINGS } from './strings';

describe('the card of a level won', () => {
  const card = (news?: string) => render(
    <ResultWon t={SHELL_STRINGS.en} title="First steps" news={news} stars={2} score={120} xp={25} still hasNext onNext={vi.fn()} onRetry={vi.fn()} />,
  );

  it('gives what is new a line of its own, and says it as a sentence of its own', () => {
    card('New hat!');
    expect(screen.getByText('New hat!').tagName).toBe('B');
    expect(screen.getByRole('dialog')).toHaveAccessibleName(/First steps\. New hat!$/);
  });

  it('shows the name alone when there is nothing to tell', () => {
    card();
    expect(document.querySelector('b.block')).toBeNull();
    expect(screen.getByRole('dialog')).toHaveAccessibleName(/First steps$/);
  });

  it('tells all the XP the run brought, as the counter takes it, where the play screen keeps count', () => {
    render(
      <EarnedXp.Provider value={40}>
        <ResultWon t={SHELL_STRINGS.en} title="First steps" stars={3} score={120} xp={25} still hasNext onNext={vi.fn()} onRetry={vi.fn()} />
      </EarnedXp.Provider>,
    );
    expect(screen.getByRole('dialog')).toHaveTextContent(/\+40/);
    expect(screen.getByRole('dialog')).not.toHaveTextContent(/\+25/);
  });
});

describe('the card of an endless run', () => {
  const card = (cause?: string) => render(
    <StandardResult t={SHELL_STRINGS.en} outcome={{ mode: 'endless', won: false, stars: 1, score: 90, xp: 5, timeMs: 1000, ...(cause ? { cause } : {}) } as never} title="Endless · Classic" best={200} still goal={null}
      lost={{ heading: 'Out of tries!', hint: 'Look first.', icon: null }} hasNext={false} onNext={vi.fn()} onRetry={vi.fn()} onExit={vi.fn()} />,
  );

  it('says what ended it', () => {
    card('turns');
    expect(screen.getByRole('dialog')).toHaveTextContent('Out of tries!');
  });

  it('says nothing of the kind when nothing did', () => {
    card();
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Out of tries!');
    expect(endedBy({ wall: { title: 'Bonk!' } }, 'wall')).toBe('Bonk!');
    expect(endedBy({ wall: { title: 'Bonk!' } })).toBeUndefined();
  });
});
