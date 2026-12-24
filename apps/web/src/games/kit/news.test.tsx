import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ResultWon } from './Overlays';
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
});
