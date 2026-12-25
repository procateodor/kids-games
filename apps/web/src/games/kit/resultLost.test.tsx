import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll } from 'vitest';
import { ResultLost, resultsAsked } from './Overlays';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const base = { t, title: 'Lanul de grâu', heading: 'Echipa se odihnește', icon: null, hint: 'Treci pe la tabără.', score: 0, goal: null, still: true };

// (the card is in a file that is asked for as a game loads: Overlays.tsx)
beforeAll(() => resultsAsked);

describe("a lost level's own key (D-197)", () => {
  it('shows two keys where a game sends none of its own, with the retry in focus', () => {
    render(<ResultLost {...base} onRetry={() => {}} onExit={() => {}} />);
    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(screen.getByRole('button', { name: t.retry })).toHaveFocus();
  });

  it("puts the game's key between the retry and the way back, and presses it", () => {
    const onPress = vi.fn();
    const onRetry = vi.fn();
    const now = vi.spyOn(performance, 'now').mockReturnValue(10_000);
    render(<ResultLost {...base} more={{ label: 'Tabăra', onPress }} onRetry={onRetry} onExit={() => {}} />);
    const keys = screen.getAllByRole('button').map((b) => b.textContent);
    expect(keys).toEqual([t.retry, 'Tabăra', t.backToMap]);
    expect(screen.getByRole('button', { name: t.retry })).toHaveFocus();
    // (a result takes no press in its first moments: kit/strayPress.ts)
    now.mockReturnValue(11_000);
    fireEvent.click(screen.getByRole('button', { name: 'Tabăra' }));
    now.mockRestore();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });
});
