import { DuelTurn, type Half } from '../../kit/duel';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { STACK_GAME_ID, STACK_LAYOUT, STACK_LEVELS, stackModule } from '../index';
import { STACK_LEVEL_COUNT } from '../count';
import { STRINGS } from '../strings';
import { StackGame } from './StackGame';
import { WIDTH } from '../engine/config';
import { StackSound } from './sound';

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('StackGame', () => {
  test('shows the tower, its goal and star rules before the start; counts down; one key drops; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<StackGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Prima scândură' })).toBeInTheDocument();
    expect(screen.getByText('Construiește 6 etaje.')).toBeInTheDocument();
    expect(screen.getByText('Ai 3 încercări: o scândură scăpată costă una.')).toBeInTheDocument();
    expect(screen.getByText('Fă 90 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Nu pierde nicio încercare')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Turnul. 0 etaje din 6. Scândura vine din stânga. 3 încercări. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space, Enter and the down arrow drop the plank here, so they do not pause; Escape does
    for (const key of [' ', 'Enter', 'ArrowDown']) fireEvent.keyDown(window, { key });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Turnul, în pauză\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a level names its own skill for the second star; a boss allows one try lost', () => {
    const { unmount } = render(<StackGame mode="adventure" levelId="u2-6" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Five Perfect' })).toBeInTheDocument();
    expect(screen.getByText('Drop 5 planks right on the middle.')).toBeInTheDocument();
    expect(screen.getByText('Drop 3 perfect planks in a row')).toBeInTheDocument();
    expect(screen.getByText('Do not lose a single try')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'The tower. 0 floors. Perfect: 0 of 5. The plank comes from the left. 3 tries. The tower stands straight. Score 0.' })).toBeInTheDocument();
    unmount();
    render(<StackGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Up to the Stars' })).toBeInTheDocument();
    expect(screen.getByText('Build 36 floors.')).toBeInTheDocument();
    expect(screen.getByText('Lose one try at most')).toBeInTheDocument();
  });

  test('endless shows the difficulty and the best score; the woods open with stars', () => {
    render(<StackGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Fast planks from the start, with logs and wind early on.')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Your wood' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Pine' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Painted. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('img', { name: 'The tower. 0 floors. The plank comes from the left. 3 tries. The tower stands straight. Score 0.' })).toBeInTheDocument();
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<StackGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('the Tower’s words', () => {
  test('say where the tower stands, in both languages', () => {
    const at = { floors: 1, goal: null, from: 'right', tries: 1, tilt: 'left', score: 30, paused: false } as const;
    expect(STRINGS.ro.boardLabel(at)).toBe('Turnul. 1 etaj. Scândura vine din dreapta. 1 încercare. Turnul se apleacă spre stânga. Scor 30.');
    expect(STRINGS.en.boardLabel({ ...at, paused: true, tilt: 'right' })).toBe('The tower, paused. 1 floor. The plank comes from the right. 1 try. The tower leans to the right. Score 30.');
    expect(STRINGS.ro.boardLabel({ ...at, tilt: null, goal: { kind: 'stars', value: 2, max: 4 } })).toBe('Turnul. 1 etaj. Stele: 2 din 4. Scândura vine din dreapta. 1 încercare. Scor 30.');
    for (const loc of ['ro', 'en'] as const) {
      const t = STRINGS[loc];
      for (const line of [t.goal.score(600), t.goal.stars(1), t.slipsAllowed(5, false), t.slipsAllowed(5, true), t.starSlips(2), t.starStreak(1), t.floor(3), t.floorReached(5), t.perfectRow(4),
        t.slipsLeft(1), t.slipsLeft(2), t.landing(10), t.combo(3), t.looks.locked(30), t.gustComing.left, t.tilt.steady, t.lost.slips.hint, t.lost.lean.title, t.lost.lean.hint, t.brief.landing(10), t.brief.slid]) expect(line.length).toBeGreaterThan(3);
      expect(t.boost.shield.about).not.toBe('');
    }
    expect(STRINGS.ro.goal.score(600)).toBe('Adună 600 de puncte.');
    expect(STRINGS.en.slipsLeft(2)).toBe('2 tries left');
  });
});

describe('the Tower for the registry', () => {
  test('lists 24 towers in three units, each with its goal in both languages', () => {
    expect(STACK_GAME_ID).toBe('turnul');
    expect(STACK_LEVELS).toHaveLength(STACK_LEVEL_COUNT);
    expect(STACK_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(STACK_LEVELS[0]!.goal).toEqual({ ro: 'Construiește 6 etaje.', en: 'Build 6 floors.' });
    expect(STACK_LEVELS[13]!.goal.en).toContain('middle');
    expect(STACK_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(stackModule.units).toHaveLength(3);
    expect(stackModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(StackSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<StackGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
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
      mine: (e: KeyboardEvent) => (side === 'left' ? /^Key[QWEASD]$|^Space$/ : /^Arrow|^Enter$/).test(e.code), step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: <S,>(sound: S) => sound,
    } as unknown as Half;
    const how = document.body.appendChild(document.createElement('div'));
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how, bar: null, half }}><StackGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const words = how.textContent;
    how.remove();
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    return { told, onFinish, go, words };
  };
  test('tells how high its tower is and where its plank slides, and goes on however many planks fall, with no number of tries', () => {
    const { told, onFinish, go } = round('left');
    expect(told.at(-1)).toHaveLength(7);
    expect(told.at(-1)!.slice(3)).toEqual([5, WIDTH, 1, 0]);
    // the other child's keys drop nothing here
    fireEvent.keyDown(window, { key: 'Enter', code: 'Enter' });
    fireEvent.keyDown(window, { key: 'ArrowDown', code: 'ArrowDown' });
    go(250);
    expect(told.every((n) => n[0] === 1 && n[6] === 0)).toBe(true);
    // every plank let go at once, most of them beside the tower
    for (let i = 0; i < 60; i++) { fireEvent.keyDown(window, { key: ' ', code: 'Space' }); go(500); }
    expect(told.some((n) => n[6]! > 0)).toBe(true);
    expect(onFinish).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /^Turnul\. \d+ (de )?etaj[e]?\. Scândura vine din (stânga|dreapta)\. .*Scor \d+\.$/ })).toBeInTheDocument();
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toMatch(/încerc/);
    vi.useRealTimers();
  });
});
