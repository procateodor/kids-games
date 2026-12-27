import { DuelTurn, type Half } from '../../kit/duel';
import { FirstStart } from '../../kit/help';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MATCH_LEVEL_COUNT } from '../count';
import { LEVELS } from '../engine/levels';
import { MATCH_GAME_ID, MATCH_LAYOUT, MATCH_LEVELS, matchModule } from '../index';
import { LOOKS } from '../looks';
import { STRINGS } from '../strings';
import { MatchGame } from './MatchGame';
import { MatchSound } from './sound';

// jsdom has no 2D canvas: the crate stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** The three counts before a run, each in its own turn of React. */
const countDown = () => { for (let i = 0; i < 8; i++) act(() => { vi.advanceTimersByTime(400); }); };

describe('MatchGame', () => {
  test('shows the crate, its goal, moves and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<MatchGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Trei la rând' })).toBeInTheDocument();
    expect(screen.getByText('Fă 300 de puncte.')).toBeInTheDocument();
    expect(screen.getByText('Ai 12 mutări, fără ceas.')).toBeInTheDocument();
    expect(screen.getByText('Fă 450 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Termină cu cel puțin 4 mutări rămase')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Livada. Ladă de 6 pe 6. 12 mutări. Țintă: puncte: 0 din 300. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space picks a piece up here, so it does not pause; the arrows move the cursor; Escape pauses
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Livada, în pauză\. Ladă de 6 pe 6\..* Cursor: rândul \d, coloana \d, / })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a boss with three goals lists them all, in English too', () => {
    render(<MatchGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Great Harvest' })).toBeInTheDocument();
    expect(screen.getByText('Clear all the leaves.')).toBeInTheDocument();
    expect(screen.getByText('Break 3 little crates.')).toBeInTheDocument();
    expect(screen.getByText('Pick 12 apples.')).toBeInTheDocument();
    expect(screen.getByText('You have 44 moves and no clock.')).toBeInTheDocument();
    expect(screen.getByText('Finish with at least 24 moves left')).toBeInTheDocument();
  });

  test('the level that brings a helper shows that one alone; the others show those they know, the first two none', async () => {
    const show = (levelId: string) => { cleanup(); render(<MatchGame mode="adventure" levelId={levelId} locale="ro" onExit={() => {}} onFinish={() => {}} />); };
    show('u1-7');
    expect((await screen.findByRole('img', { name: /albina/ })).closest('[data-lesson]')).not.toBeNull();
    expect(screen.queryByRole('img', { name: /ariciul/ })).toBeNull();
    show('u1-8');
    expect((await screen.findByRole('img', { name: /albina/ })).closest('[data-lesson]')).toBeNull();
    expect(screen.getByRole('img', { name: /ariciul/ })).toBeInTheDocument();
    show('u1-2');
    await act(() => Promise.resolve());
    expect(screen.queryByRole('img', { name: /ariciul|albina/ })).toBeNull();
  });

  test('the level of two together shows the pair and what comes of it', async () => {
    render(<MatchGame mode="adventure" levelId="u2-4" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect((await screen.findByRole('img', { name: /squirrel and the jar.*giant squirrel/ })).closest('[data-lesson]')).not.toBeNull();
  });

  test('the first, short start card has all the goals in its one line, in pictures; the words are behind it, and alone on the full card', async () => {
    const card = (levelId: string, first: boolean) => (
      <FirstStart.Provider value={first ? <button type="button">?</button> : null}>
        <MatchGame mode="adventure" levelId={levelId} locale="ro" onExit={() => {}} onFinish={() => {}} />
      </FirstStart.Provider>
    );
    const line = () => screen.getByText('Culege 12 mere.').closest('ul')!.firstElementChild!;
    const { rerender } = render(card('u3-8', true));
    // leaves, little crates, apples
    await vi.waitFor(() => expect(line().textContent).toBe('12312'));
    expect(line().querySelectorAll('canvas')).toHaveLength(3);
    expect(screen.getByText('Curăță toate frunzele.')).toBeInTheDocument();
    rerender(card('u3-8', false));
    expect(line().textContent).toBe('Curăță toate frunzele.');
    cleanup();
    // one goal: its words, as ever
    render(card('u3-7', true));
    expect(screen.getByRole('dialog').querySelector('ul')!.firstElementChild!.textContent).toBe('Fă 1.000 de puncte.');
  });

  test('endless shows the difficulty, the basket and the best score; the crates open with stars', () => {
    render(<MatchGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Only 15 moves in the basket: every big match counts. The run ends when the basket is empty.')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Your crate' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Wooden Crate' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'The Picnic Cloth. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('a swap made with the keyboard is played: the moves go down and the run is described again', () => {
    vi.useFakeTimers();
    render(<MatchGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    // the crate is drawn with this move: the drop in the middle row, fourth cell, goes right
    // (the cursor starts in the middle of the crate: row 3, column 3)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    for (let i = 0; i < 12; i++) act(() => { vi.advanceTimersByTime(250); });
    fireEvent.keyDown(window, { key: 'Escape' });
    const label = screen.getByRole('img', { name: /^The orchard, paused\./ }).getAttribute('aria-label')!;
    expect(Number(/(\d+) moves\./.exec(label)![1])).toBe(11);
    expect(Number(/Score (\d+)\./.exec(label)![1])).toBeGreaterThanOrEqual(30);
    vi.useRealTimers();
  });

  test('with the bot at the controls a crate is played to its end, with three stars', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<MatchGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={onFinish} autopilot />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 120 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    for (let i = 0; i < 8; i++) act(() => { vi.advanceTimersByTime(400); });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<MatchGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('the Orchard’s words', () => {
  test('count in both languages, with Romanian’s „de” from twenty on', () => {
    const { ro, en } = STRINGS;
    expect(ro.kind(0, 1)).toBe('1 măr');
    expect(ro.kind(0, 9)).toBe('9 mere');
    expect(ro.kind(3, 20)).toBe('20 de căpșuni');
    expect(en.kind(3, 1)).toBe('1 strawberry');
    expect(en.kind(5, 12)).toBe('12 carrots');
    expect(ro.goal({ type: 'crates', n: 5 })).toBe('Sparge 5 lădițe.');
    expect(ro.goal({ type: 'leaves' })).toBe('Curăță toate frunzele.');
    expect(ro.movesLeft(1)).toBe('Ultima mutare!');
    expect(ro.movesLeft(3)).toBe('Mai ai 3 mutări');
    expect(en.movesBack(1)).toBe('+1 move');
    expect(ro.movesBack(2)).toBe('+2 mutări');
    expect(en.cascade(3)).toBe('Chain ×3');
    for (const t of [ro, en]) {
      expect(new Set([1, 2, 3, 4, 6, 8].map((h) => t.made(h))).size).toBe(6);
      expect(new Set([0, 1, 2, 3, 4, 5].map((k) => t.kindName(k))).size).toBe(6);
      expect(t.goalDone({ type: 'pick', kind: 4, n: 3 })).toContain(t.kindName(4).slice(1));
      expect(t.newKind(5)).toContain(t.kindName(5));
      expect(t.stage(2)).toMatch(/2$/);
    }
  });

  test('name a goal for the bar and say how far each one is', () => {
    const { ro, en } = STRINGS;
    expect(ro.goalLabel([{ type: 'score', n: 100 }])).toBe('Puncte');
    expect(ro.goalLabel([{ type: 'pick', kind: 0, n: 9 }])).toBe('Mere');
    expect(en.goalLabel([{ type: 'pick', kind: 0, n: 9 }, { type: 'pick', kind: 3, n: 9 }])).toBe('Fruit');
    expect(en.goalLabel([{ type: 'leaves' }])).toBe('Leaves');
    expect(en.goalLabel([{ type: 'crates', n: 3 }])).toBe('Crates');
    expect(ro.goalLabel([{ type: 'leaves' }, { type: 'crates', n: 3 }])).toBe('Țintă');
    expect(en.goalState({ type: 'pick', kind: 1, n: 10 }, 4, 10)).toBe('drops: 4 of 10');
    expect(ro.goalState({ type: 'leaves' }, 2, 9)).toBe('frunze: 2 din 9');
    expect(ro.goalState({ type: 'crates', n: 5 }, 0, 5)).toBe('lădițe: 0 din 5');
    expect(en.goalState({ type: 'score', n: 400 }, 30, 400)).toBe('points: 30 of 400');
  });

  test('describe the crate and the cursor for a screen reader', () => {
    const { ro, en } = STRINGS;
    expect(en.boardLabel({ cols: 7, rows: 8, moves: 1, goals: [], score: 250, paused: false, cursor: null })).toBe('The orchard. A crate of 7 by 8. 1 move. Score 250.');
    expect(ro.boardLabel({ cols: 7, rows: 7, moves: 20, goals: ['mere: 3 din 9', 'frunze: 0 din 4'], score: 0, paused: true, cursor: ro.cursorAt(2, 3, ro.piece(0, 1), true) }))
      .toBe('Livada, în pauză. Ladă de 7 pe 7. 20 de mutări. Țintă: mere: 3 din 9; frunze: 0 din 4. Scor 0. Cursor: rândul 2, coloana 3, arici cu măr, ridicat.');
    // a helper in hand: what the next press does
    expect(ro.cursorAt(2, 3, ro.piece(0, 1), true, true)).toBe('Cursor: rândul 2, coloana 3, arici cu măr, ridicat. Spațiu pornește ajutorul.');
    expect(en.cursorAt(2, 3, en.piece(0, 1), true, true)).toMatch(/picked up\. Space sets it off\.$/);
    expect(en.cursorAt(2, 3, en.piece(0, 1), false, true)).not.toMatch(/Space/);
    expect(en.cursorAt(1, 1, en.piece(3, 3), false)).toBe('Cursor: row 1, column 1, jar with strawberry.');
    expect([en.piece(6, 0), en.piece(7, 0), en.piece(-1, 0), en.piece(2, 0), en.piece(2, 2), en.piece(8, 0)]).toEqual(['beehive', 'little crate', 'empty', 'acorn', 'squirrel with acorn', 'bee']);
    expect([ro.piece(6, 0), ro.piece(7, 0), ro.piece(-2, 0), ro.piece(4, 4), ro.piece(8, 0)]).toEqual(['stup', 'lădiță', 'gol', 'borcan mare cu nestemată', 'albină']);
  });
});

describe('the Orchard for the registry', () => {
  test('lists 24 crates in three units, each with its goal in both languages', () => {
    expect(MATCH_GAME_ID).toBe('livada');
    expect(MATCH_LEVELS).toHaveLength(MATCH_LEVEL_COUNT);
    expect(MATCH_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(MATCH_LAYOUT[2]!.levels[7]).toBe('u3-8');
    expect(MATCH_LEVELS[0]!.goal).toEqual({ ro: 'Fă 300 de puncte.', en: 'Score 300 points.' });
    expect(MATCH_LEVELS[6]!.goal.en).toBe('Pick 8 apples. Pick 8 strawberries.');
    expect(MATCH_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(matchModule.units).toHaveLength(3);
    expect(matchModule.units.every((u) => u.friends.length === 2)).toBe(true);
    expect(matchModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(LEVELS.every((l) => l.title.ro !== l.title.en)).toBe(true);
  });

  test('has four crates to play in, opening at 0, 12, 30 and 54 stars', () => {
    expect(LOOKS.map((l) => l.stars)).toEqual([0, 12, 30, 54]);
    expect(LOOKS.map((l) => l.id)).toEqual(['crate', 'cloth', 'tray', 'gold']);
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(MatchSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<MatchGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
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
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how, bar: null, half }}><MatchGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const words = how.textContent;
    how.remove();
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    return { told, onFinish, go, words };
  };
  /** The left child tries every swap of the crate by its own keys until one picks something. */
  const pick = (go: (ms: number) => void, told: number[][]) => {
    const key = (code: string) => fireEvent.keyDown(window, { key: code === 'Space' ? ' ' : code.slice(3).toLowerCase(), code });
    for (let i = 0; i < 60 && !told.at(-1)![0]; i++) { key('Space'); key(i % 2 ? 'KeyS' : 'KeyD'); go(500); key(['KeyD', 'KeyD', 'KeyS', 'KeyA', 'KeyW', 'KeyD', 'KeyS'][i % 7]!); }
  };
  test('tells how much it has picked and the picking itself; the other child’s keys do nothing here', () => {
    const { told, go } = round('left');
    expect(told.at(-1)).toEqual([0, 0]);
    fireEvent.keyDown(window, { key: 'ArrowLeft', code: 'ArrowLeft' });
    expect(screen.getByRole('img', { name: /^Livada/ }).getAttribute('aria-label')).not.toMatch(/Cursor/);
    pick(go, told);
    expect(told.at(-1)![0]).toBeGreaterThanOrEqual(3);
    expect(told.some((n) => n[1]! > 0 && n[1]! < 1)).toBe(true);
    vi.useRealTimers();
  });
  test('the time is the turn: no basket of moves is counted, shown or read out', () => {
    const { onFinish, told, go } = round('left');
    expect(screen.queryByLabelText(/mutări/)).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Livada\. Ladă de 7 pe 7\. Scor/ })).toBeInTheDocument();
    pick(go, told);
    go(2000);
    expect(screen.queryByText(/mutare|mutări/)).not.toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
