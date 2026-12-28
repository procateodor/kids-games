import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '@/games/registry';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { defaultHubMemory, useHub } from '@/platform/hub/hubStore';
import { Games } from './Games';

const parts = () => Promise.all([import('./Meadow'), import('./TodayThree')]);
await parts();
/** The parts come onto the page, inside `act`: outside it React keeps what follows a placeholder back for 300 ms (newWeek.test.tsx). */
const come = () => act(async () => { await parts(); });

const page = (address = '/jocuri/') => render(<MemoryRouter initialEntries={[address]}><Games /></MemoryRouter>);
const list = () => within(screen.getByRole('list', { name: 'Toate jocurile' }));
const tiles = () => [...document.querySelectorAll('[data-new-game]')].map((e) => e.getAttribute('data-new-game'));

describe('the games not played yet', () => {
  afterEach(() => act(() => { useGamificationStore.getState().reset(); useHub.setState({ ...defaultHubMemory }); }));

  it('are pictures on a first visit: every game at a glance, with no zeros, each wholly the way in', () => {
    page();
    // (the first card's own game stands there, not twice)
    const others = GAMES.filter((g) => g.id !== 'sarpele');
    expect(document.querySelector('[data-today]')).toHaveTextContent('Șarpele');
    expect(tiles()).toEqual(others.map((g) => g.id));
    expect(list().queryByText(/^0\/\d+$/)).toBeNull();
    for (const g of others) {
      // (read off the tile itself: 54 looks through the whole page by role took seconds)
      const tile = document.querySelector(`[data-new-game="${g.id}"]`)!;
      expect(tile.querySelector('h2')).toHaveTextContent(g.title.ro);
      const link = tile.querySelector('a')!;
      // (its face adds no name to the one the card says)
      expect([...tile.querySelectorAll('img')].map((i) => [i.alt, !!i.closest('[aria-hidden]')])).toEqual([['', true]]);
      expect([link.getAttribute('aria-label'), link.getAttribute('href')]).toEqual([`Începe ${g.title.ro}`, `/jocuri/${g.slug}/`]);
    }
  });

  it('keep their bookmark, and become a card with its progress once played', () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { racheta: { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} } } } }));
    page();
    expect(tiles()).toHaveLength(GAMES.length - 1);
    expect(tiles()).not.toContain('racheta');
    const mark = list().getByRole('button', { name: 'Favorit: Livada' });
    act(() => { fireEvent.click(mark); });
    expect(useHub.getState().favourites).toEqual(['livada']);
  });

  it('until three games are begun the page has the first card and the pictures; then the row that orders and filters, and three for the day', async () => {
    const begun = (...ids: string[]) => act(() => useGamificationStore.setState({ data: { ...emptyData(), stats: { ...emptyData().stats, runs: ids.length }, games: Object.fromEntries(ids.map((id) => [id, { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} }])) } }));
    const row = () => screen.queryByRole('button', { name: /^Filtre/ });
    /** How many pictures of new games stand before „În doi”. */
    const beforeDuo = () => [...document.querySelectorAll('[data-new-game]')].filter((g) => g.compareDocumentPosition(document.querySelector('[data-duo-card]')!) & Node.DOCUMENT_POSITION_FOLLOWING).length;
    // (a phone, two pictures to a row: „În doi” is right under the first one)
    const matchMedia = vi.spyOn(window, 'matchMedia').mockImplementation((media) => ({ media, matches: false, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    begun('racheta', 'sarpele');
    const { unmount } = page();
    expect([row(), document.querySelector('[data-three]'), beforeDuo()]).toEqual([null, null, 2]);
    matchMedia.mockRestore();
    // (a third one: all of it is there)
    begun('racheta', 'sarpele', 'livada');
    expect(row()).not.toBeNull();
    await come();
    await waitFor(() => expect(document.querySelector('[data-three]')).not.toBeNull());
    expect([beforeDuo(), document.querySelectorAll('[data-new-game]').length]).toEqual([0, GAMES.length - 3]);
    unmount();
    // an address with a filter, or a favourite, has the row from the first day, and it stays when the choice is cleared
    act(() => useGamificationStore.getState().reset());
    page('/jocuri/?varsta=3-6');
    expect(row()).not.toBeNull();
  });

  it('the card of a game under way opens its page wherever it is pressed, and its key goes straight on with the next level', () => {
    act(() => { useGamificationStore.setState({ data: { ...emptyData(), games: { racheta: { levels: {}, endlessBest: { calm: 50 } } } } }); useHub.setState({ favourites: ['livada'] }); });
    page();
    const key = list().getByRole('link', { name: 'Continuă Racheta' });
    expect([key.getAttribute('href'), key.hasAttribute('data-pad-start')]).toEqual(['/joaca/racheta/nivel/urmatorul', true]);
    const link = list().getByRole('link', { name: 'Racheta' });
    expect(link).toHaveAttribute('href', '/jocuri/racheta/');
    const card = link.closest('article')!;
    expect(link).toHaveClass('absolute', 'inset-0');
    expect(card.querySelectorAll('a')).toHaveLength(2);
    expect(card.querySelectorAll('button')).toHaveLength(1);
  });

  it('in the other orders every game has the same card, so the rows keep their order', () => {
    page('/jocuri/?ordine=alfabetic');
    expect(tiles()).toEqual([]);
    expect(list().getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Autostrada');
  });
});
