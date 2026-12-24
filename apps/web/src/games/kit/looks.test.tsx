import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { LookPicker, StandardResult, useLook, type Look } from './panels';
import { SHELL_STRINGS } from './strings';
import type { GameOutcome, Locale } from './types';

const LOOKS: readonly Look[] = [
  { id: 'wicker', name: { ro: 'Coșul de nuiele', en: 'The Wicker Basket' }, stars: 0 },
  { id: 'bucket', name: { ro: 'Găleata albastră', en: 'The Blue Bucket' }, stars: 12 },
  { id: 'hat', name: { ro: 'Pălărie', en: 'Hat' }, stars: 30, prize: { ro: 'pălăria de paie', en: 'the straw hat' } },
];

/** The child's stars in the game, three a level. */
const win = (stars: number) => act(() => {
  const data = emptyData();
  const levels = Object.fromEntries(Array.from({ length: Math.ceil(stars / 3) }, (_, i) => [`l${i}`, { stars: Math.min(3, stars - i * 3) as 1 | 2 | 3, bestScore: 1, completed: true, plays: 1 }]));
  useGamificationStore.setState({ data: { ...data, games: { proba: { levels, endlessBest: {} } } } });
});
const outcome = (won = true): GameOutcome => ({ mode: 'adventure', won, stars: 3, score: 100, xp: 10, durationMs: 1000 } as GameOutcome);

/** A game with looks as the ten that have them are built: the picker before a level, the card after it. */
function Game({ at, locale = 'ro', news }: { at: 'intro' | 'play' | 'won' | 'lost'; locale?: Locale; news?: string }) {
  const looks = useLook('proba', LOOKS);
  const none = vi.fn();
  return (
    <>
      <output>{looks.look}</output>
      {at === 'intro' && <LookPicker title="Coșul tău" locale={locale} looks={LOOKS} look={looks.look} stars={looks.stars} swatch={(id) => <svg data-art={id} />} onPick={looks.pick} />}
      {(at === 'won' || at === 'lost') && (
        <StandardResult t={SHELL_STRINGS[locale]} outcome={outcome(at === 'won')} title="Cadoul" news={news} best={0} still goal={null} lost={{ heading: '', hint: '', icon: null }}
          hasNext onNext={none} onRetry={none} onExit={none} />
      )}
    </>
  );
}
const worn = () => document.querySelector('output')!.textContent;
const key = (id: string) => document.querySelector<HTMLElement>(`[data-look=${id}]`)!;

beforeEach(() => win(0));

describe('the next look to win', () => {
  it('is named under the keys, with the stars it still takes and a bar that ends in its picture', () => {
    win(10);
    render(<Game at="intro" />);
    expect(screen.getByText('Încă 2 stele și primești găleata albastră!')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { hidden: true })).toHaveAttribute('aria-valuenow', '10');
    expect(document.querySelector('[data-next-look=bucket] [data-art=bucket]')).not.toBeNull();
  });

  it('a tap on a closed look tells how far that one is, and puts nothing on', () => {
    win(11);
    render(<Game at="intro" />);
    expect(screen.getByText('Încă o stea și primești găleata albastră!')).toBeInTheDocument();
    fireEvent.click(key('hat'));
    expect(screen.getByText('Încă 19 stele și primești pălăria de paie!')).toBeInTheDocument();
    expect(worn()).toBe('wicker');
    expect(key('hat')).toHaveAccessibleName('Pălărie. Se deschide la 30 de stele câștigate în joc.');
  });

  it('is no more once every look is won, and it says so', () => {
    win(30);
    render(<Game at="intro" locale="en" />);
    expect(screen.getByText('You have them all! Pick the one you like.')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar', { hidden: true })).toBeNull();
  });
});

describe('a won level’s card in a game with looks', () => {
  const level = (from: number, to: number, props: { locale?: Locale; news?: string } = {}) => {
    win(from);
    const { rerender } = render(<Game at="intro" {...props} />);
    rerender(<Game at="play" {...props} />);
    win(to);
    rerender(<Game at="won" {...props} />);
    return rerender;
  };

  it('tells of the look its stars opened, with its picture; the look is on, though the child had picked another, and its key says it is new', () => {
    win(11);
    const { rerender } = render(<Game at="intro" />);
    fireEvent.click(key('wicker'));
    rerender(<Game at="play" />);
    win(14);
    rerender(<Game at="won" />);
    const card = screen.getByRole('dialog');
    expect(within(card).getByText('Ai primit găleata albastră!')).toBeInTheDocument();
    expect(card.querySelector('[data-art=bucket]')).not.toBeNull();
    rerender(<Game at="intro" />);
    expect(worn()).toBe('bucket');
    expect(key('bucket')).toHaveAccessibleName('Găleata albastră. Nou');
    // and so on the game's page, or after the day's own screen: the game was away in between
    cleanup();
    render(<Game at="intro" />);
    expect(key('bucket')).toHaveAccessibleName('Găleata albastră. Nou');
    // the old one is a tap away, and then nothing is new any more
    fireEvent.click(key('wicker'));
    expect(worn()).toBe('wicker');
    expect(key('bucket')).toHaveAccessibleName('Găleata albastră');
  });

  it('tells it once: the next card speaks of what comes next, when that is near', () => {
    const rerender = level(11, 14);
    rerender(<Game at="play" />);
    rerender(<Game at="won" />);
    expect(screen.queryByText(/Ai primit/)).toBeNull();
    expect(screen.queryByText(/primești/)).toBeNull();
    rerender(<Game at="play" />);
    win(21);
    rerender(<Game at="won" />);
    expect(screen.getByText('Încă 9 stele și primești pălăria de paie!')).toBeInTheDocument();
  });

  it('leaves the game its own news, and says nothing after a level not won', () => {
    level(11, 14, { news: 'Racheta nouă!' });
    expect(screen.getByText('Racheta nouă!')).toBeInTheDocument();
    expect(screen.queryByText(/găleata/)).toBeNull();
    const rerender = level(10, 10);
    rerender(<Game at="play" />);
    rerender(<Game at="lost" />);
    expect(screen.queryByText(/găleata/)).toBeNull();
  });
});
