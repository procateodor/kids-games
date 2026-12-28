import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResultLost, resultsAsked } from '../Overlays';
import '@/platform/audio/speaker';
import { useSettings } from '@/platform/settings/settingsStore';
import { LostAid } from '../help';
import { SHELL_STRINGS } from '../strings';
import { Film } from './Film';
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

describe('the tip after a loss, for a child who cannot read', () => {
  const said: string[] = [];
  const cancel = vi.fn();
  beforeEach(() => {
    said.length = 0;
    cancel.mockClear();
    vi.stubGlobal('speechSynthesis', { getVoices: () => [{ lang: 'ro-RO', localService: true, default: true }], speak: (u: { text: string }) => { said.push(u.text); }, cancel, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
    useSettings.setState({ muted: false, voiceEnabled: true, voiceVolume: 1 });
  });
  afterEach(() => { vi.unstubAllGlobals(); useSettings.getState().reset(); });

  it('is said at the first loss already, once, and stops as the child goes on', async () => {
    const shown = card({ tries: 1, friend: undefined });
    await waitFor(() => expect(said).toHaveLength(1), { timeout: 5000 });
    expect(said[0]).toBe('Norișorul a obosit. Atinge mai devreme.');
    shown.rerender(<LostAid.Provider value={{ tries: 1, friend: undefined }}><ResultLost {...base} onRetry={() => {}} onExit={() => {}} /></LostAid.Provider>);
    expect(said).toHaveLength(1);
    cancel.mockClear();
    shown.unmount();
    expect(cancel).toHaveBeenCalled();
  });
  it('is not said with the sound off', async () => {
    useSettings.setState({ muted: true });
    card({ tries: 1, friend: undefined });
    await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
    expect(said).toEqual([]);
  });
});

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

  it('looks again from the beginning at every round: a picture of its own for each, laid out before it is drawn', () => {
    const raf: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => raf.push(f));
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
    const pictures: string[][] = [];
    const picture = () => { const did: string[] = []; pictures.push(did); return { resize: () => { did.push('resize'); }, draw: (s: S) => { did.push(`${s.x}`); } }; };
    const from: S = { cfg: {}, x: 7, status: 'playing' };
    render(<Film shot={{ film: { ...film, picture } as FilmOf<unknown>, from, ms: 500 }} still={false} rounds={3} />);
    for (let i = 0, now = 0; raf.length && i < 400; i++) raf.shift()!(now += 50);
    expect(pictures).toHaveLength(3);
    for (const did of pictures) expect(did.slice(0, 2)).toEqual(['resize', '7']);
    expect(pictures[0]!.at(-1)).toBe('12');
    expect(from.x).toBe(7);
    width.mockRestore();
    height.mockRestore();
    vi.unstubAllGlobals();
  });

  it.each([[false, 2], [true, 0]])('goes over from a round into the next softly, the last picture fading on top (motion off: %s)', (still, times) => {
    const raf: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => raf.push(f));
    const drawn = vi.fn();
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: drawn } as never);
    const picture = () => ({ resize: () => {}, draw: () => {}, hand: () => ({ x: 20, y: 195, down: true }) });
    const { container } = render(<Film shot={{ film: { ...film, touch: 'board', picture } as FilmOf<unknown>, from: { cfg: {}, x: 7, status: 'playing' }, ms: 500 }} still={still} rounds={3} />);
    for (let i = 0, now = 0; raf.length && i < 400; i++) raf.shift()!(now += 50);
    expect(drawn).toHaveBeenCalledTimes(times);
    // the hand is no part of what the frame cuts off
    expect(container.querySelector('svg')!.closest('.overflow-hidden')).toBeNull();
    context.mockRestore();
    vi.unstubAllGlobals();
  });

  it('without a film shows the drawing of the run’s own tip, from the second loss on; with one, only the film', async () => {
    const drawn = () => document.querySelector('[data-picture]')?.getAttribute('data-picture');
    noteTip('pairs.near');
    const first = card({ tries: 1, friend: undefined });
    expect(drawn()).toBeUndefined();
    first.unmount();
    const second = card({ tries: 2, friend: undefined });
    // (its place is there from the card's first picture: the keys under it do not move when it comes)
    expect(document.querySelector('[data-tip-picture]')).toHaveClass('h-23', 'w-34');
    await waitFor(() => expect(drawn()).toBe('pairs.near'), { timeout: 5000 });
    second.unmount();
    noteTip('pairs.nothing');
    const bare = card({ tries: 2, friend: undefined });
    await waitFor(() => expect(document.querySelector('[data-tip-picture]')).toBeNull(), { timeout: 5000 });
    bare.unmount();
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
    // (the way on is next to trying again; the game's own key shares the last row with the way back, so all four are on a small phone)
    expect(names()).toEqual([t.retry, w.skip.join(''), 'Tabăra', t.backToMap]);
  });
});
