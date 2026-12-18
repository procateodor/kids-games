import { act, fireEvent, render, screen } from '@testing-library/react';
import { SnakeGame } from './SnakeGame';
import { SNAKE_LEVELS, SNAKE_UNITS, SNAKE_DIFFICULTIES } from '../index';

// jsdom has no 2D canvas: the board stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('SnakeGame', () => {
  test('shows the level, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<SnakeGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Prima gustare' })).toBeInTheDocument();
    expect(screen.getByText('Mănâncă 5 mere.')).toBeInTheDocument();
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

  test('endless shows the difficulty and the best score; English works', () => {
    render(<SnakeGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
  });

  test('the board is an image with a short description', () => {
    render(<SnakeGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /Game board\. The snake is 3 long\. Score 0\. Apples 0 \/ 8\./ })).toBeInTheDocument();
  });
});

describe('exports for the games page', () => {
  test('24 levels in 3 units with titles and goals in both languages', () => {
    expect(SNAKE_LEVELS).toHaveLength(24);
    expect(SNAKE_UNITS.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(SNAKE_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Mănâncă 5 mere.', en: 'Eat 5 apples.' } });
    expect(SNAKE_LEVELS.find((l) => l.id === 'u2-1')!.features).toEqual(['portals']);
    expect(SNAKE_LEVELS.find((l) => l.id === 'u3-8')!.features).toEqual(['portals', 'powerUps', 'poison', 'patrollers', 'timer']);
    expect(SNAKE_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(SNAKE_DIFFICULTIES.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});

describe('strings', () => {
  test('time limits read naturally', async () => {
    const { STRINGS, roCount } = await import('../strings');
    expect(STRINGS.ro.timeLimit(60)).toBe('Ai un minut.');
    expect(STRINGS.ro.timeLimit(75)).toBe('Ai un minut și 15 secunde.');
    expect(STRINGS.ro.timeLimit(150)).toBe('Ai 2 minute și jumătate.');
    expect(STRINGS.ro.timeLimit(45)).toBe('Ai 45 de secunde.');
    expect(STRINGS.en.timeLimit(150)).toBe('You have 2 and a half minutes.');
    expect([roCount(1, 'măr', 'mere'), roCount(5, 'măr', 'mere'), roCount(20, 'măr', 'mere'), roCount(101, 'măr', 'mere')])
      .toEqual(['1 măr', '5 mere', '20 de mere', '101 mere']);
  });
});
