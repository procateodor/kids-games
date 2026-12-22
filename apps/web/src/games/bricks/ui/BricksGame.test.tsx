import { act, fireEvent, render, screen } from '@testing-library/react';
import { BRICKS_LAYOUT, BRICKS_LEVELS, bricksModule } from '../index';
import { BricksGame } from './BricksGame';

// jsdom has no 2D canvas: the field stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

describe('BricksGame', () => {
  test('shows the wall, its goal and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<BricksGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Prima minge' })).toBeInTheDocument();
    expect(screen.getByText('Dărâmă tot zidul: 12 cuburi.')).toBeInTheDocument();
    expect(screen.getByText('Fă 160 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Nu scăpa nicio minge')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Zidul. Au rămas 12 cuburi. 3 mingi. Scor 0.' })).toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(3000); });
    // Space is the serve here, so it does not pause; Escape does
    fireEvent.keyDown(window, { key: ' ' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Zidul, în pauză\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('a sinking wall says so; a boss allows one ball lost', () => {
    render(<BricksGame mode="adventure" levelId="u3-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'The Great Wall' })).toBeInTheDocument();
    expect(screen.getByText('The wall comes down a row every 18 seconds.')).toBeInTheDocument();
    expect(screen.getByText('Miss one ball at most')).toBeInTheDocument();
  });

  test('endless shows the difficulty and the best score; the paddles open with stars', () => {
    render(<BricksGame mode="endless" difficulty="turbo" bestScore={420} locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Endless · Turbo' })).toBeInTheDocument();
    expect(screen.getAllByText('Best: 420').length).toBeGreaterThan(0);
    expect(screen.getByText('A fast ball, a small paddle and walls that come down at you.')).toBeInTheDocument();
    const paddles = screen.getByRole('radiogroup', { name: 'Your paddle' });
    expect(paddles).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Plank' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'The Leaf. Opens at 12 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
  });

  test('with no hearts left, the pause menu’s restart asks for hearts instead', () => {
    vi.useFakeTimers();
    const onOutOfHearts = vi.fn();
    render(<BricksGame mode="adventure" levelId="u1-1" locale="ro" hearts={0} onOutOfHearts={onOutOfHearts} onExit={() => {}} onFinish={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'De la capăt' }));
    expect(onOutOfHearts).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('the Wall for the registry', () => {
  test('lists 24 walls in three units, each with its goal in both languages', () => {
    expect(BRICKS_LEVELS).toHaveLength(24);
    expect(BRICKS_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8]);
    expect(BRICKS_LEVELS[0]!.goal).toEqual({ ro: 'Dărâmă tot zidul: 12 cuburi.', en: 'Bring the whole wall down: 12 blocks.' });
    expect(BRICKS_LEVELS[16]!.goal.ro).toContain('coboară');
    expect(bricksModule.units).toHaveLength(3);
    expect(bricksModule.endless?.difficulties.map((d) => d.id)).toEqual(['calm', 'classic', 'turbo']);
  });
});
