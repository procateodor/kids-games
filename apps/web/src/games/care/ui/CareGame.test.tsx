import { act, fireEvent, render, screen } from '@testing-library/react';
import { CARE_GAME_ID, CARE_LAYOUT, CARE_LEVELS, careModule } from '../index';
import { LOOKS } from '../looks';
import { STRINGS } from '../strings';
import { CareGame } from './CareGame';

// jsdom has no 2D canvas: the wash place stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('CareGame', () => {
  test('shows the bath, its goal, its tip and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<CareGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} seed={3} />);
    expect(screen.getByRole('dialog', { name: 'Buretele' })).toBeInTheDocument();
    expect(screen.getByText('Fă-ți prietenul curat: 3 pete.')).toBeInTheDocument();
    expect(screen.getByText(/Freacă petele de noroi cu buretele/)).toBeInTheDocument();
    expect(screen.getByText('Fă 60 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Cel mult 2 alegeri greșite')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Baia. Țup. Au rămas 3 pete. În mână: buretele. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space and Enter work the tool here, the digits pick one and the arrows move the ring: none of them pauses
    for (const key of [' ', 'Enter', '1', '2', 'ArrowLeft', 'ArrowUp', 'd', 's']) fireEvent.keyDown(window, { key });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyUp(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Baia, în pauză\. Țup\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a bath with several friends, treats and a sun says so, in English too', () => {
    render(<CareGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Big Evening' })).toBeInTheDocument();
    expect(screen.getByText('Look after 4 friends: 27 spots in all.')).toBeInTheDocument();
    expect(screen.getByText('After the bath, give what they wish for: the little cloud shows it.')).toBeInTheDocument();
    expect(screen.getByText(/^The sun sets in \d+ seconds\. Nothing is lost/)).toBeInTheDocument();
    expect(screen.getByText('Finish before the sun sets')).toBeInTheDocument();
    expect(screen.getByText('2 wrong picks at most')).toBeInTheDocument();
    expect(screen.queryByText(/^Score \d+ points$/)).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Bath Time\. Friend 1 of 4: \S+\. \d spots left\. In hand: the sponge\. Score 0\.$/ })).toBeInTheDocument();
  });

  test('the wash places open with stars; the first is chosen', () => {
    render(<CareGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'The wash place' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Wooden Tub' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'The Blue Tiles. Opens at 24 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
    expect(LOOKS.map((l) => l.stars)).toEqual([0, 24, 72, 132]);
    expect(LOOKS.at(-1)!.stars).toBeLessThanOrEqual(CARE_LEVELS.length * 3);
  });

  test('an unknown bath falls back to the first, and a pause from the bar works with the mouse', () => {
    vi.useFakeTimers();
    render(<CareGame mode="adventure" levelId="nope" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Sponge' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3200); });
    // the bar's two keys both pause (the one that leaves asks first)
    fireEvent.click(screen.getAllByRole('button', { name: 'Pause' }).at(-1)!);
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe('Bath Time’s words', () => {
  test('count in both languages, and name every tool, friend and treat', () => {
    const { ro, en } = STRINGS;
    expect(ro.goalSpots(1)).toBe('Fă-ți prietenul curat: 1 pată.');
    expect(ro.goalFriends(5, 34)).toBe('Ai grijă de 5 prieteni: 34 de pete cu totul.');
    expect(en.goalFriends(2, 1)).toBe('Look after 2 friends: 1 spot in all.');
    expect(ro.sun(70)).toContain('70 de secunde');
    expect(ro.starScore(120)).toBe('Fă 120 de puncte');
    expect([ro.starMisses(0), ro.starMisses(1), ro.starMisses(2)]).toEqual(['Nicio alegere greșită', 'Cel mult o alegere greșită', 'Cel mult 2 alegeri greșite']);
    expect([en.starMisses(0), en.starMisses(1), en.starMisses(3)]).toEqual(['No wrong pick', 'One wrong pick at most', '3 wrong picks at most']);
    expect(ro.arrives('martinel', 7, false)).toBe('Vine Martinel, cu 7 pete.');
    expect(en.arrives('oac', 8, true)).toBe('The puddle party! Here comes Oac, with 8 spots.');
    expect(ro.revealed(1)).toBe('Apa a scos la iveală încă o pată.');
    expect(en.revealed(2)).toBe('The water showed 2 more spots.');
    expect(ro.asks('tup', 'berry')).toBe('Țup e curat și îi e foame: vrea o căpșună.');
    expect(en.asksNext('acorn')).toBe('Thank you! Now an acorn.');
    expect(ro.refuses('apple')).toBe('Nu asta. Vrea un măr.');
    expect(en.friendDone('mimi', false)).toBe('Mimi is clean and full. The next friend is coming.');
    expect(ro.friendDone('ilinca', true)).toBe('Ilinca e curat și sătul.');
    expect(ro.needs('shower')).toBe('Nu cu asta. Aici e nevoie de: stropitoarea.');
    expect(en.isFor('towel')).toBe('The towel is for drops.');
    expect(ro.took('brush')).toBe('Ai luat peria.');
    expect(en.nowTake('towel')).toBe('Next: the towel.');
    // what is shouted beside the bar is a word or two: a phone held sideways has room for no more
    for (const t of [ro, en]) {
      const shouts = [t.short.party, t.short.clean, t.short.more, t.short.golden, t.short.sunset, ...(['sponge', 'shower', 'towel', 'brush'] as const).map((tool) => t.short.take(tool))];
      for (const text of shouts) {
        expect(text.split(' ').length).toBeLessThanOrEqual(3);
        expect(text.length).toBeLessThanOrEqual(16);
      }
    }
    expect(en.short.take('shower')).toBe('Watering can');
    expect(ro.short.take('sponge')).toBe('Buretele');
    expect(ro.boardLabel({ who: 'oac', left: 0, tool: 'towel', wants: 'carrot', friend: 2, friends: 3, score: 150, glad: false, paused: false }))
      .toBe('Baia. Prietenul 2 din 3: Oac e curat și vrea un morcov. Scor 150.');
    expect(en.boardLabel({ who: 'oac', left: 0, tool: 'towel', wants: null, friend: 1, friends: 1, score: 150, glad: true, paused: true }))
      .toBe('Bath Time, paused. Oac is clean and full. Score 150.');
    expect(ro.combo(3)).toBe('Combo x3');
  });
});

describe('Bath Time for the registry', () => {
  test('lists 64 baths in eight units of eight, each with its goal in both languages', () => {
    expect(CARE_GAME_ID).toBe('baia');
    expect(CARE_LEVELS).toHaveLength(64);
    expect(CARE_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8, 8, 8, 8, 8, 8]);
    expect(CARE_LAYOUT.map((u) => u.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `unit-${n}`));
    expect(CARE_LAYOUT.flatMap((u) => u.levels)).toEqual(CARE_LEVELS.map((l) => l.id));
    expect(CARE_LEVELS[0]!.goal).toEqual({ ro: 'Fă-ți prietenul curat: 3 pete.', en: 'Get your friend clean: 3 spots.' });
    expect(CARE_LEVELS[63]!.goal.en).toMatch(/^Look after \d friends: \d+ spots in all\.$/);
    expect(CARE_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `u${n}-8`));
  });

  test('is a game of levels only, and a gentle one', () => {
    expect(careModule.endless).toBeUndefined();
    expect(careModule.gentle).toBe(true);
    expect(careModule.Game).toBe(CareGame);
    expect(careModule.units).toHaveLength(8);
    const tones = careModule.units.map((u) => u.tone);
    for (const tone of tones) expect(['brand', 'green', 'blue', 'gold', 'purple', 'streak']).toContain(tone);
    for (let i = 1; i < tones.length; i++) expect(tones[i]).not.toBe(tones[i - 1]);
    for (const u of careModule.units) {
      expect(u.friends).toHaveLength(2);
      expect(u.friends[0].who).not.toBe(u.friends[1].who);
    }
  });
});
