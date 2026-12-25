import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ComponentType } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithI18n } from '@/test/i18n';
import { useLate } from './late';
import { ToastHost } from './Toast';
import { showToast, useToasts } from './toastStore';

vi.mock('./toast/SonnerHost', () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));

const told = () => useToasts.getState().queue.map((q) => q.text);
afterEach(() => { vi.restoreAllMocks(); useToasts.setState({ queue: [] }); });

describe('a panel whose code comes with the first press', () => {
  const Panel = () => <p>Panoul</p>;
  function Page({ load }: { load: () => Promise<{ default: ComponentType }> }) {
    const { Part, coming, ask } = useLate(load);
    return <><h1>Pagina</h1><button type="button" data-pressed={coming} onClick={() => void ask()}>Cheia</button>{Part && <Part />}</>;
  }

  it('its key stays down until the panel is there', async () => {
    let come = () => {};
    const load = () => new Promise<{ default: ComponentType }>((r) => { come = () => r({ default: Panel }); });
    await renderWithI18n(<Page load={load} />);
    const key = screen.getByRole('button');
    fireEvent.click(key);
    expect(key).toHaveAttribute('data-pressed', 'true');
    expect(screen.queryByText('Panoul')).toBeNull();
    await act(async () => come());
    expect(await screen.findByText('Panoul')).toBeInTheDocument();
    expect(key).toHaveAttribute('data-pressed', 'false');
  });

  it('without the net a notice says so, the page stays, and the next press asks again', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const load = vi.fn<() => Promise<{ default: ComponentType }>>().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue({ default: Panel });
    await renderWithI18n(<Page load={load} />);
    const key = screen.getByRole('button');
    fireEvent.click(key);
    await waitFor(() => expect(told()).toEqual(['Nu e internet acum.']));
    expect(screen.getByRole('heading', { name: 'Pagina' })).toBeInTheDocument();
    expect(key).toHaveAttribute('data-pressed', 'false');
    fireEvent.click(key);
    expect(await screen.findByText('Panoul')).toBeInTheDocument();
  });
});

it('a notice whose stage cannot come does not take the page down with it, nor hold up the next one', async () => {
  await renderWithI18n(<><h1>Pagina</h1><ToastHost /></>);
  act(() => showToast({ text: 'Gata.' }));
  expect(told()).toEqual(['Gata.']);
  await waitFor(() => expect(told()).toEqual([]));
  expect(screen.getByRole('heading', { name: 'Pagina' })).toBeInTheDocument();
});
