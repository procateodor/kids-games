import { act, fireEvent, render, screen } from '@testing-library/react';
import { useSettings } from '@/platform/settings/settingsStore';
import { randInt } from '../../kit/rng';
import { stage } from '../../kit/stage';
import { botPress } from '../engine/bot';
import { configFromLevel } from '../engine/config';
import { board, createGame, judgeNow, press } from '../engine/game';
import { levelById } from '../engine/levels';
import { carried } from '../engine/solver';
import type { Move } from '../engine/types';
import { SORT_LAYOUT, SORT_LEVELS, sortModule } from '../index';
import { SortGame } from './SortGame';

// jsdom has no 2D canvas and no box sizes: the stage's canvas stays blank, and the board is given a size by hand below
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  // the board's box: 800 × 600, so the baskets are laid out
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return 800; } });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get() { return 600; } });
  // jsdom has no ResizeObserver
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
});

/** Through the start panel and the 3-2-1. */
function start() {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  // a step of the 3-2-1 at a time: each is set up by the one before once React has drawn it
  for (let i = 0; i < 6; i++) act(() => { vi.advanceTimersByTime(600); });
}

const baskets = () => screen.getAllByRole('button', { name: /^(Ridicat\. |Lifted\. )?(Coșul|Basket) \d/ });

describe('SortGame', () => {
  afterEach(() => { vi.useRealTimers(); });

  test('shows the puzzle, its goal and its star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<SortGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul coș' })).toBeInTheDocument();
    expect(screen.getByText('Umple 3 coșuri: câte patru la fel în fiecare.')).toBeInTheDocument();
    expect(screen.getByText('Umple toate coșurile')).toBeInTheDocument();
    const startKey = screen.getByRole('button', { name: 'Start' });
    expect(startKey).toHaveFocus();
    start();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  test('the bulb a friend offers has no count, glows, costs no star, and the friend then shows the move (D-275)', () => {
    vi.useFakeTimers();
    render(<SortGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    start();
    const three = () => document.querySelector('[data-target="3"]')!.getAttribute('data-left');
    const before = three();
    const show = vi.fn();
    Object.assign(stage, { step: 3, show });
    try {
      act(() => { vi.advanceTimersByTime(600); });
      const bulb = screen.getByRole('button', { name: 'Arată o mutare bună, pe gratis' });
      expect(bulb.textContent).not.toMatch(/\d/);
      fireEvent.click(bulb);
      act(() => { vi.advanceTimersByTime(600); });
      expect(show).toHaveBeenCalledTimes(1);
      expect(three()).toBe(before);
    } finally { Object.assign(stage, { step: 0, show: null }); }
    act(() => { vi.advanceTimersByTime(600); });
    expect(screen.getByRole('button', { name: /^Arată o mutare bună, mai ai/ })).toBeInTheDocument();
  });

  test('a level lost before begins with more moves, and says so', () => {
    vi.useFakeTimers();
    const first = render(<SortGame mode="adventure" levelId="u2-2" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    const left = () => Number(/Mutări rămase: (\d+)/.exec(screen.getByRole('img', { name: /^Coșurile\./ }).getAttribute('aria-label')!)![1]);
    const plain = left();
    first.unmount();
    render(<SortGame mode="adventure" levelId="u2-2" locale="ro" help={2} onExit={() => {}} onFinish={() => {}} />);
    expect(left()).toBe(plain + 10);
    start();
    expect(screen.getAllByText('Ai 10 mutări în plus!').length).toBeGreaterThan(0);
  });

  test('the bar shows what can still be won: the moves left for the stars, one fewer with each, and none for three once the bulb is used', () => {
    vi.useFakeTimers();
    render(<SortGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    start();
    const targets = () => [...document.querySelectorAll('[data-target]')].map((el) => [el.getAttribute('data-target'), el.getAttribute('data-left')]);
    const [three, two] = targets().map(([, left]) => Number(left)) as [number, number];
    expect(three).toBeLessThanOrEqual(two);
    expect(screen.getByRole('img', { name: `3 stele: încă ${three} mutări, fără indiciu` })).toBeInTheDocument();
    expect(document.querySelector('[data-target]')!.parentElement!.textContent).not.toMatch(/[≤≥<>]/);
    fireEvent.keyDown(window, { key: 'Enter' });
    for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(targets()).toEqual([['3', String(three - 1)], ['2', String(two - 1)]]);
    fireEvent.keyDown(window, { key: 'h' });
    // (the way is looked for in a task of its own)
    act(() => { vi.advanceTimersByTime(1500); });
    expect(targets()).toEqual([['3', 'none'], ['2', String(two - 1)]]);
    expect(screen.getByRole('img', { name: '3 stele: data viitoare' })).toBeInTheDocument();
  });

  test('every basket says what it holds from the top down; a press lifts at once, a second puts back, and the board says so', () => {
    vi.useFakeTimers();
    render(<SortGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Coșurile\. 5 coșuri, 0 gata\. Mutări făcute: 0\./ })).toBeInTheDocument();
    expect(baskets()).toHaveLength(5);
    expect(baskets()[0]!.getAttribute('aria-label')).toMatch(/^Coșul 1, de sus în jos: \S/);
    expect(baskets()[4]).toHaveAccessibleName('Coșul 5: gol.');
    start();
    fireEvent.pointerDown(baskets()[0]!, { pointerId: 1, button: 0, pointerType: 'mouse' });
    expect(baskets()[0]).toHaveAttribute('aria-pressed', 'true');
    expect(baskets()[0]!.getAttribute('aria-label')).toMatch(/^Ridicat\. /);
    fireEvent.pointerUp(baskets()[0]!, { pointerId: 1, button: 0, pointerType: 'mouse' });
    // a second press on the same basket puts it back, when it lifts: until then it may be the start of a drag
    fireEvent.pointerDown(baskets()[0]!, { pointerId: 1, button: 0, pointerType: 'mouse' });
    expect(baskets()[0]).toHaveAttribute('aria-pressed', 'true');
    fireEvent.pointerUp(baskets()[0]!, { pointerId: 1, button: 0, pointerType: 'mouse' });
    expect(baskets()[0]).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Pus la loc.')).toBeInTheDocument();
  });

  test('plays from the keyboard: arrows pick, Enter lifts and puts down, U takes back', () => {
    vi.useFakeTimers();
    render(<SortGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    start();
    // basket 1 onto the empty basket 4
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(baskets()[0]).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(baskets()[3]).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(baskets()[3]!.getAttribute('aria-label')).toMatch(/^Basket 4, from the top down: \S/);
    expect(screen.getByRole('img', { name: /Moves made: 1\./ })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'u' });
    expect(baskets()[3]).toHaveAccessibleName('Basket 4: empty.');
    expect(screen.getByText(/^Move taken back\. 4 undos left\./)).toBeInTheDocument();
  });

  test('a thing that changes its basket is the same drawing all the way: it never leaves the page and grows into sight again', () => {
    vi.useFakeTimers();
    render(<SortGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    start();
    const things = () => [...document.querySelectorAll('[data-thing]')];
    const before = things();
    expect(before).toHaveLength(12);
    const press = (i: number) => { fireEvent.pointerDown(baskets()[i]!, { pointerId: 1, button: 0, pointerType: 'touch' }); fireEvent.pointerUp(baskets()[i]!, { pointerId: 1, button: 0, pointerType: 'touch' }); };
    press(0); press(3);
    expect(screen.getByRole('img', { name: /Moves made: 1\./ })).toBeInTheDocument();
    expect(things().every((el, i) => el === before[i])).toBe(true);
  });

  test.each([['with motion', false], ['with reduced motion', true]] as const)('a basket shows that it is done when its last thing is in it, not when that thing sets out (%s)', (_, still) => {
    vi.useFakeTimers();
    act(() => { useSettings.setState({ reducedMotion: still ? 'on' : 'off' }); });
    render(<SortGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    start();
    const g = createGame(configFromLevel(levelById('u1-1')!));
    const done = () => document.querySelectorAll<HTMLElement>('[data-done]');
    while (!done().length) {
      const b = botPress(g)!;
      press(g, b);
      fireEvent.pointerDown(baskets()[b]!, { pointerId: 1, button: 0, pointerType: 'touch' });
      fireEvent.pointerUp(baskets()[b]!, { pointerId: 1, button: 0, pointerType: 'touch' });
    }
    const after = parseFloat(done()[0]!.querySelector<HTMLElement>('span')!.style.getPropertyValue('--after'));
    if (still) expect(after).toBe(0); else expect(after).toBeGreaterThan(0.18);
    act(() => { useSettings.setState({ reducedMotion: 'system' }); });
  });

  test('a run dragged over another basket shows which one would take it, and dropping it there is the move', () => {
    vi.useFakeTimers();
    render(<SortGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    start();
    const middle = (i: number) => { const st = baskets()[i]!.style; return { clientX: parseFloat(st.left) + parseFloat(st.width) / 2, clientY: parseFloat(st.top) + parseFloat(st.height) / 2 }; };
    const under = () => baskets().findIndex((b) => b.querySelector('[data-under]'));
    const finger = { pointerId: 1, button: 0, pointerType: 'touch', isPrimary: true };
    fireEvent.pointerDown(baskets()[0]!, { ...finger, ...middle(0) });
    expect(under()).toBe(-1);
    fireEvent.pointerMove(baskets()[0]!, { ...finger, ...middle(3) });
    expect(under()).toBe(3);
    fireEvent.pointerMove(baskets()[0]!, { ...finger, ...middle(0) });
    expect(under()).toBe(-1);
    fireEvent.pointerMove(baskets()[0]!, { ...finger, ...middle(3) });
    fireEvent.pointerUp(baskets()[0]!, { ...finger, ...middle(3) });
    expect(under()).toBe(-1);
    expect(baskets()[3]!.getAttribute('aria-label')).toMatch(/^Basket 4, from the top down: \S/);
  });

  test('the bot sorts a puzzle through the same presses, and the result shows', () => {
    vi.useFakeTimers();
    let now = 0;
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => window.setTimeout(() => cb((now += 16.7)), 16) as unknown as number);
    const onFinish = vi.fn();
    render(<SortGame mode="adventure" levelId="u1-1" locale="en" autopilot onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    start();
    act(() => { vi.advanceTimersByTime(20_000); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    expect(screen.getByRole('dialog', { name: /Level complete!/ })).toBeInTheDocument();
    raf.mockRestore();
  });

  /** The presses of a game played at random until its moves are spent (the first seed that does not get stuck before). */
  const wasted = (levelId: string): number[] => {
    for (let seed = 1; ; seed++) {
      const g = createGame(configFromLevel(levelById(levelId)!));
      const r = { rng: seed };
      const made: number[] = [];
      while (g.status === 'playing') {
        const b = board(g);
        const options = b.flatMap((_, from) => b.flatMap((__, to) => (carried(b, from, to) ? [[from, to] as const] : [])));
        if (!options.length) break;
        for (const basket of options[randInt(r, options.length)]!) { press(g, basket); made.push(basket); }
      }
      if (g.status === 'lost') return made;
    }
  };
  // between the frames, as a finger does: the bot plays inside the loop, which sees the end by itself
  test.each([['won', 'u1-1'], ['lost', 'u2-2']] as const)('the player’s own last press ends the run too (%s), and its result shows', (status, levelId) => {
    vi.useFakeTimers();
    let now = 0;
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => window.setTimeout(() => cb((now += 16.7)), 16) as unknown as number);
    const onFinish = vi.fn();
    render(<SortGame mode="adventure" levelId={levelId} locale="en" onExit={() => {}} onFinish={onFinish} onNext={() => {}} />);
    start();
    const g = createGame(configFromLevel(levelById(levelId)!));
    const waste = status === 'lost' ? wasted(levelId) : [];
    while (g.status === 'playing') {
      const b = waste.shift() ?? botPress(g)!;
      press(g, b);
      fireEvent.pointerDown(baskets()[b]!, { pointerId: 1, button: 0, pointerType: 'touch' });
      fireEvent.pointerUp(baskets()[b]!, { pointerId: 1, button: 0, pointerType: 'touch' });
      act(() => { vi.advanceTimersByTime(50); });
    }
    expect(g.status).toBe(status);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ levelId, won: status === 'won' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    raf.mockRestore();
  });

  test('a board played into a dead end is said kindly, the undo key becomes the way back past the undos’ count, and it brings the board back (D-171)', () => {
    vi.useFakeTimers();
    let now = 0;
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => window.setTimeout(() => cb((now += 16.7)), 16) as unknown as number);
    // the moves of a random game on the level's own deal that end where it can no longer be sorted
    const way: Move[] = [];
    for (let seed = 1; !way.length; seed++) {
      const g = createGame(configFromLevel(levelById('u2-1')!));
      const r = { rng: seed };
      const made: Move[] = [];
      for (let i = 0; i < 30 && g.status === 'playing'; i++) {
        const b = board(g);
        const options: Move[] = [];
        for (let from = 0; from < b.length; from++) for (let to = 0; to < b.length; to++) if (carried(b, from, to)) options.push({ from, to });
        if (!options.length) break;
        const m = options[randInt(r, options.length)]!;
        press(g, m.from); press(g, m.to);
        made.push(m);
        judgeNow(g);
        if (g.verdict === 'dead') { way.push(...made); break; }
      }
    }
    render(<SortGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    start();
    const down = (el: HTMLElement) => fireEvent.pointerDown(el, { pointerId: 1, button: 0, pointerType: 'mouse' });
    for (const m of way) {
      down(baskets()[m.from]!);
      down(baskets()[m.to]!);
      // the things land, and the board is judged on a quiet frame
      act(() => { vi.advanceTimersByTime(1500); });
    }
    const back = screen.getByRole('button', { name: 'Back on the right track' });
    expect(back).not.toHaveAttribute('aria-disabled');
    expect(screen.getByText(/The turned arrow takes you back to the right track\./)).toBeInTheDocument();
    down(back);
    expect(screen.getByText(/taken back\. You can do it from here!/)).toBeInTheDocument();
    // the undos were not spent: the key is the undo again, with all five
    expect(screen.getByRole('button', { name: 'Take a move back, 5 left' })).toBeInTheDocument();
    raf.mockRestore();
  });

  test('endless shows the difficulty, how a run ends and the best score; English works', () => {
    render(<SortGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText(/The game ends when the time or the moves run out\./)).toBeInTheDocument();
    // turbo: four kinds and one spare basket
    expect(baskets()).toHaveLength(5);
  });
});

describe('what the registry is handed', () => {
  test('24 puzzles in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(SORT_LEVELS).toHaveLength(24);
    expect(SORT_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Umple 3 coșuri: câte patru la fel în fiecare.', en: 'Fill 3 baskets: four of a kind in each.' } });
    expect(SORT_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(SORT_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(SORT_LAYOUT.flatMap((u) => u.levels)).toEqual(SORT_LEVELS.map((l) => l.id));
    expect(sortModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(sortModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
