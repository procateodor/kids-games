import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultLost, resultsAsked } from '../Overlays';
import { LostAid } from '../help';
import { SHELL_STRINGS } from '../strings';
import type { FilmOf } from './film';
import { filming, noteTip } from './now';
import { FRIEND_WORDS } from './words';

const t = SHELL_STRINGS.ro;
const w = FRIEND_WORDS.ro;
const base = { t, title: 'Cer senin', heading: 'Norișorul a obosit', icon: null, hint: 'Atinge mai devreme.', score: 0, goal: null, still: true };
const other = { icon: null, title: 'Perechile', go: vi.fn() };

type S = { cfg: object; x: number; status: string };
const film: FilmOf<S> = {
  stepMs: () => 100, player: () => (s) => { s.x++; return { press: null, events: [] }; }, harm: () => 0, live: (s) => s.status === 'playing', won: () => false,
  ways: ['up'], touch: 'tap', picture: () => ({ resize: () => {}, draw: () => {} }),
};
/** A run lost, with its film. */
const lose = () => {
  const s: S = { cfg: {}, x: 0, status: 'playing' };
  for (let i = 0; i < 40; i++) filming.step(s, 100, i === 0);
  act(() => filming.lost(film as FilmOf<unknown>));
};
const card = (aid: LostAid | null, props = {}) => render(<LostAid.Provider value={aid}><ResultLost {...base} onRetry={() => {}} onExit={() => {}} {...props} /></LostAid.Provider>);
const names = () => screen.getAllByRole('button').map((b) => b.textContent);

beforeAll(() => resultsAsked);
let clock: ReturnType<typeof vi.spyOn>;
beforeEach(() => { clock = vi.spyOn(performance, 'now').mockReturnValue(10_000); });
afterEach(() => { filming.end(); noteTip(null); clock.mockRestore(); });

describe('the card of a level lost again (D-274)', () => {
  it('says and shows nothing more at the first loss', () => {
    lose();
    card({ tries: 1, friend: undefined });
    expect(names()).toEqual([t.retry, t.backToMap]);
  });

  it('shows the place from the second loss on: small, then large with the child’s turn after it', () => {
    lose();
    const onRetry = vi.fn();
    card({ tries: 2, friend: undefined }, { onRetry });
    expect(names()).toEqual([w.show, t.retry, t.backToMap]);
    expect(screen.getByRole('button', { name: t.retry })).toHaveFocus();
    clock.mockReturnValue(20_000);
    fireEvent.click(screen.getByRole('button', { name: w.show }));
    expect(screen.getByRole('heading', { name: w.watch })).toBeVisible();
    expect(screen.getByRole('button', { name: w.yourTurn })).toHaveFocus();
    clock.mockReturnValue(24_000);
    fireEvent.click(screen.getByRole('button', { name: w.back }));
    expect(screen.getByRole('button', { name: t.retry })).toBeInTheDocument();
    clock.mockReturnValue(27_000);
    fireEvent.click(screen.getByRole('button', { name: w.show }));
    clock.mockReturnValue(30_000);
    fireEvent.click(screen.getByRole('button', { name: w.yourTurn }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('without a film shows the drawing of the run’s own tip, from the second loss on; with one, only the film', async () => {
    const drawn = () => document.querySelector('[data-picture]')?.getAttribute('data-picture');
    noteTip('pairs.near');
    const first = card({ tries: 1, friend: undefined });
    expect(drawn()).toBeUndefined();
    first.unmount();
    const second = card({ tries: 2, friend: undefined });
    await waitFor(() => expect(drawn()).toBe('pairs.near'), { timeout: 5000 });
    second.unmount();
    lose();
    card({ tries: 2, friend: undefined });
    expect(names()).toContain(w.show);
    expect(drawn()).toBeUndefined();
  });

  it('has the ways on under „Mai încearcă”, with the way back where it always is', () => {
    const skip = vi.fn();
    card({ tries: 4, friend: undefined, skip, other });
    expect(names()).toEqual([t.retry, w.skip.join(''), w.other('Perechile'), t.backToMap]);
    expect(screen.getByRole('button', { name: t.retry })).toHaveFocus();
    clock.mockReturnValue(20_000);
    fireEvent.click(screen.getByRole('button', { name: new RegExp(w.skip[0]) }));
    expect(skip).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: w.other('Perechile') }));
    expect(other.go).toHaveBeenCalledTimes(1);
  });

  it('leaves the numbers out where the ways on stand, so there is less at once', () => {
    const one = card({ tries: 3, friend: undefined });
    expect(screen.getByText(t.stats.score)).toBeInTheDocument();
    one.unmount();
    card({ tries: 4, friend: undefined, skip: vi.fn(), other });
    expect(screen.queryByText(t.stats.score)).toBeNull();
  });

  it('never has more than three beside the way back, a game’s own key among them', () => {
    card({ tries: 9, friend: undefined, skip: vi.fn(), other }, { more: { label: 'Tabăra', onPress: () => {} } });
    expect(names()).toEqual([t.retry, 'Tabăra', w.skip.join(''), t.backToMap]);
  });
});
