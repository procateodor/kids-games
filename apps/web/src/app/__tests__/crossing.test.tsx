import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, Link, Outlet, RouterProvider, useNavigate } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '@/games/registry';
import { renderWithI18n } from '@/test/i18n';
import { Crossing } from '../Crossing';
import { RouteError } from '../ErrorBoundary';
import { routes } from '../router';

const wait = (ms: number) => act(() => new Promise<void>((r) => { setTimeout(r, ms); }));

function Door() {
  const go = useNavigate();
  return <><Link to="/poiana">Poiana</Link><button type="button" onClick={() => go('/poiana')}>Intră</button></>;
}
/** A page whose code comes when `arrive` is called (or at once). */
const world = async (late: boolean) => {
  let arrive = () => {};
  const coming = late ? new Promise<void>((r) => { arrive = r; }) : Promise.resolve();
  const router = createMemoryRouter([{
    element: <><Outlet /><Crossing /></>,
    children: [
      { path: '/', element: <Door /> },
      { path: '/poiana', lazy: async () => { await coming; return { Component: () => <h1>Am ajuns</h1> }; } },
    ],
  }]);
  await renderWithI18n(<RouterProvider router={router} />);
  return () => act(async () => { arrive(); await coming; });
};

describe('on the way to a page that is still loading', () => {
  for (const [what, name] of [['link', 'Poiana'], ['button', 'Intră']] as const) {
    it(`the pressed ${what} stays down and the wait is told, until the page is there`, async () => {
      const arrive = await world(true);
      const key = screen.getByRole(what, { name });
      fireEvent.click(key);
      await waitFor(() => expect(key).toHaveAttribute('data-pressed', 'true'));
      expect(screen.queryByRole('status')).toBeNull();
      expect(await screen.findByRole('status')).toHaveTextContent('Se încarcă');
      await arrive();
      expect(await screen.findByRole('heading', { name: 'Am ajuns' })).toBeInTheDocument();
      expect(key).not.toHaveAttribute('data-pressed');
      await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    });
  }

  it('a page that comes at once shows no wait', async () => {
    await world(false);
    fireEvent.click(screen.getByRole('link', { name: 'Poiana' }));
    expect(await screen.findByRole('heading', { name: 'Am ajuns' })).toBeInTheDocument();
    await wait(250);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('a page whose code could not come', () => {
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const broken = async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const router = createMemoryRouter([{ path: '/', lazy: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')), errorElement: <RouteError />, HydrateFallback: () => null }]);
    await renderWithI18n(<RouterProvider router={router} />);
  };

  it('without the internet says so, and opens by itself once the net is back', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    await broken();
    expect(await screen.findByRole('heading', { name: 'Nu e internet acum.' })).toBeInTheDocument();
    expect(screen.getByText(/Se deschide singură când revine internetul/)).toBeInTheDocument();
    // one way on, and no „try again” that cannot work yet
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(reload).not.toHaveBeenCalled();
    act(() => { window.dispatchEvent(new Event('online')); });
    expect(reload).toHaveBeenCalledOnce();
  });

  it('with the internet it is a fault of ours, with a key to try again', async () => {
    await broken();
    expect(await screen.findByRole('button', { name: /Reîncarcă/ })).toBeInTheDocument();
    expect(screen.queryByText('Nu e internet acum.')).toBeNull();
  });

  it('a game that could not come opens at the next try', async () => {
    const game = GAMES[0]!;
    const load = vi.spyOn(game, 'load').mockRejectedValueOnce(new TypeError('Failed to fetch dynamically imported module')).mockResolvedValue({ levels: [] } as never);
    interface Place { path?: string; lazy?: () => Promise<unknown>; children?: Place[] }
    const all = (list: Place[]): Place[] => list.flatMap((r) => [r, ...all(r.children ?? [])]);
    const root = { children: all(routes as unknown as Place[]) };
    const play = root.children.find((r) => r.path === `/joaca/${game.slug}/nivel/:levelId`)!.lazy!;
    await expect(play()).rejects.toThrow('Failed to fetch');
    await expect(play()).resolves.toHaveProperty('Component');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
