import { act, fireEvent, render, screen } from '@testing-library/react';
import { HIGHWAY_LAYOUT, HIGHWAY_LEVELS, highwayModule } from '../index';
import { HighwayGame } from './HighwayGame';

// jsdom has no 2D canvas: the road stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('HighwayGame', () => {
  test('shows the road, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<HighwayGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Pornim!' })).toBeInTheDocument();
    expect(screen.getByText('Condu 120 de metri, până la linia de sosire.')).toBeInTheDocument();
    expect(screen.getByText('Adună 6 morcovi')).toBeInTheDocument();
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

  test('the left and right keys change lane, and the road says where the car is', () => {
    vi.useFakeTimers();
    render(<HighwayGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Drumul\. Mașina este pe banda 2 din 3\. Scor 0\. Drum 0 \/ 120\./ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    // the car may line up during the countdown; pausing reads the road out again
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('img', { name: /^Drumul, în pauză\. Mașina este pe banda 1 din 3\./ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<HighwayGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Five lanes, very fast, with cars that change lane.')).toBeInTheDocument();
  });
});

describe('what the registry is handed', () => {
  test('24 roads in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(HIGHWAY_LEVELS).toHaveLength(24);
    expect(HIGHWAY_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Condu 120 de metri, până la linia de sosire.', en: 'Drive 120 metres, to the finish line.' } });
    expect(HIGHWAY_LEVELS.find((l) => l.id === 'u1-7')!.goal).toEqual({ ro: 'Adună 18 morcovi. Ai un minut.', en: 'Gather 18 carrots. You have one minute.' });
    expect(HIGHWAY_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(HIGHWAY_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(HIGHWAY_LAYOUT.flatMap((u) => u.levels)).toEqual(HIGHWAY_LEVELS.map((l) => l.id));
    expect(highwayModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(highwayModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
