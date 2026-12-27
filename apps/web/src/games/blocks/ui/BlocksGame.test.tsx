import { act, fireEvent, render, screen } from '@testing-library/react';
import { BLOCKS_LAYOUT, BLOCKS_LEVELS, blocksModule } from '../index';
import { BlocksGame } from './BlocksGame';
import { BlocksSound } from './sound';

// jsdom has no 2D canvas: the plot stays blank and the rest of the game (the keys included) still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** How many of the 64 places the plot's description says are taken. */
const takenIn = (label: string) => Number(/(\d+) (?:din|of) 64/.exec(label)?.[1] ?? -1);
/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 8; i++) act(() => { vi.advanceTimersByTime(400); }); };
const plotLabel = () => screen.getByRole('img', { name: /^(Grădina|The plot)/ }).getAttribute('aria-label') ?? '';

describe('BlocksGame', () => {
  test('shows the plot, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<BlocksGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul rând' })).toBeInTheDocument();
    expect(screen.getByText('Culege 2 rânduri.')).toBeInTheDocument();
    expect(screen.getByText('Termină cu cel mult 6 petice')).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    expect(plotLabel()).toMatch(/^Grădina, în pauză:/);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    countDown();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('the plot says how full it is and what is offered; the keys take a patch, move it, plant it and put it back', () => {
    vi.useFakeTimers();
    render(<BlocksGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(plotLabel()).toMatch(/^Grădina: 14 din 64 de locuri sunt ocupate\. Petice: [^.]+\. Scor 0\. Rânduri 0 \/ 2\./);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    // Escape with a patch in hand puts it back and does not pause
    fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByText(/^În mână: /)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Petic pus înapoi.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    // the arrows take the first patch and move it; Enter plants it at the next step
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(screen.getByText(/^Rândul \d, coloana \d/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Enter' });
    act(() => { vi.advanceTimersByTime(100); });
    expect(screen.getByText(/^Plantat: /)).toBeInTheDocument();
    expect(takenIn(plotLabel())).toBeGreaterThan(14);
    vi.useRealTimers();
  });

  test('the third step of help after losing is one more than the second, and says so', () => {
    vi.useFakeTimers();
    render(<BlocksGame mode="adventure" levelId="u1-7" locale="ro" onExit={() => {}} onFinish={() => {}} help={3} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    expect(screen.getAllByText('3 ajutoare!').length).toBeGreaterThan(0);
    // (a pill of a word and its number: the word gives way where the bar is full, so they are two pieces of text)
    expect(screen.getAllByText((_, el) => el?.tagName === 'SPAN' && el.textContent === 'Curățenie ×2').length).toBeGreaterThan(0);
    vi.useRealTimers();
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<BlocksGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} seed={3} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Large patches, and a plot that starts with weeds.')).toBeInTheDocument();
    expect(plotLabel()).toMatch(/^The plot: 7 of 64 places are taken, 6 weeds among them\. Sunflowers: row [2-7], column [2-7]\. Patches: /);
  });

  test('with the bot at the controls a level is played to its end', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<BlocksGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={onFinish} autopilot />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 40 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(500); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3 });
    vi.useRealTimers();
  });
});

describe('what the registry is handed', () => {
  test('24 plots in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(BLOCKS_LEVELS).toHaveLength(24);
    expect(BLOCKS_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Culege 2 rânduri.', en: 'Pick 2 rows.' } });
    expect(BLOCKS_LEVELS.find((l) => l.id === 'u2-2')!.goal).toEqual({ ro: 'Scoate toate cele 4 buruieni. Ai 18 petice.', en: 'Pull out all 4 weeds. You have 18 patches.' });
    // one word for what is picked, all through the game, and one a child knows
    expect(JSON.stringify([BLOCKS_LEVELS, blocksModule.units, blocksModule.endless])).not.toMatch(/\bstrat|brazd|\bbeds?\b|furrow/i);
    // (and nothing is named that the garden does not have)
    expect(JSON.stringify(BLOCKS_LEVELS)).not.toMatch(/bolovan|pietr|boulder|stone/i);
    expect(BLOCKS_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(BLOCKS_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(BLOCKS_LAYOUT.flatMap((u) => u.levels)).toEqual(BLOCKS_LEVELS.map((l) => l.id));
    expect(blocksModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(blocksModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});

describe('the record of an endless run', () => {
  const play = (bestScore: number) => {
    vi.useFakeTimers();
    const record = vi.spyOn(BlocksSound.prototype, 'record');
    const onFinish = vi.fn();
    render(<BlocksGame mode="endless" difficulty="calm" seed={5} locale="ro" bestScore={bestScore} autopilot onExit={() => {}} onFinish={onFinish} />);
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
