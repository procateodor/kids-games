import { act, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '@/games/registry';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import Below from './Below';

// (jsdom has no layout, so nothing to scroll)
Element.prototype.scrollIntoView = () => {};
afterEach(() => act(() => useSettings.setState({ classroomMode: false })));

const show = (at = '/') => renderWithI18n(<MemoryRouter initialEntries={[at]}><Below onOpen={() => {}} onEnter={() => {}} still /></MemoryRouter>);

it('the part for grown-ups says that several children can play here, and leads there; not in class mode', async () => {
  const { unmount } = await show();
  const card = screen.getByRole('link', { name: /Mai mulți copii pe acest dispozitiv/ });
  expect([card.getAttribute('href'), !!card.closest('#adulti')]).toEqual(['/cine/', true]);
  unmount();
  act(() => useSettings.getState().set('classroomMode', true));
  await show();
  expect(screen.queryByRole('link', { name: /Mai mulți copii/ })).toBeNull();
});

it('a line of a game never ends inside a word with a hyphen („Freacă-|i”)', async () => {
  await show();
  const lines = GAMES.map((g) => g.tagline.ro).filter((l) => /\p{L}-\p{L}{1,3}(?!\p{L})/u.test(l));
  expect(lines.length).toBeGreaterThan(0);
  const page = document.body.textContent!;
  expect(lines.filter((l) => page.includes(l))).toEqual([]);
  expect(lines.filter((l) => !page.replaceAll('\u2060', '').includes(l))).toEqual([]);
});

describe('what parents ask', () => {
  const asked = () => [...document.querySelectorAll('summary')].map((q) => q.textContent);
  const phone = (userAgent: string) => vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  afterEach(() => vi.restoreAllMocks());

  it('is answered in place: cost, data, where the progress is, how to help, the Home Screen; not in class mode', async () => {
    const { unmount } = await show();
    expect(asked()).toEqual(['Are reclame sau ceva de cumpărat?', 'Ce date adună despre copil?', 'Unde se păstrează progresul?', 'Cum îl ajut pe cel mic?', 'Cum pun Poiana pe ecranul principal?']);
    expect(document.querySelectorAll('details[open]')).toHaveLength(0);
    unmount();
    act(() => useSettings.getState().set('classroomMode', true));
    await show();
    expect(asked()).toEqual([]);
  });

  it('`/#ecran` opens the steps for the phone in hand; an iPhone is told that the icon starts from zero', async () => {
    phone('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)');
    const { unmount } = await show('/#ecran');
    const open = () => document.querySelector('details[open]')!;
    expect([open().id, open().querySelectorAll('li').length]).toEqual(['ecran', 3]);
    expect(open()).toHaveTextContent('începe de la zero');
    expect(document.activeElement).toBe(open().querySelector('summary'));
    unmount();
    phone('Mozilla/5.0 (Linux; Android 15; Pixel 9)');
    await show('/#ecran');
    expect(open()).toHaveTextContent('cele trei puncte');
    expect(open()).not.toHaveTextContent('de la zero');
  });
});

it('on a phone eight games stand on the first page, one of each kind, and the key to the rest', async () => {
  await show();
  const cards = [...document.querySelectorAll('[aria-labelledby=games-title] li:has(article)')];
  expect(cards).toHaveLength(GAMES.length);
  const few = cards.filter((c) => !c.classList.contains('max-sm:hidden'));
  expect(few.map((c) => c.querySelector('h3')!.textContent)).toEqual(['Șarpele', 'Dealuri', 'Perechile', 'Livada', 'Baia', 'Isteții', 'Câte sunt?', 'Cuvințel']);
  expect(screen.getByRole('link', { name: 'Vezi toate jocurile' })).toHaveAttribute('href', '/jocuri/');
});
