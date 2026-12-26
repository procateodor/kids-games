import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { emptyData, type GamificationData } from '@/platform/gamification';
import { GamesFrame } from './Frame';

const show = (data: GamificationData) => render(
  <MemoryRouter><GamesFrame titleId="t" page="games" data={data} now={Date.now()} locale="ro" still><h1 id="t">Jocuri</h1></GamesFrame></MemoryRouter>,
);
const COUNTERS = /la rând|pietre prețioase|inimi$|XP azi/;

describe('before the first run of all', () => {
  it('no counters, league, goal or quests stand round what to press, on any screen; the tabs still lead there', () => {
    show(emptyData());
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryAllByRole('button', { name: COUNTERS })).toEqual([]);
    expect(screen.queryByText('Ținta zilei')).toBeNull();
    expect(screen.getAllByRole('link', { name: /Misiuni/ })).not.toHaveLength(0);
  });

  it('they come with the first run, won or not', () => {
    const data = emptyData();
    data.stats.runs = 1;
    show(data);
    expect(screen.getByRole('complementary')).toHaveTextContent('Ținta zilei');
    expect(screen.queryAllByRole('button', { name: COUNTERS })).not.toEqual([]);
  });

  it('they come with the first gems too: the quest of the character can be done before any game', () => {
    const data = emptyData();
    data.gems = 11;
    show(data);
    expect(screen.queryAllByRole('button', { name: COUNTERS })).not.toEqual([]);
  });
});
