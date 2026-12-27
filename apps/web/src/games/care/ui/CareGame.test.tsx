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
    // (the line's whole text: a little word tied on by a hyphen stands in a span of its own, kit/whole.tsx)
    expect(screen.getByText((_, e) => !!e?.matches('li > span') && e.textContent === 'Fă-ți prietenul curat: 3 pete.')).toBeInTheDocument();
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
    expect(screen.getByText('After the bath, give what the little cloud shows.')).toBeInTheDocument();
    expect(screen.getByText(/^The sun sets in \d+ seconds\. The bath goes on\.$/)).toBeInTheDocument();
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

/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 8; i++) act(() => { vi.advanceTimersByTime(400); }); };
const boardLabel = () => screen.getByRole('img', { name: /^(Baia|Bath Time)/ }).getAttribute('aria-label') ?? '';

describe('a bath played through', () => {
  test('with the bot at the tub a level is washed, fed and won, and the result says so', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<CareGame mode="adventure" levelId="u1-7" locale="en" onExit={() => {}} onFinish={onFinish} onNext={() => {}} autopilot seed={5} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 120 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-7', won: true, stars: 3, foodEaten: 1, xp: 25 });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Level complete!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next level' })).toBeInTheDocument();
    expect(boardLabel()).toMatch(/ is clean and full\. Score \d+\.$/);
    vi.useRealTimers();
  });

  test('the keys alone do a whole bath: digits take the tool, Space kept down works from spot to spot, the arrows and Enter serve supper', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<CareGame mode="adventure" levelId="u2-1" locale="ro" onExit={() => {}} onFinish={onFinish} seed={8} />);
    expect(boardLabel()).toMatch(/Au rămas 4 pete\. În mână: buretele\. Scor 0\.$/);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    // the friend comes in; its arrival is said, and a line is said at most every few seconds
    act(() => { vi.advanceTimersByTime(4000); });
    const hold = (ms: number) => {
      fireEvent.keyDown(window, { key: ' ' });
      for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); });
      fireEvent.keyUp(window, { key: ' ' });
      act(() => { vi.advanceTimersByTime(1200); });
    };
    // a tool that fits nothing, tried on the friend: said, and nothing lost
    fireEvent.keyDown(window, { key: '3' });
    act(() => { vi.advanceTimersByTime(4000); });
    expect(screen.getByText('Ai luat prosopul.')).toBeInTheDocument();
    expect(boardLabel()).toMatch(/Au rămas 4 pete\. În mână: prosopul\. Scor 0\.$/);
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyUp(window, { key: 'Enter' });
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByText('Nu cu asta. Aici îți trebuie buretele.')).toBeInTheDocument();
    expect(boardLabel()).toMatch(/Au rămas 4 pete\. În mână: prosopul\. Scor 0\.$/);
    // the sponge, the water, the towel
    fireEvent.keyDown(window, { key: '1' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    hold(7000);
    expect(boardLabel()).toMatch(/În mână: buretele\. Scor [1-9]\d*\.$/);
    fireEvent.keyDown(window, { key: '2' });
    hold(7000);
    fireEvent.keyDown(window, { key: '3' });
    hold(7000);
    expect(boardLabel()).toMatch(/ e curată? și vrea (un|o) /);
    // supper: one of the two treats is the one asked for
    fireEvent.keyDown(window, { key: 'Enter' });
    act(() => { vi.advanceTimersByTime(1500); });
    if (!/sătulă?\./.test(boardLabel())) {
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      fireEvent.keyDown(window, { key: 'Enter' });
    }
    for (let i = 0; i < 40 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0]![0];
    expect(outcome).toMatchObject({ mode: 'adventure', levelId: 'u2-1', won: true, foodEaten: 1 });
    // one wrong tool, and perhaps one wrong treat: two stars at least, and never a lost level
    expect(outcome.stars).toBeGreaterThanOrEqual(2);
    vi.useRealTimers();
  });

  test('a gamepad is read, and a finger on a board with no picture does no harm', () => {
    vi.useFakeTimers();
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    const press = (i: number, on: boolean) => { pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    const onFinish = vi.fn();
    render(<CareGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={onFinish} seed={2} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    act(() => { vi.advanceTimersByTime(1200); });
    // B goes round the tray (one tool here), the cross moves the ring, A kept down washes
    press(1, true); act(() => { vi.advanceTimersByTime(100); }); press(1, false);
    press(15, true); act(() => { vi.advanceTimersByTime(100); }); press(15, false);
    press(0, true);
    for (let i = 0; i < 60 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    press(0, false);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: true, stars: 3, levelId: 'u1-1' });
    // jsdom draws nothing, so there is nothing under a finger: the presses are let be
    const board = screen.getByRole('img', { name: /^Bath Time/ }).parentElement!;
    for (const el of [board, ...Array.from(board.querySelectorAll('div'))]) {
      fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', clientX: 100, clientY: 300 });
      fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: 120, clientY: 310 });
      fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', clientX: 120, clientY: 310 });
    }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined });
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
    // said as it is: a level that stops at the foam or asks for no treat leaves nobody „curat și sătul”
    expect((['foam', 'rinsed', 'clean'] as const).map((how) => ro.friendDone('mimi', true, how))).toEqual(['Mimi e numai spumă.', 'Mimi e clătită.', 'Mimi e curată.']);
    expect((['foam', 'rinsed', 'clean'] as const).map((how) => en.friendDone('tup', true, how))).toEqual(['Țup is all foamy.', 'Țup is rinsed.', 'Țup is clean.']);
    expect(ro.boardLabel({ who: 'oac', left: 1, tool: 'towel', wants: null, friend: 1, friends: 1, score: 0, glad: false, paused: false })).toBe('Baia. Oac. A rămas o pată. În mână: prosopul. Scor 0.');
    expect(ro.arrives('oac', 2, false)).toBe('Vine Oac, cu două pete.');
    expect(ro.friendDone('ilinca', true)).toBe('Ilinca e curată și sătulă.');
    expect(ro.friendDone('martinel', false)).toBe('Martinel e curat și sătul. Vine următorul prieten.');
    expect(ro.asks('mimi', 'apple')).toBe('Mimi e curată și îi e foame: vrea un măr.');
    expect(ro.needs('shower')).toBe('Nu cu asta. Aici îți trebuie stropitoarea.');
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
    expect(ro.combo(3)).toBe('Combo ×3');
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
