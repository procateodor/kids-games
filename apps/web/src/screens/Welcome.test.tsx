import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import { Welcome } from './Welcome';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const renderAt = async (locale: 'ro' | 'en' = 'ro') => {
  const router = createMemoryRouter([
    { path: '/', element: <Welcome /> },
    { path: '/jocuri', element: <p>library</p> },
    { path: '/jocuri/:gameId', element: <p>details</p> },
    { path: '/album', element: <p>album</p> },
  ], { initialEntries: ['/'] });
  await renderWithI18n(<RouterProvider router={router} />, locale);
  return router;
};

describe('Welcome landing (doc 04 §1, D-098)', () => {
  beforeEach(() => useSettings.getState().set('welcomed', false));

  it('keeps one h1, does not move focus to „Intră în poiană”, which marks the welcome as seen and replaces to the library', async () => {
    const router = await renderAt();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const enter = screen.getByRole('button', { name: 'Intră în poiană' });
    expect(document.activeElement).not.toBe(enter);
    fireEvent.click(enter);
    expect(useSettings.getState().welcomed).toBe(true);
    expect(router.state.location.pathname).toBe('/jocuri/');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows one tile per game (all six) and one for the album, each a link to its page', async () => {
    await renderAt();
    const games = screen.getByRole('region', { name: 'La ce te joci azi?' });
    const tiles = [['Drumul lui Țup', '/jocuri/drumul-lui-tup/'], ['Balanța lui Martinel', '/jocuri/balanta-lui-martinel/'],
      ['Pietrele lui Țup', '/jocuri/pietrele-lui-tup/'], ['Mărgelele lui Martinel', '/jocuri/margelele-lui-martinel/'],
      ['Cuvintele Ilincăi', '/jocuri/cuvintele-ilincai/'], ['Grădina Ilincăi', '/jocuri/gradina-ilincai/'],
      ['Albumul cu abțibilduri', '/album/']];
    for (const [name, href] of tiles) expect(within(games).getByRole('link', { name }).getAttribute('href')).toBe(href);
    expect(within(games).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(tiles.map(([name]) => name));
  });

  it('makes each whole tile one link: one focus stop, one name, described by its tagline, nothing interactive inside', async () => {
    await renderAt();
    const articles = [...document.querySelectorAll('#jocuri article')];
    expect(articles).toHaveLength(7);
    for (const tile of articles) {
      const focusable = tile.querySelectorAll('a, button, input, [tabindex]');
      expect(focusable).toHaveLength(1);
      const link = focusable[0] as HTMLElement;
      // the tile's own child (laid over the whole tile), empty: its name is the title, its description the tagline
      expect(link.parentElement).toBe(tile);
      expect(link.children).toHaveLength(0);
      expect(document.getElementById(link.getAttribute('aria-labelledby') ?? '')?.tagName).toBe('H3');
      expect(document.getElementById(link.getAttribute('aria-describedby') ?? '')?.tagName).toBe('P');
    }
  });

  it('puts „Vezi toate jocurile” under the tiles, in the games section, and it marks the welcome as seen', async () => {
    const router = await renderAt();
    const games = screen.getByRole('region', { name: 'La ce te joci azi?' });
    const all = within(games).getByRole('link', { name: 'Vezi toate jocurile' });
    expect(all.previousElementSibling?.querySelectorAll('article')).toHaveLength(7);
    expect(screen.getAllByRole('link', { name: 'Vezi toate jocurile' })).toHaveLength(1);
    fireEvent.click(all);
    expect(useSettings.getState().welcomed).toBe(true);
    expect(router.state.location.pathname).toBe('/jocuri/');
  });

  it('links the hero logo home, to the landing itself', async () => {
    await renderAt();
    const logo = screen.getByRole('link', { name: 'Poiana — jocuri' });
    expect(logo.getAttribute('href')).toBe('/');
    expect(logo.closest('section')?.getAttribute('aria-labelledby')).toBe('welcome-title');
  });

  it('gives every game tile its diorama, whose every named loop exists (R5)', async () => {
    await renderAt();
    // the dioramas arrive in their own chunk; the newer three name their loops inline (--_k)
    const named = () => [...document.querySelectorAll<HTMLElement>('#jocuri div')].map((el) => el.style.getPropertyValue('--_k')).filter(Boolean);
    await waitFor(() => expect(named().length).toBeGreaterThanOrEqual(40), { timeout: 4000 });
    const keyframes = readFileSync(join(import.meta.dirname, 'Welcome/keyframes.scenes.css'), 'utf8');
    const defined = new Set([...keyframes.matchAll(/@keyframes (lm-sc-[\w-]+)/g)].map((m) => m[1]));
    expect([...new Set(named())].filter((n) => !defined.has(n))).toEqual([]);
    // one scene per tile, the album's included
    expect(document.querySelectorAll('#jocuri article [aria-hidden="true"] > div > div').length).toBe(7);
  });

  it('a tile marks the welcome as seen and opens its game', async () => {
    const router = await renderAt();
    fireEvent.click(screen.getByRole('link', { name: 'Balanța lui Martinel' }));
    expect(useSettings.getState().welcomed).toBe(true);
    expect(router.state.location.pathname).toBe('/jocuri/balanta-lui-martinel/');
  });

  it('has exactly one primary „enter” button name, so the e2e locator stays unique', async () => {
    await renderAt();
    expect(screen.getAllByRole('button', { name: 'Intră în poiană' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Hai la joacă!' })).toBeTruthy();
  });

  it('has a footer landmark with no links or buttons (product owner) and nothing to type in', async () => {
    await renderAt();
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).queryAllByRole('link')).toHaveLength(0);
    expect(within(footer).queryByRole('navigation')).toBeNull();
    expect(within(footer).queryByRole('textbox')).toBeNull();   // children type nothing (doc 21 §2.6)
    expect(within(footer).getByText('© 2026 Poiana')).toBeTruthy();
  });

  it('starts with a skip link that moves focus to the headline, without changing the address', async () => {
    const router = await renderAt();
    const skip = screen.getByRole('link', { name: 'Sari la conținut' });
    expect(document.querySelector('a')).toBe(skip);                // the first link on the page
    fireEvent.click(skip);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
    expect(router.state.location.hash).toBe('');
  });

  it('lets the keyboard stop the sticker band (WCAG 2.2.2)', async () => {
    await renderAt();
    const pause = screen.getByRole('button', { name: 'Oprește mișcarea abțibildurilor' });
    expect(pause.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(pause);
    expect(pause.getAttribute('aria-pressed')).toBe('true');
    expect(pause.closest('section')?.hasAttribute('data-paused')).toBe(true);
  });

  it('gives the hero a motion switch with the right icon and name, which stays to start the motion again (WCAG 2.2.2)', async () => {
    useSettings.getState().set('reducedMotion', 'off');
    try {
      await renderAt();
      const stop = screen.getByRole('button', { name: 'Oprește mișcarea' });
      expect(stop.hasAttribute('aria-pressed')).toBe(false);   // its name says what it does, so it is no toggle
      expect(stop.closest('section')?.getAttribute('aria-labelledby')).toBe('welcome-title');
      // the sticker band's pause is the same control (the navbar's pill option, D-111)
      expect(stop.className).toBe(screen.getByRole('button', { name: 'Oprește mișcarea abțibildurilor' }).className);
      fireEvent.click(stop);
      expect(useSettings.getState().reducedMotion).toBe('on');
      const start = screen.getByRole('button', { name: 'Pornește mișcarea' });
      expect(start.hasAttribute('data-on')).toBe(true);   // the chosen pill option
      fireEvent.click(start);
      expect(screen.getByRole('button', { name: 'Oprește mișcarea' })).toBeTruthy();
    } finally {
      useSettings.getState().set('reducedMotion', 'system');
    }
  });

  it('gives every moving piece of the pictures a loop that exists, and starts each picture on its own (D-101)', async () => {
    await renderAt();
    // the pictures arrive in their own chunk
    const names = () => [...document.querySelectorAll<HTMLElement>('[style*="animation-name"]')].map((el) => el.style.animationName).filter((n) => n.startsWith('lm-il-'));
    await waitFor(() => expect(names().length).toBeGreaterThan(40));
    const named = names();
    const keyframes = readFileSync(join(import.meta.dirname, 'Welcome/keyframes.illustrations.css'), 'utf8');
    const defined = new Set([...keyframes.matchAll(/@keyframes (lm-il-[\w-]+)/g)].map((m) => m[1]));
    expect(named.filter((n) => !defined.has(n))).toEqual([]);
    // one live flag per picture pane (three in „Pe scurt”, three in „Ce urmează”), none on the lists
    const adults = screen.getByRole('region', { name: 'Pe scurt, despre Poiana' });
    expect(adults.querySelectorAll('li [data-live]')).toHaveLength(3);
    expect(adults.querySelector('ul')?.hasAttribute('data-live')).toBe(false);
  });

  it('shows three of the games in „Ce exersează copiii”, each card a link to its game, and promises nothing to come or calls them new', async () => {
    await renderAt();
    const fresh = screen.getByRole('region', { name: 'Numere, modele și silabe' });
    expect(within(fresh).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/jocuri/pietrele-lui-tup/', '/jocuri/margelele-lui-martinel/', '/jocuri/cuvintele-ilincai/']);
    expect(document.body.textContent).not.toMatch(/Ce urmează|În lucru|Lucrăm la|Nou în poiană|jocuri noi/);
  });

  it('puts „Gata de joacă?” right after the grown-ups\' section, torn open at its top and its foot, and the footer opens with its own tear and burrow', async () => {
    await renderAt();
    const heads = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(heads).toEqual(['La ce te joci azi?', '173 de niveluri și tot atâtea abțibilduri de strâns', 'Pe scurt, despre Poiana', 'Gata de joacă?',
      'Numere, modele și silabe', 'Vești despre jocurile noi']);
    const ready = screen.getByRole('region', { name: 'Gata de joacă?' });
    // two tears (the band's top and foot); nothing joins it to the footer any more
    expect(ready.querySelectorAll(':scope > svg[viewBox="0 0 4320 110"]')).toHaveLength(2);
    expect(ready.querySelector(':scope > svg[data-bottom]')).toBeTruthy();
    expect(document.querySelector('[data-joined]')).toBeNull();
    const footer = screen.getByRole('contentinfo');
    expect(footer.querySelector('svg[viewBox="0 0 4320 110"]')).toBeTruthy();
    expect(within(footer).getByText('Aici locuiește Țup')).toBeTruthy();
  });

  it('on phones, names the swipe row dots as a group and shows only the current card words (WCAG 1.3.1)', async () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query === '(max-width: 599px)', media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    try {
      await renderAt();
      const group = screen.getByRole('group', { name: 'Alege cartonașul' });
      const dots = within(group).getAllByRole('button');
      expect(dots).toHaveLength(3);
      expect(dots[0]?.getAttribute('aria-current')).toBe('true');
      const row = screen.getByRole('list', { name: 'Numere, modele și silabe' });
      expect([...row.querySelectorAll('li')].map((li) => li.hasAttribute('data-at'))).toEqual([true, false, false]);
    } finally {
      window.matchMedia = original;
    }
  });

  it('is complete in English', async () => {
    await renderAt('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Educational games for children aged 3–10. Welcome to Poiana!');
    expect(screen.getByRole('heading', { name: 'What will you play today?' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sticker album' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pause the moving stickers' })).toBeTruthy();
  });
});
