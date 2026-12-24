import { act, fireEvent, render, screen } from '@testing-library/react';
import { ROCKET_LAYOUT, ROCKET_LEVELS, rocketModule } from '../index';
import { RocketGame } from './RocketGame';

// jsdom has no 2D canvas: the sky stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('RocketGame', () => {
  test('shows the flight, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<RocketGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Decolarea' })).toBeInTheDocument();
    expect(screen.getByText('Zboară 39 de metri și aterizează pe platformă.')).toBeInTheDocument();
    expect(screen.getByText('Prinde 6 licurici')).toBeInTheDocument();
    expect(screen.getByText('Nu te lovi tare de nimic')).toBeInTheDocument();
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

  test('the sky says where the rocket is, and pausing says so; the thruster keys are the game’s while it runs', () => {
    vi.useFakeTimers();
    render(<RocketGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('img', { name: /^Cerul\. Racheta a zburat 0 metri\. Scor 0\. Drum 0 \/ 39\./ })).toBeInTheDocument();
    // before the start the arrows are the page's own
    expect(fireEvent.keyDown(window, { key: 'ArrowLeft' })).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    // from the countdown on they fire the thrusters (the default is prevented, so the page does not scroll)
    expect(fireEvent.keyDown(window, { key: 'ArrowLeft' })).toBe(false);
    expect(fireEvent.keyDown(window, { key: 'd' })).toBe(false);
    fireEvent.keyUp(window, { key: 'ArrowLeft' });
    fireEvent.keyUp(window, { key: 'd' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('img', { name: /^Cerul, în pauză\. Racheta a zburat 0 metri\./ })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('endless shows the difficulty and the best score; English works', () => {
    render(<RocketGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('Narrow openings, and many burrs that move.')).toBeInTheDocument();
  });

  test('with help, a flight against the clock says the time it really has, and tells of it as it starts', () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<RocketGame mode="adventure" levelId="u1-7" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog')).toHaveTextContent('Ai un minut.');
    unmount();
    const again = render(<RocketGame mode="adventure" levelId="u1-7" locale="ro" help={2} onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog')).toHaveTextContent('Ai un minut și 40 de secunde.');
    expect(container).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    // (each number of the countdown sets the next one's timer)
    for (let i = 0; i < 60 && !again.container.textContent!.includes('Ai mai mult timp!'); i++) act(() => { vi.advanceTimersByTime(50); });
    expect(again.container).toHaveTextContent('Ai mai mult timp!');
    vi.useRealTimers();
  });

  test('an unknown level is an error, not a blank sky', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<RocketGame mode="adventure" levelId="nope" locale="ro" onExit={() => {}} onFinish={() => {}} />)).toThrow(/unknown level/);
    quiet.mockRestore();
  });
});

describe('what the registry is handed', () => {
  test('24 flights in 3 units with titles and goals in both languages, and the order they open in', () => {
    expect(ROCKET_LEVELS).toHaveLength(24);
    expect(ROCKET_LEVELS[0]).toMatchObject({ id: 'u1-1', unit: 1, index: 1, boss: false, goal: { ro: 'Zboară 39 de metri și aterizează pe platformă.', en: 'Fly 39 metres and land on the pad.' } });
    expect(ROCKET_LEVELS.find((l) => l.id === 'u1-7')!.goal).toEqual({ ro: 'Prinde 20 de licurici. Ai un minut.', en: 'Catch 20 fireflies. You have one minute.' });
    expect(ROCKET_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual(['u1-8', 'u2-8', 'u3-8']);
    expect(ROCKET_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(ROCKET_LAYOUT.flatMap((u) => u.levels)).toEqual(ROCKET_LEVELS.map((l) => l.id));
    expect(rocketModule.units.map((u) => u.unit)).toEqual([1, 2, 3]);
    expect(rocketModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
