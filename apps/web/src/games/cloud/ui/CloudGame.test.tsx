import { act, fireEvent, render, screen } from '@testing-library/react';
import { CLOUD_LAYOUT, CLOUD_LEVELS, cloudModule } from '../index';
import { CloudGame } from './CloudGame';

// jsdom has no 2D canvas: the sky stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('CloudGame', () => {
  test('shows the sky, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<CloudGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul zbor' })).toBeInTheDocument();
    expect(screen.getByText('Zboară 60 de metri, până la linia de sosire.')).toBeInTheDocument();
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

  test('the sky says where Nori is; Space is the game\'s own key and does not pause it', () => {
    vi.useFakeTimers();
    render(<CloudGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Cerul\. Nori este la mijlocul cerului\. Scor 0\. Zbor 0 \/ 60\./ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3200); });
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('img', { name: /^Cerul, în pauză\./ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('on a level lost before, the first bump says the sky calms down; on a first try it does not (D-239)', () => {
    for (const help of [0, 1]) {
      vi.useFakeTimers();
      const { unmount } = render(<CloudGame mode="adventure" levelId="u2-1" locale="ro" help={help} onExit={() => {}} onFinish={() => {}} />);
      fireEvent.click(screen.getByRole('button', { name: 'Start' }));
      let said = false;
      for (let i = 0; i < 60 && !said; i++) { act(() => { vi.advanceTimersByTime(250); }); said = screen.queryAllByText('Cerul se liniștește!').length > 0; }
      expect(said).toBe(help > 0);
      unmount();
      vi.useRealTimers();
    }
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<CloudGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('A fast flight, with trees that sway.')).toBeInTheDocument();
  });
});

describe('what the registry is handed', () => {
  test('24 skies in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(CLOUD_LEVELS).toHaveLength(24);
    expect(CLOUD_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Zboară 60 de metri, până la linia de sosire.', en: 'Fly 60 metres, to the finish line.' } });
    expect(CLOUD_LEVELS.find((l) => l.id === 'u1-7')!.goal).toEqual({ ro: 'Adună 30 de picături.', en: 'Gather 30 raindrops.' });
    expect(CLOUD_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(CLOUD_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(CLOUD_LAYOUT.flatMap((u) => u.levels)).toEqual(CLOUD_LEVELS.map((l) => l.id));
    expect(cloudModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(cloudModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
