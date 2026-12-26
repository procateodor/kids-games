import { act, fireEvent, render, screen } from '@testing-library/react';
import { DuelTurn, type Half } from '../../kit/duel';
import { LEVELS } from '../engine/levels';
import { CATCH_GAME_ID, CATCH_LAYOUT, CATCH_LEVELS, catchModule } from '../index';
import { STRINGS, type BoardNow } from '../strings';
import { CatchGame } from './CatchGame';
import { CatchSound } from './sound';

// jsdom has no 2D canvas: the field stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('CatchGame', () => {
  test('shows the harvest, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<CatchGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul măr' })).toBeInTheDocument();
    expect(screen.getByText('Prinde 6 fructe.')).toBeInTheDocument();
    expect(screen.getByText('Fă 90 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Nu scăpa niciun fruct')).toBeInTheDocument();
    expect(screen.getByText('Du coșul sub măr. Umbra de pe iarbă îți arată unde cade.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Culesul. Coșul e la mijloc. Nu cade nimic acum. 0 din 6 fructe. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // the arrows are the basket's, and do not pause; Escape does
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyUp(window, { key: 'ArrowLeft' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Culesul, în pauză\. Coșul e / })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a finger on the board and the mouse over it are taken without a fuss', () => {
    vi.useFakeTimers();
    const { container } = render(<CatchGame mode="adventure" levelId="u1-2" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3000); });
    const canvas = container.querySelector('canvas')!;
    fireEvent.pointerDown(canvas, { pointerId: 1, pointerType: 'touch', clientX: 40, clientY: 200 });
    fireEvent.pointerMove(canvas, { pointerId: 1, pointerType: 'touch', clientX: 120, clientY: 210 });
    fireEvent.pointerUp(canvas, { pointerId: 1, pointerType: 'touch', clientX: 120, clientY: 210 });
    fireEvent.pointerMove(canvas, { pointerId: 2, pointerType: 'mouse', clientX: 300, clientY: 100 });
    fireEvent.pointerCancel(canvas, { pointerId: 2, pointerType: 'mouse' });
    fireEvent.keyDown(window, { key: 'd' });
    act(() => { vi.advanceTimersByTime(200); });
    fireEvent.keyUp(window, { key: 'd' });
    expect(screen.getByRole('img', { name: /^Culesul\. Coșul e / })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a level with rotten fruit, a kind to gather or a clock says so; a boss allows one mistake', () => {
    const { unmount } = render(<CatchGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Rotten Fruit' })).toBeInTheDocument();
    expect(screen.getByText('Catch 12 fruit.')).toBeInTheDocument();
    expect(screen.getByText('3 rotten fruit caught end the harvest.')).toBeInTheDocument();
    expect(screen.getByText('No mistakes: no fruit missed, no rotten fruit caught')).toBeInTheDocument();
    expect(screen.getByText('Purple, frowning fruit is rotten: let it fall on the grass.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'The harvest. The basket is in the middle. Nothing is falling now. 0 of 12 fruit. 3 mistakes left. Score 0.' })).toBeInTheDocument();
    unmount();
    const kind = render(<CatchGame mode="adventure" levelId="u2-3" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('Prinde 8 căpșuni. Celelalte fructe nu contează.')).toBeInTheDocument();
    kind.unmount();
    const boss = render(<CatchGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Great Storm' })).toBeInTheDocument();
    expect(screen.getByText('Catch at least 50 fruit before the clock stops.')).toBeInTheDocument();
    expect(screen.getByText(STRINGS.en.timeLimit(75))).toBeInTheDocument();
    expect(screen.getByText('One mistake at most (a fruit missed or a rotten one caught)')).toBeInTheDocument();
    boss.unmount();
    render(<CatchGame mode="adventure" levelId="u3-7" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('La 5 greșeli (un fruct stricat prins sau unul bun scăpat) culesul se oprește.')).toBeInTheDocument();
  });

  test('endless shows the difficulty and the best score; the baskets open with stars', () => {
    render(<CatchGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Fast fruit, a small basket, gusts of wind and rotten fruit in your way.')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Your basket' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Wicker Basket' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'The Blue Bucket. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('an endless run starts, shows its wave and its mistakes left, and ends gently when nobody plays', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<CatchGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3200); });
    expect(screen.getByText('Valul 1')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /3 greșeli rămase\. Scor 0\.$/ })).toBeInTheDocument();
    // the basket is held at the field's side, and the fruit falls past it
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    for (let i = 0; i < 400 && onFinish.mock.calls.length === 0; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'endless', difficulty: 'classic', cause: 'slips' });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByRole('dialog', { name: 'Joc terminat' })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a lost harvest says what went wrong and how to do better', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<CatchGame mode="adventure" levelId="u2-7" locale="ro" hearts={3} onExit={() => {}} onFinish={onFinish} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3200); });
    expect(screen.getByRole('img', { name: /0 din 20 de fructe\. Timp rămas: 40 de secunde\. 3 greșeli rămase\. Scor 0\.$/ })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    for (let i = 0; i < 400 && onFinish.mock.calls.length === 0; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u2-7', won: false, stars: 0 });
    act(() => { vi.advanceTimersByTime(2500); });
    const cause = onFinish.mock.calls[0]![0].cause as 'time' | 'slips';
    expect(screen.getByText(STRINGS.ro.lost[cause].title)).toBeInTheDocument();
    expect(screen.getByText(STRINGS.ro.lost[cause].hint)).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<CatchGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('the Harvest’s words', () => {
  const now: BoardNow = { paused: false, basket: 'left', next: { kind: 'berry', variant: 'rotten', gift: false, side: 'right' }, goal: { type: 'kind', kind: 'berry', n: 8 }, progress: 3, timeLeft: 12, slipsLeft: 1, score: 140 };

  test('the board is told in both languages: the basket, what falls next and on which side, the goal, the clock', () => {
    expect(STRINGS.ro.boardLabel(now)).toBe('Culesul. Coșul e în stânga. Urmează o căpșună stricată, în dreapta coșului. 3 din 8 căpșuni. Timp rămas: 12 secunde. 1 greșeală rămasă. Scor 140.');
    expect(STRINGS.en.boardLabel(now)).toBe('The harvest. The basket is on the left. Next comes a rotten strawberry, to the right of the basket. 3 of 8 strawberries. Time left: 12 seconds. 1 mistake left. Score 140.');
    const gift: BoardNow = { ...now, paused: true, basket: 'right', next: { kind: 'apple', variant: 'plain', gift: true, side: 'middle' }, goal: { type: 'score', n: 450 }, progress: 140, timeLeft: null, slipsLeft: -1 };
    expect(STRINGS.ro.boardLabel(gift)).toBe('Culesul, în pauză. Coșul e în dreapta. Urmează un cadou, chiar deasupra coșului. 140 din 450 de puncte. Scor 140.');
    expect(STRINGS.en.boardLabel(gift)).toBe('The harvest, paused. The basket is on the right. Next comes a gift, right above the basket. 140 of 450 points. Score 140.');
    const golden: BoardNow = { ...now, next: { kind: 'acorn', variant: 'golden', gift: false, side: 'left' }, goal: null, timeLeft: null };
    expect(STRINGS.ro.boardLabel(golden)).toContain('Urmează o ghindă de aur, în stânga coșului.');
    expect(STRINGS.en.boardLabel(golden)).toContain('Next comes a golden acorn, to the left of the basket.');
  });

  test('goals, rules and callouts read well for one and for many', () => {
    const { ro, en } = STRINGS;
    expect(ro.goal({ type: 'score', n: 450 }, 45)).toBe('Fă cel puțin 450 de puncte până se oprește ceasul.');
    expect(en.goal({ type: 'score', n: 450 }, 45)).toBe('Score at least 450 points before the clock stops.');
    expect(ro.goal({ type: 'kind', kind: 'acorn', n: 10 }, 0)).toBe('Prinde 10 ghinde. Celelalte fructe nu contează.');
    expect(en.goal({ type: 'kind', kind: 'acorn', n: 10 }, 0)).toBe('Catch 10 acorns. Other fruit does not count.');
    expect(ro.goal({ type: 'fruit', n: 24 }, 0)).toBe('Prinde 24 de fructe.');
    expect([ro.goalShort({ type: 'fruit', n: 1 }), ro.goalShort({ type: 'score', n: 1 }), ro.goalShort({ type: 'kind', kind: 'berry', n: 1 })]).toEqual(['Fructe', 'Puncte', 'Căpșuni']);
    expect([en.goalShort({ type: 'fruit', n: 1 }), en.goalShort({ type: 'score', n: 1 }), en.goalShort({ type: 'kind', kind: 'carrot', n: 1 })]).toEqual(['Fruit', 'Points', 'Carrots']);
    expect(ro.starClean(2, true)).toBe('Cel mult 2 greșeli (fructe scăpate sau stricate prinse)');
    expect(ro.starClean(1, false)).toBe('Scapă cel mult un fruct');
    expect(ro.starClean(3, false)).toBe('Scapă cel mult 3 fructe');
    expect(en.starClean(0, false)).toBe('Do not miss a single fruit');
    expect(en.starClean(2, true)).toBe('2 mistakes at most (fruit missed or rotten fruit caught)');
    expect(en.starClean(1, false)).toBe('Miss one fruit at most');
    expect(en.starClean(4, false)).toBe('Miss 4 fruit at most');
    expect(ro.rottenCaught(2)).toBe('Fruct stricat! Mai ai voie 2 greșeli.');
    expect(ro.rottenCaught(1)).toBe('Fruct stricat! Încă o greșeală și culesul se oprește.');
    expect([ro.rottenCaught(0), ro.rottenCaught(-1)]).toEqual(['Fruct stricat!', 'Fruct stricat!']);
    expect(en.rottenCaught(2)).toBe('Rotten fruit! 2 mistakes left.');
    expect([en.rottenCaught(1), en.rottenCaught(0)]).toEqual(['Rotten fruit! One more mistake ends the harvest.', 'Rotten fruit!']);
    expect([ro.missed(2), ro.missed(1), ro.missed(0)]).toEqual(['Fruct scăpat! Mai ai voie 2 greșeli.', 'Fruct scăpat! Încă o greșeală și culesul se oprește.', 'Fruct scăpat!']);
    expect([en.missed(2), en.missed(1), en.missed(0)]).toEqual(['Missed one! 2 mistakes left.', 'Missed one! One more mistake ends the harvest.', 'Missed one!']);
    expect([ro.gust(1), ro.gust(-1), ro.gust(0)]).toEqual(['Vântul bate spre dreapta', 'Vântul bate spre stânga', 'Vântul s-a oprit']);
    expect([en.gust(1), en.gust(-1), en.gust(0)]).toEqual(['The wind blows to the right', 'The wind blows to the left', 'The wind has dropped']);
    expect([ro.wave(3), ro.waveStart(3), en.wave(3), en.waveStart(3), ro.combo(4), en.combo(4)]).toEqual(['Valul 3', 'Valul 3!', 'Wave 3', 'Wave 3!', 'Combo ×4', 'Combo ×4']);
    expect([ro.starScore(1), en.starScore(1), en.looks.locked(1), ro.looks.locked(30)]).toEqual(['Fă 1 punct', 'Score 1 point', 'Opens at 1 star won in this game.', 'Se deschide la 30 de stele câștigate în joc.']);
    expect(en.slipsRule(3, true)).toBe('3 mistakes (a rotten fruit caught or a good one missed) end the harvest.');
    expect(ro.slipsRule(1, false)).toBe('La 1 fruct stricat prins culesul se oprește.');
  });
});

describe('the Harvest for the registry', () => {
  test('lists 24 harvests in three units, each with its goal in both languages', () => {
    expect(CATCH_GAME_ID).toBe('culesul');
    expect(CATCH_LEVELS).toHaveLength(24);
    expect(CATCH_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(CATCH_LAYOUT.flatMap((u) => u.levels)).toEqual(LEVELS.map((l) => l.id));
    expect(CATCH_LEVELS[0]!.goal).toEqual({ ro: 'Prinde 6 fructe.', en: 'Catch 6 fruit.' });
    expect(CATCH_LEVELS[14]!.goal.en).toBe(`Catch at least 20 fruit before the clock stops. ${STRINGS.en.timeLimit(40)}`);
    expect(CATCH_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(catchModule.units).toHaveLength(3);
    expect(catchModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
    expect(catchModule.endless?.difficulties[0]!.name).toEqual({ ro: 'Liniștit', en: 'Calm' });
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(CatchSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<CatchGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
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
  test('tells the other half where its basket is after every step, and goes on however much is lost, with no number of chances', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const told: number[][] = [];
    let start = () => {};
    const half = {
      side: 'left', friend: 'tup', ink: { face: '#00f', edge: '#008' }, tell: (write: (into: number[]) => void) => { const n: number[] = []; write(n); told.push(n); }, ghost: () => null,
      mine: (e: KeyboardEvent) => /^Key[QWEASD]$|^Space$/.test(e.code), step: () => {}, frame: () => {}, hold: () => {}, paused: () => () => {}, out: () => {}, pad: () => {}, getGamepads: () => [], seat: <S,>(sound: S) => sound,
    } as unknown as Half;
    render(<DuelTurn.Provider value={{ ready: (go) => { start = go; }, how: null, bar: null, half }}><CatchGame mode="endless" difficulty="classic" locale="ro" seed={9} onExit={() => {}} onFinish={onFinish} /></DuelTurn.Provider>);
    const go = (ms: number) => { for (let i = 0; i < ms; i += 250) act(() => { vi.advanceTimersByTime(250); }); };
    act(() => start());
    go(4500);
    // the arrows are the other child's
    fireEvent.keyDown(window, { key: 'ArrowRight', code: 'ArrowRight' });
    go(500);
    expect(told.at(-1)).toEqual([5, 2.3]);
    fireEvent.keyDown(window, { key: 'a', code: 'KeyA' });
    go(40_000);
    expect(told.at(-1)![0]).toBeCloseTo(told.at(-1)![1]! / 2);
    expect(told.every((n) => n.length === 2)).toBe(true);
    expect(onFinish).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /^Culesul\. Coșul e în stânga\. .* Scor \d+\.$/ })).toBeInTheDocument();
    expect(screen.queryByText(/greșeli rămase|Mai ai/)).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
