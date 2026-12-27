import { act, fireEvent, render, screen } from '@testing-library/react';
import { DuelTurn, type Half } from '../../kit/duel';
import { BRICKS_LAYOUT, BRICKS_LEVELS, bricksModule } from '../index';
import { BricksGame } from './BricksGame';
import { BricksSound } from './sound';

// jsdom has no 2D canvas: the field stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('BricksGame', () => {
  test('shows the wall, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<BricksGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Prima minge' })).toBeInTheDocument();
    expect(screen.getByText('Dărâmă tot zidul: 12 cuburi.')).toBeInTheDocument();
    expect(screen.getByText('Fă 160 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Nu scăpa nicio minge')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Zidul. Au rămas 12 cuburi. 3 mingi. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space is the serve here, so it does not pause; Escape does
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Zidul, în pauză\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a sinking wall says so; a boss allows one ball lost', () => {
    render(<BricksGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Great Wall' })).toBeInTheDocument();
    expect(screen.getByText('The wall comes down a row every 18 seconds.')).toBeInTheDocument();
    expect(screen.getByText('Miss one ball at most')).toBeInTheDocument();
  });

  test('endless shows the difficulty and the best score; the paddles open with stars', () => {
    render(<BricksGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('A fast ball, a small paddle and walls that come down at you.')).toBeInTheDocument();
    const paddles = screen.getByRole('radiogroup', { name: 'Your paddle' });
    expect(paddles).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Plank' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'The Leaf. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<BricksGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('the dandelion (D-284)', () => {
  const how = () => screen.queryByRole('region', { name: 'Păpădia' });
  test('its pictures stand on the card of the level that first has it, short card too, and in the pause of those after it', () => {
    vi.useFakeTimers();
    for (const [id, card, pause] of [['u1-4', false, false], ['u1-5', true, true], ['u1-6', false, true]] as const) {
      const { unmount } = render(<BricksGame mode="adventure" levelId={id} locale="ro" onExit={() => {}} onFinish={() => {}} hearts={4} />);
      expect(!!how(), id).toBe(card);
      if (card) expect(how()).toHaveAttribute('data-lesson');
      expect(screen.getByRole('img', { name: card ? 'Zidul. Au rămas 27 de cuburi. 3 mingi. 1 păpădie pe paletă. Scor 0.' : /^Zidul\. Au rămas \d+ (de )?cuburi\. 3 mingi\. Scor 0\.$/ })).toBeInTheDocument();
      expect(screen.getByRole('radiogroup', { name: 'Paleta ta' })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Start' }));
      act(() => { vi.advanceTimersByTime(3000); });
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(!!how(), id).toBe(pause);
      if (pause) expect(screen.getByRole('dialog', { name: 'Pauză' })).toContainElement(how());
      unmount();
    }
    vi.useRealTimers();
  });
});

describe('the Wall for the registry', () => {
  test('lists 24 walls in three units, each with its goal in both languages', () => {
    expect(BRICKS_LEVELS).toHaveLength(24);
    expect(BRICKS_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(BRICKS_LEVELS[0]!.goal).toEqual({ ro: 'Dărâmă tot zidul: 12 cuburi.', en: 'Bring the whole wall down: 12 blocks.' });
    expect(BRICKS_LEVELS[16]!.goal.ro).toContain('coboară');
    expect(bricksModule.units).toHaveLength(3);
    expect(bricksModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(BricksSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<BricksGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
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
  test('tells the other half where its paddle is after every step, and goes on however much is lost, with no number of chances', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const told: number[][] = [];
    let start = () => {};
    const half = {
      side: 'left', friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (into: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null,
      mine: (e: KeyboardEvent) => /^Key[QWEASD]$|^Space$/.test(e.code), step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: <S,>(sound: S) => sound,
    } as unknown as Half;
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how: null, bar: null, half }}><BricksGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    // the arrows are the other child's
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    go(500);
    expect(told.at(-1)).toEqual([5, 2.3, 0]);
    fireEvent.keyDown(window, { key: 'a', code: 'KeyA' });
    go(40_000);
    expect(told.at(-1)![0]).toBeCloseTo(told.at(-1)![1]! / 2);
    expect(told.every((n) => n.length === 3)).toBe(true);
    expect(onFinish).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /^Zidul\. Au rămas \d+ (de )?cuburi\. (1 păpădie pe paletă\. |2 păpădii pe paletă\. )?Scor \d+\.$/ })).toBeInTheDocument();
    expect(screen.queryByText(/greșeli rămase|Mai ai/)).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
