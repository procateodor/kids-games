import { act, fireEvent, render, screen } from '@testing-library/react';
import { DuelTurn, type Half } from '../../kit/duel';
import { START_X } from '../engine/game';
import { HILLS_LAYOUT, HILLS_LEVELS, hillsModule } from '../index';
import { LEVELS } from '../engine/levels';
import { STRINGS } from '../strings';
import { HillsGame } from './HillsGame';

// jsdom has no 2D canvas: the land stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('HillsGame', () => {
  test('shows the drive, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<HillsGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul drum' })).toBeInTheDocument();
    expect(screen.getByText('Condu 100 de metri până la sosire.')).toBeInTheDocument();
    expect(screen.getByText('Fă 600 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Termină în cel mult 25 de secunde')).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('the land says where the car is, and pausing says so; the pedal keys are the game’s while it runs', () => {
    vi.useFakeTimers();
    render(<HillsGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Dealurile\. Mașina a mers 0 metri\. Scor 0\. Drum 0 \/ 100\./ })).toBeInTheDocument();
    // before the start the arrows are the page's own
    expect(fireEvent.keyDown(window, { key: 'ArrowRight' })).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    // from the countdown on they are the pedals (the default is prevented, so the page does not scroll)
    expect(fireEvent.keyDown(window, { key: 'ArrowRight' })).toBe(false);
    expect(fireEvent.keyDown(window, { key: 'a' })).toBe(false);
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    fireEvent.keyUp(window, { key: 'a' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('img', { name: /^Dealurile, în pauză\. Mașina a mers 0 metri\./ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('the springs are shown in pictures where they are met, also on the short card of a first start, and said in a line; before that there is nothing of them', () => {
    const { unmount } = render(<HillsGame mode="adventure" levelId="u2-3" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(document.querySelector('[data-how-springs]')).toHaveAttribute('data-lesson');
    expect(screen.getByRole('dialog')).toHaveTextContent(STRINGS.ro.spring.how);
    unmount();
    const later = render(<HillsGame mode="adventure" levelId="u2-4" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(document.querySelector('[data-how-springs]')).not.toHaveAttribute('data-lesson');
    later.unmount();
    render(<HillsGame mode="adventure" levelId="u2-2" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(document.querySelector('[data-how-springs]')).toBeNull();
    expect(screen.getByRole('dialog')).not.toHaveTextContent(STRINGS.ro.spring.how);
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<HillsGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Steep slopes, long jumps and speed arrows.')).toBeInTheDocument();
  });

  test('with help, a drive against the clock says the time it really has', () => {
    const timed = LEVELS.find((l) => l.timeLimitSec)!;
    render(<HillsGame mode="adventure" levelId={timed.id} locale="ro" help={2} onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog')).toHaveTextContent(STRINGS.ro.timeLimit(timed.timeLimitSec! + 20));
    expect(screen.getByRole('dialog')).not.toHaveTextContent(STRINGS.ro.timeLimit(timed.timeLimitSec!));
  });

  test('an unknown level is an error, not blank land', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<HillsGame mode="adventure" levelId="nope" locale="ro" onExit={() => {}} onFinish={() => {}} />)).toThrow(/unknown level/);
    quiet.mockRestore();
  });
});

describe('what the registry is handed', () => {
  test('24 drives in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(HILLS_LEVELS).toHaveLength(24);
    expect(HILLS_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Condu 100 de metri până la sosire.', en: 'Drive 100 metres to the finish.' } });
    expect(HILLS_LEVELS.find((l) => l.id === 'u1-5')!.goal).toEqual({ ro: 'Condu 150 de metri până la sosire. Ai un minut.', en: 'Drive 150 metres to the finish. You have one minute.' });
    expect(HILLS_LEVELS.find((l) => l.id === 'u2-3')!.goal.ro).toBe('Fă 6 sărituri și aterizează pe roți.');
    expect(HILLS_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(HILLS_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(HILLS_LAYOUT.flatMap((u) => u.levels)).toEqual(HILLS_LEVELS.map((l) => l.id));
    expect(hillsModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(hillsModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});

describe('one half of a screen two play on at once', () => {
  /** A round of this half, begun; `told`: what the other half last heard of it. */
  const round = (side: 'left' | 'right') => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const told: number[][] = [];
    let start = () => {};
    const half = {
      side, friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (into: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null,
      mine: (e: KeyboardEvent) => (side === 'left' ? /^Key[QWEASD]$|^Space$/ : /^Arrow|^Enter$/).test(e.code), step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: <S,>(sound: S) => sound,
    } as unknown as Half;
    const how = document.body.appendChild(document.createElement('div'));
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how, bar: null, half }}><HillsGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const words = how.textContent;
    how.remove();
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    return { told, onFinish, go, words };
  };
  test('tells where its car is over the shared land; the other child’s keys are not its pedals, and its own Space pauses nothing', () => {
    const { told, go } = round('left');
    expect(told.at(-1)).toHaveLength(4);
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    go(500);
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    go(500);
    expect(told.every((n) => Math.abs(n[0]! - START_X) < 0.1)).toBe(true);
    fireEvent.keyDown(window, { key: 'd', code: 'KeyD' });
    go(1000);
    expect(told.at(-1)![0]).toBeGreaterThan(START_X + 1);
    vi.useRealTimers();
  });
  test('whoever holds the gas for good turns over and goes on, in a steadier car', () => {
    const { told, onFinish, go } = round('right');
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    go(40_000);
    expect(onFinish).not.toHaveBeenCalled();
    // (a car that turned over every three seconds in one place came some ten metres)
    expect(told.at(-1)![0]).toBeGreaterThan(100);
    expect(screen.queryByText(STRINGS.ro.boost.chance.name)).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
