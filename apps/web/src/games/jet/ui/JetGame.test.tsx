import { act, fireEvent, render, screen } from '@testing-library/react';
import { JET_LAYOUT, JET_LEVELS, jetModule } from '../index';
import { JetGame } from './JetGame';

// jsdom has no 2D canvas: the road stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('JetGame', () => {
  test('shows the road, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<JetGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Pornește motoarele' })).toBeInTheDocument();
    expect(screen.getByText('Condu 100 de metri, până la linia de sosire.')).toBeInTheDocument();
    expect(screen.getByText('Adună 9 căpșuni')).toBeInTheDocument();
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

  test('the road says where the car is; a thruster held during the countdown is let go by a pause', () => {
    vi.useFakeTimers();
    render(<JetGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Drumul\. Mașina este la mijlocul drumului\. Scor 0\. Drum 0 \/ 100\./ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('img', { name: /^Drumul, în pauză\. Mașina este la mijlocul drumului\./ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('on a level lost before, the first bump says the road calms down; on a first try it does not (D-239)', () => {
    for (const help of [0, 1]) {
      vi.useFakeTimers();
      const { unmount } = render(<JetGame mode="adventure" levelId="u2-1" locale="ro" help={help} onExit={() => {}} onFinish={() => {}} />);
      fireEvent.click(screen.getByRole('button', { name: 'Start' }));
      let said = false;
      for (let i = 0; i < 60 && !said; i++) { act(() => { vi.advanceTimersByTime(250); }); said = screen.queryAllByText('Drumul se liniștește!').length > 0; }
      expect(said).toBe(help > 0);
      unmount();
      vi.useRealTimers();
    }
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<JetGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Very fast, with narrow gates that move.')).toBeInTheDocument();
  });
});

describe('what the registry is handed', () => {
  test('24 roads in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(JET_LEVELS).toHaveLength(24);
    expect(JET_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Condu 100 de metri, până la linia de sosire.', en: 'Drive 100 metres, to the finish line.' } });
    expect(JET_LEVELS.find((l) => l.id === 'u1-7')!.goal).toEqual({ ro: 'Adună 35 de căpșuni.', en: 'Gather 35 strawberries.' });
    expect(JET_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(JET_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(JET_LAYOUT.flatMap((u) => u.levels)).toEqual(JET_LEVELS.map((l) => l.id));
    expect(jetModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(jetModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
