import { act, fireEvent, render, screen } from '@testing-library/react';
import { GameSound } from '../../kit/sound';
import { configFromLevel } from '../engine/config';
import { createGame } from '../engine/game';
import { cellOf, fitGrid } from '../engine/layout';
import { levelById } from '../engine/levels';
import type { Card } from '../engine/types';
import { PAIRS_LAYOUT, PAIRS_LEVELS, pairsModule } from '../index';
import { STRINGS } from '../strings';
import { PairsGame } from './PairsGame';

// jsdom has no 2D canvas: the meadow stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

const ro = STRINGS.ro;
/** The same deal the component makes for `seed`, to know which cards are pairs. */
const dealOf = (levelId: string, seed: number) => createGame(configFromLevel(levelById(levelId)!, seed));
/** A card's name as the table says it (jsdom lays nothing out: the board counts as a small phone's, held upright). */
function nameOf(card: Card, pairs: number, shown: 'down' | 'up' | 'matched'): string {
  const { col, row } = cellOf(card.slot, pairs, fitGrid(pairs, 360, 480));
  return ro.card({ row: row + 1, col: col + 1, face: shown === 'down' ? null : ro.face[card.face], matched: shown === 'matched' });
}
/** Lets `ms` pass, a little at a time: each step of the countdown starts its timer only once the step before has been drawn. */
const pass = (ms: number) => { for (let left = ms; left > 0; left -= 100) act(() => { vi.advanceTimersByTime(100); }); };
const start = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  pass(3000);
};

describe('PairsGame', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  test('shows the board, its goal and star rules before the start; counts down; pauses and resumes', () => {
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<PairsGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Bună, prieteni!' })).toBeInTheDocument();
    expect(screen.getByText('Găsește cele 2 perechi de cărți la fel.')).toBeInTheDocument();
    expect(screen.getByText('Cel mult 2 greșeli')).toBeInTheDocument();
    expect(screen.getByText('Cel mult o greșeală')).toBeInTheDocument();
    const startKey = screen.getByRole('button', { name: 'Start' });
    expect(startKey).toHaveFocus();
    fireEvent.click(startKey);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    pass(3000);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    pass(3000);
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  test('the table is described, and every card is a button that says where it lies and, once up, who is on it', () => {
    render(<PairsGame mode="adventure" levelId="u2-1" locale="ro" seed={3} onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: 'Poiana cu cărți: 8 cărți pe 4 rânduri și 2 coloane. Perechi găsite: 0 din 4. Greșeli: 0.' })).toBeInTheDocument();
    const s = dealOf('u2-1', 3);
    const [a, b] = s.cards.filter((c) => c.pair === 0) as [Card, Card];
    const other = s.cards.find((c) => c.pair === 1)!;
    // before the start the cards take no press
    fireEvent.pointerDown(screen.getByRole('button', { name: nameOf(a, 4, 'down') }));
    expect(screen.queryByRole('button', { name: nameOf(a, 4, 'up') })).not.toBeInTheDocument();
    start();
    expect(screen.getAllByRole('button', { name: /cu fața în jos$/ })).toHaveLength(8);
    // a press turns the card at once, on the way down; the click of the same press does not turn anything again
    const first = screen.getByRole('button', { name: nameOf(a, 4, 'down') });
    fireEvent.pointerDown(first);
    fireEvent.click(first, { detail: 1 });
    expect(first).toHaveAccessibleName(nameOf(a, 4, 'up'));
    // two that differ are both shown; a third press turns them back at once and turns the new card
    fireEvent.pointerDown(screen.getByRole('button', { name: nameOf(other, 4, 'down') }));
    expect(screen.getByRole('button', { name: nameOf(other, 4, 'up') })).toBeInTheDocument();
    expect(screen.getByText(ro.announce.miss(ro.face[a.face], ro.face[other.face], false))).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole('button', { name: nameOf(b, 4, 'down') }));
    expect(screen.getByRole('button', { name: nameOf(other, 4, 'down') })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: nameOf(a, 4, 'down') })).toBeInTheDocument();
    // the pair: both stay up, and it is said
    fireEvent.pointerDown(screen.getByRole('button', { name: nameOf(a, 4, 'down') }));
    expect(screen.getByRole('button', { name: nameOf(a, 4, 'matched') })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('button', { name: nameOf(b, 4, 'matched') })).toBeInTheDocument();
    expect(screen.getByText(ro.announce.pair(ro.face[a.face], null, 1, 4))).toBeInTheDocument();
    // touched again, a friend found chuckles, and nothing is turned (D-243)
    const chuckle = vi.spyOn(GameSound.prototype, 'chuckle');
    const hops = vi.fn();
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: hops });
    fireEvent.pointerDown(screen.getByRole('button', { name: nameOf(a, 4, 'matched') }));
    expect(chuckle).toHaveBeenCalledTimes(1);
    chuckle.mockRestore();
    // (its place is its `transform`: the hop must leave that alone, or the card flies off to the board's corner)
    expect(JSON.stringify(hops.mock.calls)).not.toContain('transform');
    expect(hops).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(Element.prototype, 'animate');
    // (two cards nobody had seen before are no mistake)
    expect(screen.getByRole('img', { name: /Perechi găsite: 1 din 4\. Greșeli: 0\./ })).toBeInTheDocument();
    // paused, the cards that have not found their pair lie face down and the table says so
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('img', { name: /^Poiana cu cărți, în pauză:/ })).toBeInTheDocument();
  });

  test('the keyboard plays it: the arrows move a cursor, Enter and Space turn the card under it, and the level is won', () => {
    const onFinish = vi.fn();
    const { container } = render(<PairsGame mode="adventure" levelId="u2-1" locale="ro" seed={3} onExit={() => {}} onFinish={onFinish} />);
    start();
    const s = dealOf('u2-1', 3);
    const grid = fitGrid(4, 360, 480);
    expect(container.querySelector('[data-frame="cursor"]')).toBeNull();
    // the first arrow shows the cursor where it is, the next ones move it
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(container.querySelector('[data-frame="cursor"]')!.closest('[data-slot]')).toHaveAttribute('data-slot', '0');
    expect(container.querySelector('[data-slot="0"]')).toHaveFocus();
    const goTo = (slot: number) => {
      const want = cellOf(slot, 4, grid);
      for (let guard = 0; guard < 12; guard++) {
        const at = cellOf(Number(container.querySelector('[data-frame="cursor"]')!.closest<HTMLElement>('[data-slot]')!.dataset.slot), 4, grid);
        if (at.col === want.col && at.row === want.row) return;
        fireEvent.keyDown(window, { key: at.col < want.col ? 'ArrowRight' : at.col > want.col ? 'a' : at.row < want.row ? 's' : 'ArrowUp' });
      }
      throw new Error(`the cursor never reached slot ${slot}`);
    };
    const cheering = () => container.querySelectorAll('[data-card] [data-pose="cheer"]').length;
    for (let pair = 0; pair < 4; pair++) {
      // (the friends of the pairs before are quiet again)
      if (pair === 3) { pass(1800); expect(cheering()).toBe(0); }
      const [a, b] = s.cards.filter((c) => c.pair === pair) as [Card, Card];
      goTo(a.slot);
      fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
      goTo(b.slot);
      fireEvent.keyDown(document.activeElement!, { key: ' ' });
      // (the click a key press on a focused button makes is that same press)
      fireEvent.click(document.activeElement!, { detail: 0 });
    }
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u2-1', won: true, stars: 3, maxCombo: 4, xp: 25 });
    expect(onFinish.mock.calls[0]![0]).not.toHaveProperty('foodEaten');
    // before the result covers them, every friend on the board cheers, those near the last pair first; behind it they keep still again
    const friends = container.querySelectorAll('[data-card] [data-character]').length;
    pass(100);
    expect(cheering()).toBe(2);
    pass(600);
    expect(friends).toBeGreaterThanOrEqual(8);
    expect(cheering()).toBe(friends);
    expect(screen.queryByRole('dialog', { name: /Nivel terminat!/ })).not.toBeInTheDocument();
    // (two seconds of it, D-228)
    pass(1400);
    expect(screen.getByRole('dialog', { name: /Nivel terminat!/ })).toBeInTheDocument();
    pass(1500);
    expect(cheering()).toBe(0);
  });

  test('a board with a peek shows every card at the start, and a press ends the peek', () => {
    render(<PairsGame mode="adventure" levelId="u1-1" locale="ro" seed={3} onExit={() => {}} onFinish={() => {}} />);
    // behind the start panel the cards lie face down
    expect(screen.getAllByRole('button', { name: /cu fața în jos$/ })).toHaveLength(4);
    start();
    expect(screen.queryAllByRole('button', { name: /cu fața în jos$/ })).toHaveLength(0);
    fireEvent.pointerDown(screen.getByRole('button', { name: /^Rândul 1, coloana 1:/ }));
    expect(screen.getAllByRole('button', { name: /cu fața în jos$/ })).toHaveLength(4);
    expect(screen.getByText(ro.announce.peekEnd)).toBeInTheDocument();
  });

  test('a friend and their thing: the pair is named by both', () => {
    render(<PairsGame mode="adventure" levelId="u3-2" locale="en" seed={5} onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('Match 4 friends with what is theirs.')).toBeInTheDocument();
    start();
    const s = dealOf('u3-2', 5);
    const [a, b] = s.cards.filter((c) => c.pair === 0) as [Card, Card];
    const grid = fitGrid(4, 360, 480);
    const at = (c: Card) => { const { col, row } = cellOf(c.slot, 4, grid); return new RegExp(`^Row ${row + 1}, column ${col + 1}:`); };
    fireEvent.pointerDown(screen.getByRole('button', { name: at(a) }));
    fireEvent.pointerDown(screen.getByRole('button', { name: at(b) }));
    const en = STRINGS.en;
    expect(screen.getByText(en.announce.pair(en.face[a.face], en.face[b.face], 1, 4))).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /pair found$/ })).toHaveLength(2);
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<PairsGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Big boards and a clock in a hurry.')).toBeInTheDocument();
    // the score in the bar, as in every endless; what ends the run (the clock) in the band under it
    expect(screen.getByText('Time: 40 s')).toBeInTheDocument();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^The meadow of cards: 8 cards in 4 rows and 2 columns\. Pairs found: 0 of 4\./ })).toBeInTheDocument();
  });

  test('calm endless: no clock, and the mistakes it allows are counted down in the band', () => {
    render(<PairsGame mode="endless" difficulty="calm" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('Table mici și niciun ceas. Jocul se termină la a opta greșeală.')).toBeInTheDocument();
    expect(screen.getByText('0 din 8')).toHaveTextContent(/^Greșeli: 0 din 8$/);
    expect(screen.queryByText(/^Timp:/)).not.toBeInTheDocument();
  });
});

describe('what the registry is handed', () => {
  test('24 boards in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(PAIRS_LEVELS).toHaveLength(24);
    expect(PAIRS_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Găsește cele 2 perechi de cărți la fel.', en: 'Find the 2 pairs of cards the same.' } });
    expect(PAIRS_LEVELS.find((l) => l.id === 'u2-3')!.goal).toEqual({ ro: 'Găsește cele 6 perechi de cărți la fel. Ai 16 încercări.', en: 'Find the 6 pairs of cards the same. You have 16 tries.' });
    expect(PAIRS_LEVELS.find((l) => l.id === 'u3-5')!.goal).toEqual({ ro: 'Potrivește 6 prieteni cu lucrul fiecăruia. Ai un minut și jumătate.', en: 'Match 6 friends with what is theirs. You have one and a half minutes.' });
    expect(PAIRS_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(PAIRS_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(PAIRS_LAYOUT.flatMap((u) => u.levels)).toEqual(PAIRS_LEVELS.map((l) => l.id));
    expect(pairsModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(pairsModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    // the whole cast stands along the path
    expect(new Set(pairsModule.units.flatMap((u) => u.friends.map((f) => f.who))).size).toBe(6);
  });
});
