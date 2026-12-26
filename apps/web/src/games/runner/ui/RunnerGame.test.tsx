import { act, fireEvent, render, screen } from '@testing-library/react';
import { RUNNER_LAYOUT, RUNNER_LEVELS, runnerModule } from '../index';
import { RunnerGame } from './RunnerGame';

beforeEach(() => { localStorage.clear(); });

describe('RunnerGame', () => {
  test('shows the path, its goal, its star rules and who runs before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<RunnerGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primii pași' })).toBeInTheDocument();
    expect(screen.getByText('Aleargă 220 de metri, până la linia de sosire.')).toBeInTheDocument();
    expect(screen.getByText('Adună 35 de morcovi')).toBeInTheDocument();
    expect(screen.getByText('1.400 de puncte fără să te împiedici')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Țup' })).toBeChecked();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a path whose goal is to gather asks for a time for its second star', () => {
    render(<RunnerGame mode="adventure" levelId="u1-2" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText('Adună 60 de morcovi.')).toBeInTheDocument();
    expect(screen.getByText('Termină în cel mult 50 de secunde')).toBeInTheDocument();
  });

  test('the child picks who runs, by a tap or the arrows, and the choice is kept for next time', () => {
    const { unmount } = render(<RunnerGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'Cine aleargă?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Martinel' }));
    expect(screen.getByRole('radio', { name: 'Martinel' })).toBeChecked();
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Martinel' }), { key: 'ArrowRight' });
    expect(screen.getByRole('radio', { name: 'Oac' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Oac' })).toHaveFocus();
    unmount();
    render(<RunnerGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('radio', { name: 'Oac' })).toBeChecked();
  });

  test('the path says who runs and where; Space jumps and does not pause; P pauses', () => {
    vi.useFakeTimers();
    render(<RunnerGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Poteca\. Țup aleargă pe mijloc\. .* Scor 0\. Drum 0 \/ 220\./ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    act(() => { vi.advanceTimersByTime(3200); });
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog', { name: 'Pauză' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'P' });
    expect(screen.getByRole('img', { name: /^Poteca, în pauză\./ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<RunnerGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('A fast dash, with rolling logs and hedgehogs on the path.')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Who runs?' })).toBeInTheDocument();
  });
});

describe('what the registry is handed', () => {
  test('24 paths in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(RUNNER_LEVELS).toHaveLength(24);
    expect(RUNNER_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Aleargă 220 de metri, până la linia de sosire.', en: 'Run 220 metres, to the finish line.' } });
    expect(RUNNER_LEVELS.find((l) => l.id === 'u1-2')!.goal).toEqual({ ro: 'Adună 60 de morcovi.', en: 'Gather 60 carrots.' });
    expect(RUNNER_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(RUNNER_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(RUNNER_LAYOUT.flatMap((u) => u.levels)).toEqual(RUNNER_LEVELS.map((l) => l.id));
    expect(runnerModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(runnerModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
