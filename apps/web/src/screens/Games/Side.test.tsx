import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { emptyData } from '@/platform/gamification';
import { AchievementGrid, LeagueBoard, StatsRow } from './Side';
import { GAMES_STRINGS } from './strings';

describe('the achievements', () => {
  it('say their step in the page’s language (the English page read „Blocat”)', () => {
    const first = render(<AchievementGrid data={emptyData()} locale="en" s={GAMES_STRINGS.en} />);
    expect(screen.getAllByText('Locked').length).toBeGreaterThan(0);
    expect(screen.queryByText('Blocat')).toBeNull();
    first.unmount();
    render(<AchievementGrid data={emptyData()} locale="ro" s={GAMES_STRINGS.ro} />);
    expect(screen.getAllByText('Blocat').length).toBeGreaterThan(0);
  });
});

describe('the week’s league', () => {
  it('names the league once in last week’s outcome („Ai urcat în Liga de Liga de Argint!”)', () => {
    const data = emptyData();
    const weekStart = '2026-12-14';
    data.league = { ...data.league, tier: 1, pending: { weekStart, rank: 1, fromTier: 0, toTier: 1, outcome: 'promoted' } as never };
    const now = Date.now();
    render(<LeagueBoard data={data} now={now} locale="ro" titleId="t" />);
    expect(screen.getByText('Bravo! Ai urcat în Liga de Argint!')).toBeInTheDocument();
  });
});

describe('the counters', () => {
  const of = (streak: number, gems: number) => {
    const data = emptyData();
    data.gems = gems;
    data.streak.current = streak;
    const d = new Date();
    data.streak.coveredThrough = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` as never;
    return data;
  };
  it('are read out as Romanian counts', () => {
    const one = render(<StatsRow data={of(1, 1)} now={Date.now()} locale="ro" />);
    for (const name of ['O zi la rând', '1 piatră prețioasă', '0 puncte XP azi']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    one.unmount();
    render(<StatsRow data={of(25, 120)} now={Date.now()} locale="ro" />);
    for (const name of ['25 de zile la rând', '120 de pietre prețioase']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('hand the focus to their card when opened with a key, so its shop is a Tab away', async () => {
    render(<StatsRow data={of(1, 500)} now={Date.now()} locale="ro" />);
    fireEvent.click(screen.getByRole('button', { name: '500 de pietre prețioase' }));
    const card = await screen.findByRole('dialog');
    expect(card).toHaveFocus();
    expect(card.querySelector('button:not(:disabled)')).not.toBeNull();
  });

  it('say how many gems are missing beside a key greyed for want of them', async () => {
    render(<StatsRow data={of(1, 5)} now={Date.now()} locale="ro" />);
    fireEvent.click(screen.getByRole('button', { name: '5 pietre prețioase' }));
    expect((await screen.findAllByText(/^Îți mai trebuie \d+ de pietre prețioase$/)).length).toBeGreaterThan(0);
  });

  describe('with a mouse', () => {
    const key = () => screen.getByRole('button', { name: '500 de pietre prețioase' });
    const wait = (ms: number) => act(() => new Promise<void>((r) => { setTimeout(r, ms); }));
    const mouse = { pointerType: 'mouse' };

    it('stay shut when the page brings one under a mouse at rest, and open once the mouse moves on it', async () => {
      render(<StatsRow data={of(1, 500)} now={Date.now()} locale="ro" />);
      fireEvent.pointerEnter(key(), mouse);
      await wait(250);
      expect(screen.queryByRole('dialog')).toBeNull();
      fireEvent.pointerMove(key(), mouse);
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });

    it('keep the card the hover has opened when the key is clicked, and shut it on the next click', async () => {
      render(<StatsRow data={of(1, 500)} now={Date.now()} locale="ro" />);
      fireEvent.pointerEnter(key(), mouse);
      fireEvent.pointerMove(key(), mouse);
      await screen.findByRole('dialog');
      fireEvent.click(key());
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      fireEvent.click(key());
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });
});
