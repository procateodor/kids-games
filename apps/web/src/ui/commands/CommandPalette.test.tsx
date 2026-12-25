import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, describe, expect, it } from 'vitest';
import { renderWithI18n } from '@/test/i18n';
import { useSettings } from '@/platform/settings/settingsStore';
import { Sheet, SheetContent, SheetTitle } from '@poiana/ui';
import { CommandHost } from './CommandHost';

beforeAll(() => {
  // cmdk measures its list and scrolls the chosen row into view; jsdom has neither
  globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
  Element.prototype.scrollIntoView ??= function scrollIntoView() {};
});

const renderAt = async (disabled = false) => {
  useSettings.getState().set('theme', 'light');
  const router = createMemoryRouter([
    { path: '/jocuri/', element: <CommandHost disabled={disabled} /> },
    { path: '*', element: <p>elsewhere</p> },
  ], { initialEntries: ['/jocuri/'] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};
const shortcut = () => fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

describe('the command palette (D-117)', () => {
  it('opens on Ctrl+K, finds a setting without its diacritics and applies it on Enter', async () => {
    await renderAt();
    shortcut();
    const input = await screen.findByPlaceholderText('Un joc, o pagină sau o setare…', {}, { timeout: 8000 });   // the first open loads the palette's chunk
    await userEvent.type(input, 'intunecat');
    expect((await screen.findAllByRole('option'))[0]).toHaveAccessibleName(/^Aspect întunecat/);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(useSettings.getState().theme).toBe('dark'));
    await waitFor(() => expect(screen.queryByPlaceholderText(/Un joc/)).not.toBeInTheDocument());
  }, 20_000);   // the first open loads and compiles the palette's chunk (slow under coverage)

  it('shows a friendly line when nothing matches, and Ctrl+K again closes it', async () => {
    await renderAt();
    shortcut();
    await userEvent.type(await screen.findByPlaceholderText(/Un joc/), 'zzzzqqq');
    expect(await screen.findByText('Nimic găsit. Încearcă alt cuvânt.')).toBeInTheDocument();
    shortcut();
    await waitFor(() => expect(screen.queryByPlaceholderText(/Un joc/)).not.toBeInTheDocument());
  });

  it('does nothing while a sheet is over the page: Escape then closed the sheet under it, and the page stayed dead', async () => {
    const page = (open: boolean) => <MemoryRouter><CommandHost /><Sheet open={open}><SheetContent><SheetTitle>Setări</SheetTitle></SheetContent></Sheet></MemoryRouter>;
    const { rerender } = await renderWithI18n(page(true));
    expect(screen.getByRole('dialog', { name: 'Setări' })).toBeInTheDocument();
    shortcut();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByPlaceholderText(/Un joc/)).not.toBeInTheDocument();
    rerender(page(false));
    shortcut();
    expect(await screen.findByPlaceholderText(/Un joc/)).toBeInTheDocument();
  });

  it('does nothing while a child plays', async () => {
    await renderAt(true);
    shortcut();
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByPlaceholderText(/Un joc/)).not.toBeInTheDocument();
  });
});
