import { DuelTurn, type Half } from '../../kit/duel';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MOLES_GAME_ID, MOLES_LAYOUT, MOLES_LEVELS, molesModule } from '../index';
import { MOLES_LEVEL_COUNT } from '../count';
import { STRINGS } from '../strings';
import { MolesGame } from './MolesGame';
import { PRINT_STEPS } from '../render/renderer';
import { MolesSound } from './sound';

// jsdom has no 2D canvas: the garden stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
afterEach(() => { vi.useRealTimers(); });

describe('MolesGame', () => {
  test('shows the round, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<MolesGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Prima cârtiță' })).toBeInTheDocument();
    expect(screen.getByText('Gâdilă 6 cârtițe.')).toBeInTheDocument();
    expect(screen.getByText('Ai 40 de secunde.')).toBeInTheDocument();
    expect(screen.getByText('Fă 140 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Pierde cel mult un morcov')).toBeInTheDocument();
    // no friends come to the first rounds, so their rule is not said yet
    expect(screen.queryByText(/Nu atinge prietenii:/)).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Grădina: 4 vizuini, 2 pe 2. Nimic afară. 5 morcovi. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space is a tap on the burrow under the cursor here, so it does not pause; Escape does
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'q' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Grădina, în pauză: 4 vizuini/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  test('a round with friends says their rule and counts them among the mistakes; a boss is named', () => {
    render(<MolesGame mode="adventure" levelId="u2-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Garden Party' })).toBeInTheDocument();
    expect(screen.getByText('Tickle 24 moles.')).toBeInTheDocument();
    expect(screen.getByText('Do not tap the friends: at the third, the round stops.')).toBeInTheDocument();
    expect(screen.getByText('One mistake at most (a carrot taken or a friend tapped)')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'The garden: 9 burrows, 3 by 3. Nothing out. 5 carrots. Score 0.' })).toBeInTheDocument();
  });

  test('says each goal in its own words', () => {
    const { unmount } = render(<MolesGame mode="adventure" levelId="u1-4" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('Keep at least 3 carrots to the end.')).toBeInTheDocument();
    unmount();
    render(<MolesGame mode="adventure" levelId="u2-7" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('Gâdilă 5 cârtițe de aur.')).toBeInTheDocument();
    expect(screen.getByText('Cel mult o greșeală (morcov luat sau prieten atins)')).toBeInTheDocument();
  });

  test('endless shows the difficulty and the best score; the looks open with stars', () => {
    render(<MolesGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Twelve burrows, quick moles and only four carrots.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'The garden: 12 burrows, 4 by 3. Nothing out. 4 carrots. Score 0.' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'What the moles wear' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Just as They Are' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Straw Hat. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('radio', { name: 'Sunglasses. Opens at 54 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('on a phone held on its side the bar keeps to the round: no hearts chip there', () => {
    const { unmount } = render(<MolesGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} hearts={4} />);
    expect(screen.getByLabelText('4 hearts')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toBeInTheDocument();
    unmount();
    const real = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes('max-height: 520px'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as unknown as typeof window.matchMedia;
    try {
      render(<MolesGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} hearts={4} />);
      expect(screen.queryByLabelText('4 hearts')).not.toBeInTheDocument();
      // the clock, the carrots and the progress stay
      expect(screen.getByRole('timer')).toBeInTheDocument();
      expect(screen.getByLabelText('5 carrots')).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    } finally { window.matchMedia = real; }
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<MolesGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
  });
});

describe('a round played with the keyboard', () => {
  /** Plays u1-1 to its end: whenever a mole is announced at a burrow, `press` is given the burrow's number. */
  function playRound(press: (burrow: number) => void) {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<MolesGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={onFinish} hearts={4} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const said = new Set<string>();
    for (let i = 0; i < 520 && onFinish.mock.calls.length === 0; i++) {
      act(() => { vi.advanceTimersByTime(100); });
      const words = document.querySelector('[aria-live]')?.textContent ?? '';
      if (words) said.add(words);
      const at = /^(?:Again: )?Mole at burrow (\d)$/.exec(words);
      if (at) press(Number(at[1]));
    }
    // the result panel comes a moment after the last step
    act(() => { vi.advanceTimersByTime(3000); });
    return { onFinish, said };
  }

  test('each burrow’s letter tickles the mole in it: the round is won, and what happened was said', () => {
    const { onFinish, said } = playRound((n) => fireEvent.keyDown(window, { key: 'qwas'[n - 1]! }));
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0]![0];
    expect(outcome).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true });
    expect(outcome.foodEaten).toBeGreaterThanOrEqual(6);
    expect(outcome.stars).toBeGreaterThanOrEqual(2);
    expect([...said].some((w) => /^Mole at burrow [1-4]$/.test(w))).toBe(true);
    expect(said.has('Goal reached! Keep going!')).toBe(true);
    // the same burrow twice in a row is said in other words, so that it is read again
    expect([...said].some((w) => /^Again: Mole at burrow [1-4]$/.test(w))).toBe(true);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('so do the digits, and the arrows with Space; a key held down taps once', () => {
    const digits = playRound((n) => fireEvent.keyDown(window, { key: String(n) }));
    expect(digits.onFinish.mock.calls[0]![0]).toMatchObject({ won: true });
    cleanup();
    const arrows = playRound((n) => {
      for (const key of ['ArrowLeft', 'ArrowUp', ...(n % 2 === 0 ? ['ArrowRight'] : []), ...(n > 2 ? ['ArrowDown'] : []), ' ']) fireEvent.keyDown(window, { key });
    });
    expect(arrows.onFinish.mock.calls[0]![0]).toMatchObject({ won: true });
    cleanup();
    // a key that only repeats (held down since before the mole came) tickles nothing: the carrots go
    const held = playRound((n) => fireEvent.keyDown(window, { key: 'qwas'[n - 1]!, repeat: true }));
    expect(held.onFinish.mock.calls[0]![0]).toMatchObject({ won: false, stars: 0, cause: 'carrots' });
    expect(held.said.has('A carrot taken! Only one left.')).toBe(true);
    expect(screen.getByText('The moles took the carrots')).toBeInTheDocument();
  });
});

describe('the ball of laughter (D-284)', () => {
  test('the start card shows how it is made and what it does, only where it is', () => {
    const { unmount } = render(<MolesGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.queryByRole('region', { name: 'Râsul se molipsește!' })).not.toBeInTheDocument();
    unmount();
    render(<MolesGame mode="adventure" levelId="u2-3" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Gâdilă două cârtițe una după alta/ })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Atinge ghemul din roabă/ })).toBeInTheDocument();
    // (the level that first has it shows it on the short card too: screens/Play/first.css)
    const lesson = () => screen.getByRole('region', { name: 'Râsul se molipsește!' }).hasAttribute('data-lesson');
    expect(lesson()).toBe(true);
    cleanup();
    render(<MolesGame mode="adventure" levelId="u2-4" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(lesson()).toBe(false);
    cleanup();
    // where the number is not new, the card is as it was, and the pause shows it
    vi.useFakeTimers();
    render(<MolesGame mode="adventure" levelId="u2-5" locale="ro" onExit={() => {}} onFinish={() => {}} hearts={4} />);
    expect(screen.queryByRole('img', { name: /^Atinge ghemul/ })).not.toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Ce poartă cârtițele' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3000); });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toContainElement(screen.getByRole('img', { name: /^Atinge ghemul/ }));
  });

  /** u2-3 with a letter pressed for every mole said, until a ball waits. */
  const withBall = (then: (label: () => string) => void) => {
    vi.useFakeTimers();
    render(<MolesGame mode="adventure" levelId="u2-3" locale="en" onExit={() => {}} onFinish={() => {}} hearts={4} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const label = () => screen.getByRole('img', { name: /^The garden/ }).getAttribute('aria-label')!;
    for (let i = 0; i < 400 && !/giggle ball/.test(label()); i++) {
      act(() => { vi.advanceTimersByTime(100); });
      for (const m of label().matchAll(/[Mm]ole at burrow (\d)/g)) fireEvent.keyDown(window, { key: 'qweasdzxc'[Number(m[1]) - 1]! });
    }
    expect(label()).toContain('1 giggle ball in the barrow.');
    then(label);
  };
  test('is told with its key, waits, and goes at B', () => {
    withBall((label) => {
      expect(screen.getByText('A giggle ball! Press B!')).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'b', repeat: true });
      act(() => { vi.advanceTimersByTime(1500); });
      expect(label()).toContain('giggle ball');
      fireEvent.keyDown(window, { key: 'b' });
      act(() => { vi.advanceTimersByTime(1500); });
      expect(label()).not.toContain('giggle ball');
    });
  });
});

describe('the Moles’ words', () => {
  test('say what is out of which burrow, in both languages', () => {
    expect(STRINGS.ro.upAt('mole', 3)).toBe('Cârtiță la vizuina 3');
    expect(STRINGS.en.upAt('mole', 3)).toBe('Mole at burrow 3');
    expect(STRINGS.ro.upAt('friend', 5)).toBe('Prieten la vizuina 5: nu atinge');
    expect(STRINGS.en.upAt('friend', 5)).toBe('Friend at burrow 5: do not tap');
    expect(STRINGS.en.upAt('scare', 12)).toBe('Gift: the scarecrow at burrow 12');
    expect(STRINGS.ro.again(STRINGS.ro.upAt('mole', 3))).toBe('Din nou: Cârtiță la vizuina 3');
    const p = { cols: 3, rows: 3, up: [{ kind: 'gold', n: 2 }, { kind: 'friend', n: 9 }] as const, carrots: 1, score: 250, paused: false };
    expect(STRINGS.ro.boardLabel(p)).toBe('Grădina: 9 vizuini, 3 pe 3. Cârtiță de aur la vizuina 2, Prieten la vizuina 9. 1 morcov. Scor 250.');
    expect(STRINGS.ro.boardLabel({ ...p, balls: 2 })).toContain('1 morcov. Două gheme de râs în roabă. Scor 250.');
    expect(STRINGS.ro.rolled(1)).toBe('Râsul s-a molipsit: 1 cârtiță!');
    expect(STRINGS.en.boardLabel(p)).toBe('The garden: 9 burrows, 3 by 3. Golden mole at burrow 2, Friend at burrow 9. 1 carrot. Score 250.');
  });

  test('count in good Romanian and English', () => {
    expect(STRINGS.ro.goal({ kind: 'count', n: 20 })).toBe('Gâdilă 20 de cârtițe.');
    expect(STRINGS.ro.goal({ kind: 'score', n: 1200 })).toBe('Fă 1.200 de puncte.');
    expect(STRINGS.en.goal({ kind: 'gold', n: 1 })).toBe('Tickle 1 golden mole.');
    expect(STRINGS.ro.stolen(1)).toContain('unul singur');
    expect(STRINGS.en.stolen(3)).toBe('A carrot taken! 3 left.');
    expect(STRINGS.ro.starMistakes(0, false)).toBe('Nu pierde niciun morcov');
    expect(STRINGS.en.starMistakes(2, true)).toBe('2 mistakes at most (carrots taken or friends tapped)');
    expect(STRINGS.en.starMistakes(2, false)).toBe('Lose 2 carrots at most');
    expect(STRINGS.ro.friendsRule(3)).toContain('al treilea');
    expect(STRINGS.en.friendsRule(7)).toContain('7th');
    expect(STRINGS.ro.oops(1, 3)).toBe('Prieteni atinși din greșeală: 1 din 3');
    expect(STRINGS.en.oopsSaid(1)).toContain('One more');
    expect(STRINGS.ro.looks.locked(12)).toBe('Se deschide la 12 stele câștigate în joc.');
    for (const loc of ['ro', 'en'] as const) {
      const t = STRINGS[loc];
      for (const cause of ['carrots', 'friends', 'time'] as const) expect(t.lost[cause].title.length * t.lost[cause].hint.length).toBeGreaterThan(0);
      for (const b of ['slow', 'double', 'chance', 'shield'] as const) expect(t.boost[b].about.length).toBeGreaterThan(0);
      expect(t.combo(3)).toBe('Combo ×3');
      expect(t.wave(2)).toMatch(/2$/);
    }
  });
});

describe('the Moles for the registry', () => {
  test('lists 24 rounds in three units, each with its goal in both languages', () => {
    expect(MOLES_GAME_ID).toBe('cartitele');
    expect(MOLES_LEVELS).toHaveLength(MOLES_LEVEL_COUNT);
    expect(MOLES_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(MOLES_LAYOUT[2]!.levels.at(-1)).toBe('u3-8');
    expect(MOLES_LEVELS[0]!.goal).toEqual({ ro: 'Gâdilă 6 cârtițe. Ai 40 de secunde.', en: 'Tickle 6 moles. You have 40 seconds.' });
    expect(MOLES_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(molesModule.units).toHaveLength(3);
    for (const u of molesModule.units) expect(u.friends).toHaveLength(2);
    expect(molesModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(molesModule.endless?.difficulties[0]!.name).toEqual({ ro: 'Liniștit', en: 'Calm' });
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(MolesSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<MolesGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    let told = false;
    for (let t = 0; t < 24_000 && !onFinish.mock.calls.length; t += 250) { act(() => { vi.advanceTimersByTime(250); }); told ||= !!screen.queryAllByText('Record nou!').length; }
    const times = record.mock.calls.length;
    record.mockRestore();
    vi.useRealTimers();
    return { told, times, over: onFinish.mock.calls.length };
  };
  test('is told as it falls, once', () => { expect(play(15)).toEqual({ told: true, times: 1, over: 0 }); });
  test('is not told in a first run, which has none to beat', () => { expect(play(0)).toEqual({ told: false, times: 0, over: 0 }); });
});

describe('two at once (kit/duel.ts)', () => {
  /** A round of this half, begun; `told`: what the other half last heard of it. */
  const round = (side: 'left' | 'right') => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const told: number[][] = [];
    let start = () => {};
    const half = {
      side, friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (into: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null,
      mine: (e: KeyboardEvent) => (side === 'left' ? /^Key[QWEASD]$|^Space$/ : /^Arrow|^Enter$|^ShiftRight$/).test(e.code), step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: <S,>(sound: S) => sound,
    } as unknown as Half;
    const how = document.body.appendChild(document.createElement('div'));
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how, bar: null, half }}><MolesGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const words = how.textContent;
    how.remove();
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    return { told, onFinish, go, words };
  };
  test.each([['left', 'KeyD', 'KeyA', 'Space', 'W, A, S, D mută cursorul, Spațiu gâdilă, E pornește ghemul de râs.'], ['right', 'ArrowRight', 'ArrowLeft', 'Enter', 'Săgețile mută cursorul, Enter gâdilă, Shift pornește ghemul de râs.']] as const)(
    'each half has its own keys for the cursor, tells which mole it has just tickled, and never ends: %s', (side, right, left, tap, said) => {
      const { told, onFinish, go, words } = round(side);
      expect(words).toContain(said);
      const key = (code: string) => fireEvent.keyDown(window, { code, key: code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code });
      const label = () => screen.getByRole('img').getAttribute('aria-label')!;
      // the cursor goes to the burrow where a mole has come out, and tickles it
      for (let i = 0; i < 40 && !/la vizuina/.test(label()); i++) go(250);
      const hole = Number(/la vizuina (\d)/.exec(label())![1]) - 1;
      const down = side === 'left' ? 'KeyS' : 'ArrowDown';
      // (the other child's keys do nothing here)
      key(side === 'left' ? 'ArrowRight' : 'KeyD');
      for (let i = 0; i < hole % 3; i++) key(right);
      key(right); if (hole % 3 < 2) key(left);
      for (let i = 0; i < Math.floor(hole / 3); i++) key(down);
      expect(told.at(-1)).toEqual([...Array(9).fill(PRINT_STEPS), 0, 0]);
      key(tap);
      go(250);
      expect(told.at(-1)![hole]).toBeLessThan(PRINT_STEPS);
      expect(told.at(-1)!.slice(0, 9).filter((n) => n < PRINT_STEPS)).toHaveLength(1);
      go(1750);
      expect(label()).toMatch(/Scor 10\.$/);
      // moles tickled one after another make a ball; its own key lets it go, and the other half is told how far it is
      const at = [hole % 3, Math.floor(hole / 3)];
      const [l, r, u, d] = side === 'left' ? ['KeyA', 'KeyD', 'KeyW', 'KeyS'] : ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
      for (let i = 0; i < 700 && !/ghem/.test(label()); i++) {
        go(250);
        const m = /[Cc]ârtiță[^,.]* la vizuina (\d)/.exec(label());
        if (!m) continue;
        const to = [(Number(m[1]) - 1) % 3, Math.floor((Number(m[1]) - 1) / 3)];
        for (; at[0]! < to[0]!; at[0]!++) key(r!); for (; at[0]! > to[0]!; at[0]!--) key(l!);
        for (; at[1]! < to[1]!; at[1]!++) key(d!); for (; at[1]! > to[1]!; at[1]!--) key(u!);
        key(tap);
      }
      expect(label()).toContain('Un ghem de râs în roabă.');
      key(side === 'left' ? 'ShiftRight' : 'KeyE');
      go(250);
      expect(told.at(-1)![9]).toBe(0);
      key(side === 'left' ? 'KeyE' : 'ShiftRight');
      go(250);
      expect(told.at(-1)![9]).toBeGreaterThan(0);
      go(60_000);
      expect(onFinish).not.toHaveBeenCalled();
      expect(told.every((n) => n.length === 11)).toBe(true);
    });
});
