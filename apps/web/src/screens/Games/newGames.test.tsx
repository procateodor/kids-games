import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { GAMES } from '@/games/registry';
import { emptyData, useGamificationStore } from '@/platform/gamification';
import { defaultHubMemory, useHub } from '@/platform/hub/hubStore';
import { Games } from './Games';

await Promise.all([import('./Meadow'), import('./GamePicture'), import('./TodayThree')]);

const page = (address = '/jocuri/') => render(<MemoryRouter initialEntries={[address]}><Games /></MemoryRouter>);
const list = () => within(screen.getByRole('list', { name: 'Toate jocurile' }));
const tiles = () => [...document.querySelectorAll('[data-new-game]')].map((e) => e.getAttribute('data-new-game'));

describe('the games not played yet', () => {
  afterEach(() => act(() => { useGamificationStore.getState().reset(); useHub.setState({ ...defaultHubMemory }); }));

  it('are pictures on a first visit: every game at a glance, with no zeros, each wholly the way in', () => {
    page();
    expect(tiles()).toEqual(GAMES.map((g) => g.id));
    expect(list().queryByText(/^0\/\d+$/)).toBeNull();
    for (const g of GAMES) {
      // (read off the tile itself: 54 looks through the whole page by role took seconds)
      const tile = document.querySelector(`[data-new-game="${g.id}"]`)!;
      expect(tile.querySelector('h2')).toHaveTextContent(g.title.ro);
      const link = tile.querySelector('a')!;
      expect([link.getAttribute('aria-label'), link.getAttribute('href')]).toEqual([`Începe ${g.title.ro}`, `/jocuri/${g.slug}/`]);
    }
  });

  it('keep their bookmark, and become a card with its progress once played', () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { racheta: { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} } } } }));
    page();
    expect(tiles()).toHaveLength(GAMES.length - 1);
    expect(tiles()).not.toContain('racheta');
    expect(list().getByRole('link', { name: 'Continuă Racheta' })).toBeInTheDocument();
    const mark = list().getByRole('button', { name: 'Favorit: Livada' });
    act(() => { fireEvent.click(mark); });
    expect(useHub.getState().favourites).toEqual(['livada']);
  });

  it('the card of a game under way opens wherever it is pressed too, by one link, its bookmark apart', () => {
    act(() => useGamificationStore.setState({ data: { ...emptyData(), games: { racheta: { levels: {}, endlessBest: { calm: 50 } } } } }));
    page();
    const link = list().getByRole('link', { name: 'Continuă Racheta' });
    const card = link.closest('article')!;
    expect(link).toHaveClass('absolute', 'inset-0');
    expect(card.querySelectorAll('a')).toHaveLength(1);
    expect(card.querySelectorAll('button')).toHaveLength(1);
  });

  it('in the other orders every game has the same card, so the rows keep their order', () => {
    page('/jocuri/?ordine=alfabetic');
    expect(tiles()).toEqual([]);
    expect(list().getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Autostrada');
  });
});
