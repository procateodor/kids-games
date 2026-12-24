import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EarnedXp, HeartWon } from './help';
import { ResultWon, endedBy } from './Overlays';
import { StandardResult, cardRules } from './panels';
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

  const rules = ['Finish the level', 'Gather 20 carrots', '180 points without a bump'];
  const starred = (kept: readonly [boolean, boolean], news?: string, locale: 'ro' | 'en' = 'en') => render(
    <ResultWon t={SHELL_STRINGS[locale]} title="First steps" news={news} stars={1 + kept.filter(Boolean).length} rules={rules} kept={kept} score={120} xp={25} still hasNext onNext={vi.fn()} onRetry={vi.fn()} />,
  );

  it.each([[[false, false], 1], [[false, true], 1], [[true, false], 2]] as const)('names the first star missed by its rule (kept %j)', (kept, at) => {
    starred(kept);
    expect(screen.getByText(rules[at]!)).toBeInTheDocument();
    for (const [i, r] of rules.entries()) if (i !== at) expect(screen.queryByText(r)).toBeNull();
    // read out as sentences, once: the name of the dialog is the line itself
    expect(screen.getByRole('dialog')).toHaveAccessibleName(`Level complete! First steps. Star still to win: ${rules[at]!}`);
    expect(document.body.textContent!.split(rules[at]!)).toHaveLength(2);
  });

  it('has no such line with three stars, nor from a game that tells none', () => {
    starred([true, true]);
    expect(screen.getByRole('dialog')).toHaveAccessibleName(/First steps$/);
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Star still to win');
  });

  it('says that the moves to spare must be the child’s own, after a run that was given more', () => {
    expect(cardRules(SHELL_STRINGS.ro, rules)).toBe(rules);
    expect(cardRules(SHELL_STRINGS.ro, rules, true)).toEqual([rules[0], rules[1], '180 points without a bump, fără ajutor']);
    expect(cardRules(SHELL_STRINGS.en, undefined, true)).toBeUndefined();
  });

  it('keeps the news over it, and says both', () => {
    starred([true, false], 'New hat!', 'ro');
    expect(screen.getByRole('dialog')).toHaveAccessibleName(/First steps\. New hat! Stea de câștigat: 180 points without a bump$/);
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

  it('says so when the run won a heart back, and only then', () => {
    card();
    expect(screen.getByRole('dialog')).not.toHaveTextContent('You won a heart!');
    document.body.innerHTML = '';
    render(
      <HeartWon.Provider value>
        <StandardResult t={SHELL_STRINGS.en} outcome={{ mode: 'endless', won: false, stars: 1, score: 90, xp: 5, durationMs: 1000 } as never} title="Endless" best={200} still goal={null}
          lost={{ heading: '', hint: '', icon: null }} hasNext={false} onNext={vi.fn()} onRetry={vi.fn()} onExit={vi.fn()} />
      </HeartWon.Provider>,
    );
    expect(screen.getByRole('dialog')).toHaveTextContent('You won a heart!');
  });
});
