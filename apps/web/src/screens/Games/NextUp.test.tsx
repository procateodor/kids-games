import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { GAMES, type GameModule } from '@/games/registry';
import { emptyData } from '@/platform/gamification';
import { NextUp, anotherGame } from './NextUp';

const game = GAMES.find((g) => g.id === 'baia')!;
const levels = [1, 2, 3].map((n) => ({ id: `u1-${n}`, unit: 1, index: n, boss: false, title: { ro: `N${n}`, en: `N${n}` }, goal: { ro: '', en: '' } }));
const module = { levels, units: [], layout: [] } as unknown as GameModule;
const finished = (stars: number[]) => {
  const d = emptyData();
  d.games.baia = { levels: Object.fromEntries(levels.map((l, i) => [l.id, { stars: stars[i] as 3, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} };
  return d;
};
const show = (data = finished([3, 3, 3])) => render(<MemoryRouter><NextUp game={game} module={module} data={data} locale="ro" /></MemoryRouter>);

describe('what is next in a finished game', () => {
  it('the first level with a star to win, one tap away', () => {
    show(finished([3, 2, 1]));
    expect(screen.getByRole('link', { name: 'O stea de câștigat: N2' })).toHaveAttribute('href', '/joaca/baia/nivel/u1-2');
  });

  it('a game not tried yet, for the same ages', () => {
    show();
    expect(screen.queryByText(/O stea/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Un joc nou: Cămara' })).toHaveAttribute('href', '/jocuri/camara/');
    // a small child is not sent to an older one's game while one for their age is left
    const d = finished([3, 3, 3]);
    for (const id of ['camara', 'catesunt', 'bucatele']) d.games[id] = { levels: {}, endlessBest: { classic: 5 } };
    expect(anotherGame(d, game)!.facets.ages).toContain('3-6');
  });

  it('nothing when every star is won and every game tried', () => {
    const d = finished([3, 3, 3]);
    for (const g of GAMES) d.games[g.id] ??= { levels: {}, endlessBest: { classic: 5 } };
    expect(show(d).container).toBeEmptyDOMElement();
  });
});
