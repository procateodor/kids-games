import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAMES, type GameModule } from '@/games/registry';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { GamePage, forgetShown } from './GamePage';

const game = GAMES.find((g) => g.id === 'livada')!;
let module: GameModule;
const scrolled = vi.fn();
beforeAll(async () => {
  Element.prototype.scrollIntoView = scrolled;
  [module] = await Promise.all([game.load(), import('./Meet')]);
});
beforeEach(() => { scrolled.mockClear(); forgetShown(); });
afterEach(() => act(() => { useGamificationStore.getState().reset(); useSettings.setState({ reducedMotion: 'system' }); }));

const page = () => render(<MemoryRouter initialEntries={['/jocuri/livada/']}><GamePage game={game} module={module} /></MemoryRouter>);
const meet = () => document.querySelector('[data-meet=livada]');
const twoFrames = () => act(async () => { for (let i = 0; i < 3; i++) await new Promise((go) => requestAnimationFrame(go)); });

describe('a first meeting with a game', () => {
  it('shows it moving and one key that starts it, in place of the zeros; the page stays at its top', async () => {
    page();
    await waitFor(() => expect(meet()).not.toBeNull());
    expect(screen.getByText('Joc nou')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Joacă Livada' })).toHaveAttribute('href', '/joaca/livada/nivel/urmatorul');
    expect(meet()).toHaveTextContent(game.tagline.ro);
    expect(screen.queryByRole('heading', { name: 'Progresul tău' })).toBeNull();
    const picture = document.querySelector<HTMLImageElement>('[data-clip]')!;
    expect(picture.className).toContain('opacity-0');
    fireEvent.load(picture);
    expect(picture.className).not.toContain('opacity-0');
    await twoFrames();
    expect(scrolled).not.toHaveBeenCalled();
  });

  it('a tap on the picture makes the friend hop and the key that starts it bounce; it starts nothing by itself', async () => {
    const led: Keyframe[][] = [];
    const animate = function (this: Element, frames: Keyframe[]) { if (this.matches('a')) led.push(frames); return { cancel: () => {}, finished: Promise.resolve() }; };
    Object.defineProperties(Element.prototype, { animate: { configurable: true, value: animate }, getAnimations: { configurable: true, value: () => [] } });
    try {
      page();
      await waitFor(() => expect(meet()).not.toBeNull());
      const face = document.querySelector('[data-meet] [data-buddy] [data-part=head]')!;
      const before = face.innerHTML;
      fireEvent.click(document.querySelector('[data-clip]')!);
      expect(led).toHaveLength(1);
      expect(face.innerHTML, 'the friend beams').not.toBe(before);
      expect(screen.getByRole('link', { name: 'Joacă Livada' })).toBeInTheDocument();
      // with motion off nothing moves: the key is only ringed for a moment
      act(() => useSettings.setState({ reducedMotion: 'on' }));
      fireEvent.click(meet()!.firstElementChild!);
      expect([led.length, led[1]![0]!.transform, led[1]![0]]).toEqual([2, undefined, led[1]![1]]);
    } finally { for (const k of ['animate', 'getAnimations']) Reflect.deleteProperty(Element.prototype, k); }
  });

  it('with motion off the picture stands still', async () => {
    const draw = vi.fn();
    HTMLCanvasElement.prototype.getContext = (() => ({ drawImage: draw })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    act(() => useSettings.setState({ reducedMotion: 'on' }));
    page();
    await waitFor(() => expect(meet()).not.toBeNull());
    expect(document.querySelector('[data-clip]')).toBeNull();
    fireEvent.load([...meet()!.querySelectorAll('img')].at(-1)!);
    expect(draw).toHaveBeenCalledTimes(1);
  });

  it('gives way to the child’s own progress once a level is won', async () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { livada: { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} } } } }));
    page();
    expect(meet()).toBeNull();
    expect(screen.queryByText('Joc nou')).toBeNull();
    expect(screen.getByText('Niveluri').closest('div')).toHaveTextContent('1/24');
    await twoFrames();
    expect(scrolled).toHaveBeenCalled();
  });

  it('„Înapoi la hartă” after a first level lost shows the map, though the page is still a first meeting', async () => {
    for (const reducedMotion of ['off', 'on'] as const) {
      act(() => useSettings.setState({ reducedMotion }));
      forgetShown();
      const { unmount } = render(<MemoryRouter initialEntries={[{ pathname: '/jocuri/livada/', state: { level: 'u1-1' } }]}><GamePage game={game} module={module} /></MemoryRouter>);
      await waitFor(() => expect(meet()).not.toBeNull());
      await twoFrames();
      expect(scrolled).toHaveBeenCalledExactlyOnceWith({ block: 'center', behavior: reducedMotion === 'on' ? 'auto' : 'smooth' });
      expect(scrolled.mock.contexts[0]).toHaveAttribute('data-path-id', 'u1-1');
      scrolled.mockClear();
      unmount();
    }
  });

  it('the browser’s back and forward leave the page where it was', async () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { livada: { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} } } } }));
    const router = createMemoryRouter([{ path: '/jocuri/livada/', element: <GamePage game={game} module={module} /> }, { path: '/joaca', element: null }], { initialEntries: ['/jocuri/livada/'] });
    render(<RouterProvider router={router} />);
    await act(() => router.navigate('/joaca'));
    scrolled.mockClear();
    await act(() => router.navigate(-1));
    await twoFrames();
    expect(document.querySelector('[data-path-id]')).not.toBeNull();
    expect(scrolled).not.toHaveBeenCalled();
    // and a link to it goes to the level to play, as before
    await act(() => router.navigate('/joaca'));
    await act(() => router.navigate('/jocuri/livada/'));
    await twoFrames();
    expect(scrolled).toHaveBeenCalled();
  });

  it('the browser’s back after a level won goes to that level, and keeps it in sight as later cards push it down', async () => {
    let grow = () => {};
    vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { this.cb = cb; } cb: () => void; observe(el: Element) { if (el.matches('main')) grow = this.cb; } unobserve() {} disconnect() { if (grow === this.cb) grow = () => {}; } });
    const won = (n: number) => act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { livada: { levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, { stars: 2, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} } } } }));
    try {
      won(1);
      const router = createMemoryRouter([{ path: '/jocuri/livada/', element: <main><GamePage game={game} module={module} /></main> }, { path: '/joaca', element: null }], { initialEntries: ['/jocuri/livada/'] });
      render(<RouterProvider router={router} />);
      await act(() => router.navigate('/joaca'));
      won(2);
      scrolled.mockClear();
      await act(() => router.navigate(-1));
      await twoFrames();
      expect(scrolled).toHaveBeenCalledTimes(1);
      expect(scrolled.mock.contexts[0]).toHaveAttribute('data-path-id', 'u1-2');
      // a card comes in over the path: the level is brought back
      const tall = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(900);
      act(() => grow());
      expect(scrolled).toHaveBeenCalledTimes(2);
      // once the child has touched the page, it stays where they take it
      fireEvent.pointerDown(document.body);
      tall.mockReturnValue(1000);
      act(() => grow());
      expect(scrolled).toHaveBeenCalledTimes(2);
      tall.mockRestore();
    } finally { vi.unstubAllGlobals(); }
  });

  it('the pictures are light, and each is of a game there is', () => {
    const dir = join(import.meta.dirname, 'clips');
    const files = readdirSync(dir);
    for (const g of GAMES) expect(files.includes(`${g.id}.avif`) || (files.includes(`${g.id}.ro.avif`) && files.includes(`${g.id}.en.avif`)), g.id).toBe(true);
    for (const f of files) {
      expect(GAMES.map((g) => g.id), f).toContain(f.split('.')[0]);
      expect(f).toMatch(/^[a-z]+(\.(ro|en))?\.avif$/);
      expect(statSync(join(dir, f)).size, f).toBeLessThan(100 * 1024);
    }
  });
});
