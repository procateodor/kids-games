import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAMES } from '@/games/registry';
import { defaultHubMemory, useHub } from '@/platform/hub/hubStore';
import { dailyQuests, dayKey, emptyData, gamificationStrings, useGamificationStore, type GamificationData, type LeagueRow } from '@/platform/gamification';
import { EndlessCard } from './EndlessCard';
import { TodayCard } from './TodayCard';
import { Buddy } from './Buddy';
import { greeting } from './greetings';
import { THINGS, growthOf, skyAt } from './growth';
import { notePassed } from './passed';
import { hubProgress } from './progress';

// (the meadow's drawing is a part of its own: here before the first card is)
const { Meadow } = await import('./Meadow');

const NOW = new Date(2026, 11, 23, 16).getTime();
const show = (data: GamificationData, locale: 'ro' | 'en' = 'ro', last: Record<string, number> = {}) => render(
  <MemoryRouter>
    <TodayCard data={data} now={NOW} locale={locale} still onOpen={() => {}}
      entries={GAMES.map((game, index) => ({ game, index, progress: hubProgress(data, game), title: game.title[locale], lastPlayed: last[game.id] ?? 0 }))} />
  </MemoryRouter>,
);
const played = (xpToday = 0) => {
  const d = emptyData();
  d.games.sarpele = { levels: { 'u1-1': { stars: 2, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
  d.xp.byDay = { [dayKey(NOW - 86_400_000)]: 30, ...(xpToday ? { [dayKey(NOW)]: xpToday } : {}) };
  d.xp.total = 30 + xpToday;
  return d;
};

/** With no hearts, and a game of the older ones played too: no small ones' game is offered then, but a run (today.ts). */
const resting = (d: GamificationData): GamificationData => ({
  ...d, hearts: { count: 0, regenFrom: NOW }, games: { ...d.games, bolidul: { levels: { 'u1-1': { stars: 0, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} } },
});

describe('the hub’s first card', () => {
  it('one key opens the next level, and says which', () => {
    show(emptyData());
    expect(screen.getByRole('heading', { name: 'Bun venit! Hai să ne jucăm!' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Joacă Șarpele, Nivelul 1 din 24' })).toHaveAttribute('href', '/joaca/sarpele/nivel/urmatorul');
  });

  it('with no hearts the key opens an endless run, where one is won back', () => {
    show(resting(played()), 'ro', { sarpele: 9 });
    expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('/joaca/sarpele/fara-sfarsit/'));
  });

  it('with no hearts a small child who has won before is offered a game that cannot be lost, and nothing else (D-274)', () => {
    show({ ...played(), hearts: { count: 0, regenFrom: NOW } });
    expect(document.querySelector('[data-today]')).toHaveAttribute('data-today', 'new');
    expect(screen.getByText(/La jocul acesta nu poți pierde/)).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('that run is at the pace of the best score the card names; a calm one before any', () => {
    const withBest = (endlessBest: Record<string, number>): GamificationData => {
      const d = resting(played());
      d.games.sarpele!.endlessBest = endlessBest;
      return d;
    };
    for (const [best, pace] of [[{ classic: 180, calm: 420 }, 'calm'], [{ classic: 420, calm: 180 }, 'classic'], [{}, 'calm']] as const) {
      const { unmount } = show(withBest({ ...best }), 'ro', { sarpele: 9 });
      expect(screen.getByRole('link')).toHaveAttribute('href', `/joaca/sarpele/fara-sfarsit/${pace}`);
      if ('classic' in best) expect(screen.getByText('Poți trece de 420?')).toBeInTheDocument();
      unmount();
    }
  });

  it('after the day’s goal it says stopping is fine too, in both languages', () => {
    show(played(65)).unmount();
    show(played(65), 'en');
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

  it('back after weeks: the furthest level won stands beside the next one, as a warm-up; not after a few days, nor in a game with none won', () => {
    const away = (days: number, id = 'u1-1', completed = true) => {
      const d = played();
      d.games.sarpele = { levels: { 'u1-1': { stars: 2, bestScore: 1, completed, plays: 1 }, [id]: { stars: 2, bestScore: 1, completed, plays: 1 } }, endlessBest: {} };
      d.xp.byDay = { [dayKey(NOW - days * 86_400_000)]: 30 };
      return d;
    };
    const warm = () => document.querySelector('[data-warm-up]');
    let view = show(away(30, 'u1-2'));
    expect(warm()).toHaveTextContent('Întâi o încălzire? Nivelul 2, îl știi deja');
    expect(warm()).toHaveAttribute('href', '/joaca/sarpele/nivel/u1-2');
    // (the main key still goes on, and no quest is asked of a child just back)
    expect(document.querySelector('[data-pad-start]')).toHaveAttribute('href', '/joaca/sarpele/nivel/urmatorul');
    expect(document.querySelector('[data-today-quest]')).toBeNull();
    view.unmount();
    view = show(away(5));
    expect(warm()).toBeNull();
    view.unmount();
    show(away(30, 'u1-1', false));
    expect(warm()).toBeNull();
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

describe('the day’s goal on the first card', () => {
  const bar = () => screen.queryByRole('progressbar', { name: 'Ținta zilei' })?.getAttribute('aria-valuetext');

  it('before the day’s first level only the words invite; then the way made shows, until the goal is reached', () => {
    const { unmount } = show(played());
    expect(screen.getByText('Încă 60 de XP până la ținta de azi.')).toBeInTheDocument();
    expect(bar()).toBeUndefined();
    unmount();
    // back from a level: the bar stands where it was last seen, then goes on
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const back = show(played(40));
    expect(screen.getByText('Încă 20 de XP până la ținta de azi.')).toBeInTheDocument();
    expect(bar()).toBe('0 / 60');
    act(() => void vi.advanceTimersByTime(600));
    expect(bar()).toBe('40 / 60');
    vi.useRealTimers();
    back.unmount();
    // the page opened once more: it is simply there
    const again = show(played(40));
    expect(bar()).toBe('40 / 60');
    again.unmount();
    show(played(60));
    expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
    expect(bar()).toBeUndefined();
  });

  it('after the first level of all nobody is told „not yet”', () => {
    const d = played(25);
    d.xp = { total: 25, byDay: { [dayKey(NOW)]: 25 } };
    show(d);
    expect(screen.getByRole('heading', { name: 'Ținta de azi e atinsă!' })).toBeInTheDocument();
    expect(screen.queryByText(/Încă \d+/)?.textContent ?? '').not.toMatch(/XP/);
  });
});

describe('the meadow over the first card', () => {
  /** A child with so many stars, all of one game. */
  const withStars = (stars: number, xpToday = 0) => {
    const d = played(xpToday);
    d.games = { sarpele: { levels: Object.fromEntries(Array.from({ length: Math.ceil(stars / 3) }, (_, i) => [`u${1 + Math.floor(i / 8)}-${1 + (i % 8)}`, { stars: Math.min(3, stars - i * 3) as 1 | 2 | 3, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} } };
    return d;
  };
  const grew = () => document.querySelector('[data-grew]');
  afterEach(() => act(() => useHub.setState({ ...defaultHubMemory })));

  it('what has come since the last look is told once, in place of the everyday line', async () => {
    useHub.setState({ grown: 3 });
    const first = show(withStars(21));
    expect(await screen.findByText('Uite ce e nou în poiana ta: un iaz cu o rățușcă!')).toHaveAttribute('data-grew', 'pond');
    expect(screen.queryByText(/până la ținta de azi/)).toBeNull();
    expect(useHub.getState().grown).toBe(4);
    first.unmount();
    show(withStars(21), 'en');
    expect(grew()).toBeNull();
    expect(screen.getByText(/to today’s goal/)).toBeInTheDocument();
  });

  it('with the hearts resting it waits: how they come back is the one thing said, and the news is told on the next visit with hearts', async () => {
    useHub.setState({ grown: 3 });
    const d = withStars(21);
    const rest = show(resting(d), 'ro', { sarpele: 9 });
    expect(document.querySelector('[data-today]')).toHaveAttribute('data-today', 'rest');
    expect(grew()).toBeNull();
    expect(useHub.getState().grown).toBe(3);
    rest.unmount();
    show(d);
    expect(await screen.findByText('Uite ce e nou în poiana ta: un iaz cu o rățușcă!')).toBeInTheDocument();
  });

  it('a child who played before there was a meadow finds it grown, with nothing to announce; so does one whose progress was wiped', () => {
    show(withStars(48)).unmount();
    expect(useHub.getState().grown).toBe(6);
    show(emptyData()).unmount();
    expect(grew()).toBeNull();
    expect(useHub.getState().grown).toBe(0);
    show(withStars(3));
    expect(grew()).toHaveAttribute('data-grew', 'flowers');
  });

  it('says what comes next and how many stars it takes, and leads to the meadow; not on a first visit, nor on a rest without hearts', () => {
    const next = () => document.querySelector('[data-meadow-next]');
    const view = show(withStars(41));
    expect(next()).toHaveTextContent('Încă o stea și poiana ta primește o băncuță!');
    expect(next()).toHaveAttribute('href', '/jocuri/misiuni/#poiana');
    view.unmount();
    for (const d of [emptyData(), { ...withStars(41), hearts: { count: 0, regenFrom: NOW } }]) {
      const v = show(d);
      expect(next()).toBeNull();
      v.unmount();
    }
  });

  it('the friend in it is the one of the game played last, and says a line of their own', () => {
    const who = () => document.querySelector('[data-meadow] [data-character]')?.getAttribute('data-character');
    const d = withStars(12);
    d.games.livada = { levels: { 'u1-1': { stars: 1, bestScore: 1, completed: true, plays: 1 } }, endlessBest: {} };
    show(d, 'ro', { sarpele: 1000, livada: 5000 });
    expect(who()).toBe('mimi');
    expect(screen.getByRole('heading')).toHaveTextContent(greeting('mimi', NOW, 'ro'));
  });

  it('the sign over what comes next stays whole inside the narrowest picture, wherever that thing stands', () => {
    // (every thing in turn is the next one; the narrowest picture shows the middle half of the drawing)
    for (const stars of THINGS.map((t) => t.stars - 1)) {
      const { unmount } = render(<Meadow sky={skyAt(NOW)} growth={growthOf(stars)} dark={false} still />);
      const sign = document.querySelector('[data-left]');
      if (sign) {
        const x = Number(/translate\(([-\d.]+)/.exec(sign.getAttribute('transform')!)![1]);
        const half = Number(sign.querySelector('rect')!.getAttribute('width')) / 2;
        const [left, , width] = document.querySelector('[data-meadow] > svg')!.getAttribute('viewBox')!.split(' ').map(Number);
        expect(x - half, `${stars}`).toBeGreaterThanOrEqual(left!);
        expect(x + half, `${stars}`).toBeLessThanOrEqual(left! + width!);
      }
      unmount();
    }
  });

  it('a press on the friend, or on something in the meadow, is answered; the keyboard is not led there', () => {
    show(withStars(12), 'ro').unmount();
    const hop = vi.fn();
    Element.prototype.animate = hop;
    try {
      render(<MemoryRouter><Meadow sky={skyAt(NOW)} growth={growthOf(12)} dark={false} still={false}><Buddy who="oac" pose="wave" size={90} still /></Meadow></MemoryRouter>);
      const face = document.querySelector('[data-buddy=oac] [data-part=head]')!;
      const before = face.innerHTML;
      fireEvent.click(document.querySelector('[data-buddy=oac]')!);
      expect(face.innerHTML).not.toBe(before);
      hop.mockClear();
      fireEvent.click(document.querySelector('[data-thing=mushroom] path')!);
      expect(hop).toHaveBeenCalledTimes(1);
      fireEvent.click(document.querySelector('[data-meadow] rect')!);
      expect(hop).toHaveBeenCalledTimes(1);
      expect(document.querySelectorAll('[data-meadow] :is(button, a, [tabindex])')).toHaveLength(0);
    } finally { delete (Element.prototype as Partial<Element>).animate; }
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

it('three losses and no win yet: the card offers a game that cannot be lost, and says so', () => {
  const d = emptyData();
  d.games.sarpele = { levels: { 'u1-1': { stars: 0, bestScore: 10, completed: false, plays: 3, lost: true, help: 3 } }, endlessBest: {} };
  d.stats.runs = 3;
  show(d, 'ro', { sarpele: 5 });
  expect(screen.getByText('Baia')).toBeInTheDocument();
  expect(screen.getByText('La jocul acesta nu poți pierde.')).toBeInTheDocument();
});

it('the first win brings one quiet line to the character; none before it, nor after the second day', () => {
  const line = () => document.querySelector('[data-make-me]');
  const won = (days: number) => {
    const d = emptyData();
    d.games.sarpele = { levels: { 'u1-1': { stars: 2, bestScore: 10, completed: true, plays: 1 } }, endlessBest: {} };
    d.stats = { ...d.stats, runs: 1, wins: 1 };
    d.xp = { total: 20 * days, byDay: Object.fromEntries(Array.from({ length: days }, (_, i) => [`2026-01-0${i + 1}`, 20])) };
    return d;
  };
  const first = show(won(1), 'ro', { sarpele: 5 });
  expect(line()).toHaveTextContent('Fă-ți personajul tău');
  expect(line()).toHaveAttribute('href', '/jocuri/profil/');
  first.unmount();
  show(won(3), 'ro', { sarpele: 5 }).unmount();
  expect(line()).toBeNull();
  const lost = won(1);
  lost.stats.wins = 0;
  show(lost, 'ro', { sarpele: 5 });
  expect(line()).toBeNull();
});
