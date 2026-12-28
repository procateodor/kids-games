import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EarnedXp, GoalSoFar, HeartWon } from './help';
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

describe('the day’s goal on the card of a level won', () => {
  const card = (news?: string, kept?: [boolean, boolean], boss = false) => render(
    <GoalSoFar.Provider value={<i data-goal="" />}>
      <ResultWon t={SHELL_STRINGS.en} title="First steps" stars={2} score={120} xp={20} still hasNext onNext={vi.fn()} onRetry={vi.fn()} news={news} boss={boss}
        rules={['Finish the level', '180 points without a bump', 'No bump at all']} kept={kept} />
    </GoalSoFar.Provider>,
  );
  const line = () => document.querySelector('[data-goal]')!.parentElement!;

  it('stands between the numbers and the keys', () => {
    card();
    expect(line().compareDocumentPosition(screen.getByText('+20', { exact: false })) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(line().compareDocumentPosition(screen.getByRole('button', { name: SHELL_STRINGS.en.next })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('makes room on a low screen where good news and a star’s rule are both said', () => {
    const makesRoom = () => line().className.includes('max-height:760px');
    for (const [news, kept, room] of [[undefined, undefined, false], ['New hat!', undefined, false], [undefined, [true, false], false], ['New hat!', [true, false], true]] as const) {
      const { unmount } = card(news, kept as [boolean, boolean] | undefined);
      expect([news, kept, makesRoom()]).toEqual([news, kept, room]);
      unmount();
    }
  });

  it('and on a low phone beside either of them once a challenge is won: its title takes two lines there', () => {
    const low = () => /max-height:(660|760)px/.test(line().className);
    for (const [news, kept, room] of [[undefined, undefined, false], ['New hat!', undefined, true], [undefined, [true, false], true], ['New hat!', [true, false], true]] as const) {
      const { unmount } = card(news, kept as [boolean, boolean] | undefined, true);
      expect([news, kept, low()]).toEqual([news, kept, room]);
      unmount();
    }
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
