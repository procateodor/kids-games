import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { GAMES } from '@/games/registry';
import { dailyQuests, dayKey, emptyData, gamificationStrings, useGamificationStore, type GamificationData, type LeagueRow } from '@/platform/gamification';
import { EndlessCard } from './EndlessCard';
import { TodayCard } from './TodayCard';
import { notePassed } from './passed';
import { hubProgress } from './progress';

const NOW = new Date(2026, 11, 23, 16).getTime();
const show = (data: GamificationData, locale: 'ro' | 'en' = 'ro') => render(
  <MemoryRouter>
    <TodayCard data={data} now={NOW} locale={locale} still onOpen={() => {}}
      entries={GAMES.map((game, index) => ({ game, index, progress: hubProgress(data, game), title: game.title[locale], lastPlayed: 0 }))} />
  </MemoryRouter>,
);
const played = (xpToday = 0) => {
  const d = emptyData();
  d.games.sarpele = { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
  d.xp.byDay = { [dayKey(NOW - 86_400_000)]: 30, ...(xpToday ? { [dayKey(NOW)]: xpToday } : {}) };
  return d;
};

describe('the hub’s first card', () => {
  it('one key opens the next level, and says which', () => {
    show(emptyData());
    expect(screen.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Joacă Șarpele, Nivelul 1 din 24' })).toHaveAttribute('href', '/joaca/sarpele/nivel/urmatorul');
  });

  it('with no hearts the key opens an endless run, where one is won back', () => {
    show({ ...played(), hearts: { count: 0, regenFrom: NOW } });
    expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('/joaca/sarpele/fara-sfarsit/'));
  });

  it('that run is at the pace of the best score the card names; a calm one before any', () => {
    const resting = (endlessBest: Record<string, number>): GamificationData => {
      const d = { ...played(), hearts: { count: 0, regenFrom: NOW } };
      d.games.sarpele!.endlessBest = endlessBest;
      return d;
    };
    for (const [best, pace] of [[{ classic: 180, calm: 420 }, 'calm'], [{ classic: 420, calm: 180 }, 'classic'], [{}, 'calm']] as const) {
      const { unmount } = show(resting({ ...best }));
      expect(screen.getByRole('link')).toHaveAttribute('href', `/joaca/sarpele/fara-sfarsit/${pace}`);
      if ('classic' in best) expect(screen.getByText('Poți trece de 420?')).toBeInTheDocument();
      unmount();
    }
  });

  it('after the day’s goal it says stopping is fine too, in both languages', () => {
    show(played(25)).unmount();
    show(played(25), 'en');
    expect(screen.getByText('You can stop here or play some more, as you like.')).toBeInTheDocument();
  });

  it('names one of today’s quests, or the chests that wait; none on a first visit, nor once all are claimed', () => {
    const row = () => document.querySelector('[data-today-quest]');
    const quests = dailyQuests(dayKey(NOW));
    const at = (done: number, claimed: number) => ({ ...played(), quests: { day: dayKey(NOW),
      progress: Object.fromEntries(quests.slice(0, done).map((q) => [q.id, q.target])), claimed: quests.slice(0, claimed).map((q) => q.id) } });
    let view = show(at(0, 0));
    expect(row()).toHaveTextContent(`Misiune: ${gamificationStrings.ro.quest[quests[0]!.kind](quests[0]!.target)}`);
    expect(row()).toHaveAttribute('href', expect.stringContaining('/jocuri/misiuni'));
    view.unmount();
    view = show(at(1, 1), 'en');
    expect(row()).toHaveTextContent(`Quest: ${gamificationStrings.en.quest[quests[1]!.kind](quests[1]!.target)}`);
    view.unmount();
    view = show(at(1, 0));
    expect(row()).toHaveTextContent('Ai un cufăr de deschis la Misiuni');
    view.unmount();
    view = show(at(3, 3));
    expect(row()).toBeNull();
    view.unmount();
    show(emptyData());
    expect(row()).toBeNull();
  });

  it('tells once of the rival the last run passed', () => {
    notePassed([{ id: 'vulpita-fulger', animal: 'fox', xp: 5, rank: 3, isPlayer: false, zone: 'safe' } satisfies LeagueRow]);
    const { unmount } = show(played());
    expect(document.querySelector('[data-passed] [data-animal=fox]')).not.toBeNull();
    unmount();
    show(played());
    expect(document.querySelector('[data-passed]')).toBeNull();
  });
});

describe('the endless card', () => {
  afterEach(() => act(() => useGamificationStore.getState().reset()));
  it('opens with the calm pace before a first run, then with the one of the child’s best score, unless a run at another has just ended', () => {
    const about = { ro: '', en: '' };
    const endless = { about, difficulties: (['calm', 'classic', 'turbo'] as const).map((id) => ({ id, name: { ro: id, en: id }, about })) };
    const chosen = (pace?: 'turbo') => {
      const { unmount } = render(<EndlessCard game={GAMES[0]!} locale="ro" onPlay={() => {}} endless={endless} pace={pace} />);
      const name = screen.getByRole('radio', { checked: true }).textContent;
      unmount();
      return name;
    };
    act(() => useGamificationStore.setState({ data: emptyData() }));
    expect(chosen()).toBe('calm');
    const data = emptyData();
    data.games.sarpele = { levels: {}, endlessBest: { calm: 90, classic: 320 } };
    act(() => useGamificationStore.setState({ data }));
    expect(chosen()).toBe('classic');
    expect(chosen('turbo')).toBe('turbo');
  });
  it('says a heart can be won while some are missing, else invites past the child’s own record', () => {
    const about = { ro: '', en: '' };
    const card = () => render(<EndlessCard game={GAMES[0]!} locale="ro" onPlay={() => {}} endless={{ about, difficulties: [{ id: 'classic', name: { ro: 'Clasic', en: 'Classic' }, about }] }} />);
    const data = emptyData();
    data.games.sarpele = { levels: {}, endlessBest: { classic: 320 } };
    act(() => useGamificationStore.setState({ data }));
    const first = card();
    expect(screen.getByText('Poți trece de 320?')).toBeInTheDocument();
    first.unmount();
    act(() => useGamificationStore.setState({ data: { ...data, hearts: { count: 2, regenFrom: Date.now() } } }));
    card();
    expect(screen.queryByText('Poți trece de 320?')).toBeNull();
    expect(screen.getByText(/50 de puncte.*inimă|inimă.*50 de puncte/)).toBeInTheDocument();
  });
});
