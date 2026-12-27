import { DuelTurn, type Half } from '../../kit/duel';
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { BUBBLES_LEVEL_COUNT } from '../count';
import { BUBBLES_GAME_ID, BUBBLES_LAYOUT, BUBBLES_LEVELS, bubblesModule } from '../index';
import { STRINGS } from '../strings';
import { BubblesGame } from './BubblesGame';
import { BubblesSound } from './sound';
import { aimBeforeLift } from './lift';

vi.setConfig({ testTimeout: 60_000 });

// jsdom has no 2D canvas: the pond stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('BubblesGame', () => {
  test('shows the level, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<BubblesGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Prima bulă' })).toBeInTheDocument();
    expect(screen.getByText('Pocnește toate bulele: 6 bule.')).toBeInTheDocument();
    expect(screen.getByText('Ai 24 de bule de suflat.')).toBeInTheDocument();
    expect(screen.getByText('Fă 300 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Rămâi cu cel puțin 18 bule nesuflate')).toBeInTheDocument();
    expect(screen.getByText(/Țintește spre două bule de aceeași culoare/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Bulele\. Au rămas 6 bule în ciorchine\. Mai ai 24 de bule de suflat\. Oac ține: (inimă roșie|picătură albastră)\. Urmează: (inimă roșie|picătură albastră)\. Scor 0\.$/ })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space blows the bubble here, so it does not pause; Escape does
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 's' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Bulele, în pauză\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a level with fireflies and a ceiling that comes down says so, in English too', () => {
    render(<BubblesGame mode="adventure" levelId="u3-4" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Fireflies in a Hurry' })).toBeInTheDocument();
    expect(screen.getByText('Free 4 fireflies.')).toBeInTheDocument();
    expect(screen.getByText('You have 31 bubbles to blow.')).toBeInTheDocument();
    expect(screen.getByText('The ceiling comes down a row every 6 bubbles blown.')).toBeInTheDocument();
    expect(screen.getByText('Finish with at least 11 bubbles to spare')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Bubbles\. 46 bubbles left in the bunch\. 31 bubbles left to blow\. Fireflies freed: 0 of 4\. Oac holds: .+\. Next: .+\. Score 0\.$/ })).toBeInTheDocument();
  });

  test('endless shows the difficulty and the best score; Oac’s pads open with stars', () => {
    render(<BubblesGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Five colours, a short line and new rows that come quickly.')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Oac’s pad' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Lily Pad' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'The Flowered Pad. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('radio', { name: 'The Golden Pad. Opens at 54 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
    // endless has no shots to count on the board
    expect(screen.getByRole('img', { name: /^Bubbles\. \d+ bubbles left in the bunch\. Oac holds: / })).toBeInTheDocument();
  });

  test('the autopilot plays a level to its end and reports three stars', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<BubblesGame mode="adventure" levelId="u1-1" locale="ro" autopilot onExit={() => {}} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3200); });
    for (let i = 0; i < 40 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(500); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    vi.useRealTimers();
  });

  test('S swaps the two bubbles, Space blows one, and a finger lifted from the pond blows one too', () => {
    vi.useFakeTimers();
    // (the countdown and the loop go on from one timer to the next: time passes in small steps)
    const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };
    const { container } = render(<BubblesGame mode="adventure" levelId="u1-3" locale="en" onExit={() => {}} onFinish={() => {}} />);
    const board = () => screen.getByRole('img', { name: /^Bubbles/ }).getAttribute('aria-label')!;
    const held = (label: string) => [/Oac holds: ([^.]+)\./.exec(label)![1], /Next: ([^.]+)\./.exec(label)![1]];
    const before = held(board());
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    // before „Go!” the aim can be lined up, and nothing is blown
    fireEvent.keyDown(window, { key: 'a' });
    fireEvent.keyDown(window, { key: ' ' });
    wait(4000);
    expect(screen.getByLabelText('36 bubbles to blow')).toBeInTheDocument();
    // S swaps the bubble in hand with the one that waits (the board says which is which when it is read again, at a pause)
    fireEvent.keyDown(window, { key: 's' });
    wait(250);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(held(board())).toEqual([before[1], before[0]]);
    fireEvent.keyDown(window, { key: 'Escape' });
    wait(4000);
    // keys: turn the aim, then blow
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    wait(250);
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: ' ' });
    wait(1500);
    expect(screen.getByLabelText('35 bubbles to blow')).toBeInTheDocument();
    // a finger: down on the pond, slid, lifted
    // (the pond is drawn full screen under everything: touches land on the board's box over it)
    const pond = container.querySelector('[data-board-box]')!;
    fireEvent.pointerDown(pond, { pointerId: 3, pointerType: 'touch', clientX: 100, clientY: 200 });
    fireEvent.pointerMove(pond, { pointerId: 3, pointerType: 'touch', clientX: 120, clientY: 180 });
    fireEvent.pointerUp(pond, { pointerId: 3, pointerType: 'touch', clientX: 120, clientY: 180 });
    wait(1500);
    expect(screen.getByLabelText('34 bubbles to blow')).toBeInTheDocument();
    // a finger that the system takes away (a cancel) blows nothing, and neither does the mouse just passing over
    fireEvent.pointerDown(pond, { pointerId: 4, pointerType: 'touch', clientX: 100, clientY: 200 });
    fireEvent.pointerCancel(pond, { pointerId: 4, pointerType: 'touch' });
    fireEvent.pointerMove(pond, { pointerId: 9, pointerType: 'mouse', clientX: 50, clientY: 50 });
    wait(1500);
    expect(screen.getByLabelText('34 bubbles to blow')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a hand resting on the glass does not stop the taps of the other one', () => {
    vi.useFakeTimers();
    const wait = (ms: number) => { for (let t = 0; t < ms; t += 250) act(() => { vi.advanceTimersByTime(250); }); };
    const { container } = render(<BubblesGame mode="adventure" levelId="u1-3" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(4000);
    const pond = container.querySelector('[data-board-box]')!;
    const touch = (type: 'pointerDown' | 'pointerUp', pointerId: number, clientX: number, at: number) => {
      const e = createEvent[type](pond, { pointerId, pointerType: 'touch', clientX, clientY: 200 });
      Object.defineProperty(e, 'timeStamp', { value: at });
      fireEvent(pond, e);
    };
    touch('pointerDown', 1, 10, 1000);
    // a palm that lands beside a finger that has just begun to aim blows nothing
    touch('pointerDown', 2, 300, 1100);
    touch('pointerUp', 2, 300, 1200);
    wait(1500);
    expect(screen.getByLabelText('36 bubbles to blow')).toBeInTheDocument();
    // but the first one has not moved for two seconds: it rests, and the other hand plays
    touch('pointerDown', 3, 300, 3000);
    touch('pointerUp', 3, 300, 3100);
    wait(1500);
    expect(screen.getByLabelText('35 bubbles to blow')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<BubblesGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('Bubbles for the registry', () => {
  test('lists 24 levels in three units, each with its goal in both languages', () => {
    expect(BUBBLES_GAME_ID).toBe('bulele');
    expect(BUBBLES_LEVELS).toHaveLength(BUBBLES_LEVEL_COUNT);
    expect(BUBBLES_LAYOUT.map((u) => u.id)).toEqual(['unit-1', 'unit-2', 'unit-3']);
    expect(BUBBLES_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(BUBBLES_LEVELS[0]!.goal).toEqual({ ro: 'Pocnește toate bulele: 6 bule.', en: 'Pop every bubble: 6 bubbles.' });
    expect(BUBBLES_LEVELS[5]!.goal).toEqual({ ro: 'Eliberează 2 licurici.', en: 'Free 2 fireflies.' });
    expect(BUBBLES_LEVELS[6]!.goal.en).toBe('Score 800 points.');
    expect(BUBBLES_LEVELS[18]!.goal.ro).toContain('coboară');
    expect(BUBBLES_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(bubblesModule.units).toHaveLength(3);
    expect(bubblesModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});

describe('Bubbles’ words', () => {
  test('are all there in both languages, with a name for every kind of bubble', () => {
    for (const loc of ['ro', 'en'] as const) {
      const t = STRINGS[loc];
      expect(t.bubble).toHaveLength(13);
      expect(t.bubble.slice(1).every((w) => w.length > 2)).toBe(true);
      expect(new Set(t.bubble).size).toBe(13);
      for (const n of [1, 2, 5, 20]) {
        for (const line of [t.flyFree(n), t.bigDrop(n), t.shotsLow(n), t.shotsLine(n), t.sinks(n), t.starScore(n * 100), t.starShots(n), t.freed(n, 5), t.earned, t.thanks, t.combo(n), t.looks.locked(n)]) expect(line.length).toBeGreaterThan(3);
        // what is called out beside the bar is a word or two
        for (const short of [t.call.fly(n), t.call.drop(n), t.call.low(n), t.call.sinkSoon, t.call.rowSoon, t.call.near, t.call.pondClear(n), t.call.chance, t.call.earned, t.call.thanks]) expect(short.split(' ').length).toBeLessThanOrEqual(3);
      }
      expect(t.goal({ kind: 'clear' }, 1)).toMatch(/1 (bulă|bubble)\./);
      for (const kind of ['hints', 'slow', 'double', 'chance'] as const) expect(t.boost[kind].about.length).toBeGreaterThan(10);
      expect(t.lost.shots.hint).not.toBe(t.lost.line.hint);
    }
    expect(STRINGS.ro.boardLabel({ left: 1, shots: 1, flies: 2, fliesGoal: 0, cur: 7, next: 9, score: 30, paused: false }))
      .toBe('Bulele. A rămas o bulă în ciorchine. Mai ai o bulă de suflat. Licurici eliberați: 2. Oac ține: bulă-curcubeu. Urmează: bulă cu stropi. Scor 30.');
  });
});

describe('a finger that lifts', () => {
  const trail = [{ x: 100, y: 200, at: 0, aim: 0.1 }, { x: 140, y: 200, at: 400, aim: 0.2 }, { x: 141, y: 201, at: 900, aim: 0.21 }, { x: 146, y: 206, at: 960, aim: 0.26 }];
  test('blows where it aimed before it rolled off the glass', () => {
    expect(aimBeforeLift(trail, 148, 208, 990)).toBe(0.21);
  });
  test('is taken at its word when it taps or is still on its way', () => {
    expect(aimBeforeLift(trail.slice(0, 1), 100, 200, 60)).toBeNull();
    expect(aimBeforeLift(trail, 220, 190, 990)).toBeNull();
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(BubblesSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<BubblesGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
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
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how, bar: null, half }}><BubblesGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const words = how.textContent;
    how.remove();
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    return { told, onFinish, go, words };
  };
  test('tells where its frog aims and the bubble he blows; the other child’s keys do neither, and its own Space blows', () => {
    const { told, go } = round('left');
    expect(told.at(-1)).toEqual([0, 0, 0, 0]);
    fireEvent.keyDown(window, { key: 'ArrowLeft', code: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'Enter', code: 'Enter' });
    go(500);
    expect(told.every((n) => n[0] === 0 && n[2] === 0)).toBe(true);
    fireEvent.keyDown(window, { key: 'd', code: 'KeyD' });
    go(500);
    fireEvent.keyUp(window, { key: 'd', code: 'KeyD' });
    expect(told.at(-1)![0]).toBeGreaterThan(0.1);
    const before = told.length;
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    go(250);
    const blown = told.slice(before).filter((n) => n[2]! > 0);
    expect(blown.length).toBeGreaterThan(5);
    expect(blown[0]![1]).toBeCloseTo(told[before - 1]![0]!, 1);
    vi.useRealTimers();
  });
  test('a cluster that comes down to the frog is not the end, and nothing says how many chances are left', () => {
    const { onFinish, go } = round('right');
    // straight up again and again: most pop nothing, and row after row comes in
    for (let i = 0; i < 130; i++) { fireEvent.keyDown(window, { key: 'Enter', code: 'Enter' }); go(500); }
    expect(onFinish).not.toHaveBeenCalled();
    expect(screen.queryByText(STRINGS.ro.boost.chance.name)).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
