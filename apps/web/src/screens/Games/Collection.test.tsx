import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { emptyData, type GamificationData } from '@/platform/gamification';
import { Collection } from './Collection';

const levels = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, { stars: 3 as const, bestScore: 1, completed: true, plays: 1 }]));
const show = (games: GamificationData['games'], locale: 'ro' | 'en' = 'ro') =>
  render(<MemoryRouter><Collection data={{ ...emptyData(), games }} locale={locale} /></MemoryRouter>);

describe('the child’s collection', () => {
  it('adds up every game, shows each look won as a way to its game, and the look nearest to being won', async () => {
    show({ culesul: { levels: levels(10), endlessBest: { classic: 1240 } }, turnul: { levels: levels(3), endlessBest: {} }, sarpele: { levels: levels(2), endlessBest: { calm: 88, turbo: 40 } } });
    const won = await screen.findByRole('list', { name: 'Premii' });
    expect(within(won).getAllByRole('link').map((a) => [a.getAttribute('href'), a.getAttribute('aria-label')])).toEqual([
      ['/jocuri/culesul', 'Găleata albastră, Culesul'], ['/jocuri/culesul', 'Coșul cu flori, Culesul'],
    ].map(([href, label]) => [expect.stringContaining(href!), label]));
    expect(screen.getByText('45')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('Turnul: încă 3 stele și primești lemnul vopsit!').closest('a')).toHaveAttribute('href', expect.stringContaining('/jocuri/turnul'));
    expect(screen.getAllByRole('link', { name: /record:/ }).map((a) => a.getAttribute('aria-label'))).toEqual(['Culesul, record: 1.240', 'Șarpele, record: 88']);
  });

  it('is an invitation before the first star, with no empty shelves', () => {
    show({}, 'en');
    expect(screen.getByText('Play a level and your first star lands here!')).toBeInTheDocument();
    expect(screen.queryByText('Prizes')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
