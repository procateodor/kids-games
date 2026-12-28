import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LEAGUE_TIERS, RIVALS, dailyQuests, dayKey, emptyData, gamificationStrings, selectLeague, selectQuests, useGamificationStore, weekStartKey, type GamificationData } from '@/platform/gamification';
import { dressed } from '@/platform/gamification/engine';
import type * as Ui from '@poiana/ui';
import { flyTo } from '@poiana/ui';
import { MotionConfig } from 'motion/react';
import { MemoryRouter, useLocation, useNavigate, type NavigateFunction } from 'react-router';
import { LeagueBoard, LeagueNews, QuestList, SidePanel, StatsRow } from './Side';
import { GamesFrame } from './Frame';
import { useHeldGems } from './heldGems';
import { sentPace } from './progress';
import { GAMES_STRINGS } from './strings';

// (the flight itself is motion.test.tsx's; here one is held in the air)
vi.mock('@poiana/ui', async (load) => { const ui = await load<typeof Ui>(); return { ...ui, flyTo: vi.fn(ui.flyTo) }; });
const real = await vi.importActual<typeof Ui>('@poiana/ui');

describe('chests left unopened', () => {
  it('say once, over the day’s quests, that their gems came by themselves (D-216)', () => {
    const list = () => render(<MemoryRouter><QuestList data={emptyData()} now={Date.now()} locale="ro" s={GAMES_STRINGS.ro} /></MemoryRouter>);
    useGamificationStore.setState({ chestsLeft: 0 });
    const none = list();
    expect(none.container.querySelector('[data-chests-left]')).toBeNull();
    none.unmount();
    useGamificationStore.setState({ chestsLeft: 25 });
    expect(list().container.querySelector('[data-chests-left]')).toHaveTextContent('Din cuferele rămase ai primit 25 de pietre prețioase.');
    useGamificationStore.setState({ chestsLeft: 0 });
  });
});

describe('the week’s league', () => {
  it('in the last league, where nobody moves up, a place on the podium is the good news, on the hub too', () => {
    const news = (rank: number, tier = 9) => {
      const data = emptyData();
      data.league = { ...data.league, tier, pending: { weekStart: '2026-12-14', rank, xp: 600, fromTier: tier, toTier: tier, outcome: 'stayed', gems: 0 } };
      const { container, unmount } = render(<LeagueNews data={data} locale="ro" still onlyUp />);
      const says = container.querySelector('h2')?.textContent ?? null;
      unmount();
      return says;
    };
    expect(news(1)).toBe('Bravo! Ai câștigat săptămâna în Liga de Diamant!');
    expect(news(3)).toBe('Bravo! Ai urcat pe podium în Liga de Diamant!');
    expect(news(4)).toBeNull();
    expect(news(1, 8)).toBeNull();
  });

  it('names the league once in last week’s outcome („Ai urcat în Liga de Liga de Argint!”)', () => {
    const data = emptyData();
    const weekStart = '2026-12-14';
    data.league = { ...data.league, tier: 1, pending: { weekStart, rank: 1, fromTier: 0, toTier: 1, outcome: 'promoted' } as never };
    const now = Date.now();
    render(<LeagueBoard data={data} now={now} locale="ro" titleId="t" />, { wrapper: MemoryRouter });
    expect(screen.getByText('Bravo! Ai urcat în Liga de Argint!')).toBeInTheDocument();
  });
});

describe('the league, for a child', () => {
  // a Wednesday afternoon, when the rivals have points
  const now = new Date(2026, 11, 23, 16).getTime();
  const last = () => {
    const data = emptyData();
    data.league = { weekStart: weekStartKey(now), tier: 1, pending: null };
    data.xp.byDay = { [dayKey(now)]: 1 };
    return { data, now };
  };

  it('shows each rival as the animal it is, and says they are invented', () => {
    const { data, now } = last();
    render(<LeagueBoard data={data} now={now} locale="ro" titleId="t" />, { wrapper: MemoryRouter });
    const animals = [...document.querySelectorAll('[data-slot=league-table] [data-animal]')].map((e) => e.getAttribute('data-animal'));
    expect(animals).toEqual(selectLeague(data, now).rows.filter((r) => !r.isPlayer).map((r) => r.animal));
    expect(screen.getByText('Animalele din ligă sunt prieteni inventați, nu copii adevărați.')).toBeInTheDocument();
  });

  it('every rival has a face', () => {
    const seen = new Set<string>();
    for (let week = 0; week < 60 && seen.size < RIVALS.length; week++) {
      const data = emptyData();
      const { unmount } = render(<LeagueBoard data={data} now={now + week * 7 * 86_400_000} locale="en" titleId="t" />, { wrapper: MemoryRouter });
      for (const e of document.querySelectorAll('[data-animal]')) seen.add(e.getAttribute('data-animal')!);
      unmount();
    }
    expect(seen).toEqual(new Set(RIVALS.map((r) => r.animal)));
  });

  it('names the next one up and what passes them, wherever the child stands, and never threatens a drop', () => {
    for (const locale of ['ro', 'en'] as const) {
      const { data, now } = last();
      const league = selectLeague(data, now);
      const ahead = league.rows[league.playerRank - 2]!;
      const { unmount } = render(<MemoryRouter><SidePanel data={data} now={now} locale={locale} page="games" /></MemoryRouter>);
      expect(screen.getByText(new RegExp(gamificationStrings[locale].rival[ahead.id as keyof typeof gamificationStrings.ro.rival]))).toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/coborâre|moves down/);
      unmount();
    }
  });

  it('from the first place the next step is the child’s own last week', () => {
    const at = (before: number) => {
      const data = emptyData();
      data.league = { weekStart: weekStartKey(now), tier: 0, pending: null };
      data.xp.byDay = { [dayKey(now)]: 2000, ...(before ? { [dayKey(now - 7 * 86_400_000)]: before } : {}) };
      return data;
    };
    for (const [before, text] of [[2100, 'Bravo! Ești în fruntea clasamentului. Încă 101 XP și treci și de săptămâna ta trecută.'], [1500, 'Bravo! Ești în fruntea clasamentului. Ai trecut și de săptămâna ta trecută!'], [9000, 'Bravo! Ești în fruntea clasamentului.'], [0, 'Bravo! Ești în fruntea clasamentului.']] as const) {
      const { unmount } = render(<LeagueBoard data={at(before)} now={now} locale="ro" titleId="t" />, { wrapper: MemoryRouter });
      expect(screen.getByText(text)).toBeInTheDocument();
      unmount();
    }
  });

  it('nobody moves down, and the last league says that it is the last', () => {
    for (const [tier, locale, says] of [[1, 'ro', 'Primii 5 urcă în liga următoare'], [9, 'ro', 'Ai ajuns în cea mai înaltă ligă!'], [9, 'en', 'You reached the highest league!']] as const) {
      const { data } = last();
      data.league.tier = tier;
      const { unmount } = render(<LeagueBoard data={data} now={now} locale={locale} titleId="t" />, { wrapper: MemoryRouter });
      expect(screen.getByText(says)).toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/coboar|cobor|demotion|move down/i);
      expect(document.querySelector('[data-slot=league-table] .text-danger-text')).toBeNull();
      unmount();
    }
  });

  it('last week’s end is told once: a step up on the hub too, the rest on the league’s page; the focus goes to the title', () => {
    const at = (outcome: 'promoted' | 'stayed', toTier: number) => {
      const data = emptyData();
      data.league = { weekStart: weekStartKey(Date.now()), tier: toTier, pending: { weekStart: '2026-12-14', rank: outcome === 'promoted' ? 3 : 13, xp: 50, fromTier: 1, toTier, outcome, gems: outcome === 'promoted' ? 50 : 0 } };
      act(() => useGamificationStore.setState({ data }));
      return data;
    };
    const up = at('promoted', 2);
    const first = render(<><h1 id="games-title" tabIndex={-1}>t</h1><LeagueNews data={up} locale="ro" still onlyUp /></>);
    expect(screen.getByRole('heading', { name: 'Bravo! Ai urcat în Liga de Aur!' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Super!' }));
    expect(useGamificationStore.getState().data.league.pending).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    first.unmount();
    const down = at('stayed', 0);
    const hub = render(<LeagueNews data={down} locale="ro" still onlyUp />);
    expect(hub.container).toBeEmptyDOMElement();
    hub.unmount();
    render(<LeagueNews data={down} locale="ro" still />);
    expect(screen.getByRole('heading')).toHaveTextContent(LEAGUE_TIERS[0] === 'bronze' ? 'Liga de Bronz' : '');
    expect(document.body.textContent).not.toContain('13'); // among the last five the place is left unsaid
    expect(document.body.textContent).toContain('Începe o săptămână nouă!');
    cleanup();
    // (the week that ended is the last one played, not always the one just gone: a child away for two months read „Săptămâna trecută”)
    down.league.pending!.rank = 7;
    render(<LeagueNews data={down} locale="ro" still />);
    expect(screen.getByText('Ai terminat săptămâna pe locul 7.')).toBeInTheDocument();
    act(() => useGamificationStore.getState().reset());
  });
});

describe('the day', () => {
  const withQuests = (claimed: number) => {
    const data = emptyData();
    const now = Date.now();
    const quests = dailyQuests(dayKey(now));
    data.quests = { day: dayKey(now), progress: Object.fromEntries(quests.map((q) => [q.id, q.target])), claimed: quests.slice(0, claimed).map((q) => q.id) };
    return { data, now };
  };

  it('all three chests open is a proud end; before that no clock counts down', () => {
    const some = render(<QuestList {...withQuests(1)} locale="ro" s={GAMES_STRINGS.ro} />);
    expect(screen.getByText('Mâine vin misiuni noi.')).toBeInTheDocument();
    some.unmount();
    render(<QuestList {...withQuests(3)} locale="ro" s={GAMES_STRINGS.ro} />);
    expect(screen.getByText('Gata cu misiunile de azi! Mâine vin altele noi.')).toBeInTheDocument();
  });

  it('a chest closed, the focus goes on to the next chest’s key, and after the last to the quest just done', async () => {
    const { data } = withQuests(1);
    act(() => useGamificationStore.setState({ data }));
    const List = () => <QuestList data={useGamificationStore((s) => s.data)} now={Date.now()} locale="ro" s={GAMES_STRINGS.ro} />;
    render(<List />);
    const open = async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Ia cufărul' })[0]!);
      fireEvent.click(await screen.findByRole('button', { name: 'Continuă' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    };
    await open();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ia cufărul' })).toHaveFocus());
    await open();
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-quest', Object.keys(data.quests.progress)[2]));
    act(() => useGamificationStore.getState().reset());
  });

  it('the gem counter keeps its number while the chest is open, and takes the gems as they come to it (D-276)', async () => {
    const { data, now } = withQuests(2);
    data.gems = 40;
    act(() => useGamificationStore.setState({ data }));
    function Page() {
      const d = useGamificationStore((s) => s.data);
      return <><StatsRow data={d} now={now} locale="ro" /><QuestList data={d} now={now} locale="ro" s={GAMES_STRINGS.ro} /></>;
    }
    const { unmount } = render(<MemoryRouter><MotionConfig reducedMotion="always"><Page /></MotionConfig></MemoryRouter>);
    const shown = () => document.querySelector('[data-slot=stat-pill][data-kind=gems]')!.textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Ia cufărul' }));
    await screen.findByRole('dialog');
    // the child's own from the first moment; the counter waits
    const { gems } = useGamificationStore.getState().data;
    expect(gems).toBeGreaterThan(40);
    expect(shown()).toBe('40');
    fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    await waitFor(() => expect(shown()).toContain(String(gems)));
    unmount();
    act(() => useGamificationStore.getState().reset());
  });

  it('a second chest’s gems wait for their own flight: the first one’s landing does not let them go (D-276)', async () => {
    const { data, now } = withQuests(1);
    data.gems = 40;
    act(() => useGamificationStore.setState({ data }));
    function Page() {
      const d = useGamificationStore((s) => s.data);
      return <><StatsRow data={d} now={now} locale="ro" /><QuestList data={d} now={now} locale="ro" s={GAMES_STRINGS.ro} /></>;
    }
    const box = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 10, 40, 40));
    const flights: Array<() => void> = [];
    vi.mocked(flyTo).mockImplementation((_from, _to, o) => { flights.push(() => o?.onLand?.()); return () => {}; });
    const { unmount } = render(<MemoryRouter><Page /></MemoryRouter>);
    const shown = () => document.querySelector('[data-slot=stat-pill][data-kind=gems]')!.textContent;
    const gems = () => useGamificationStore.getState().data.gems;
    try {
      fireEvent.click(screen.getAllByRole('button', { name: 'Ia cufărul' })[0]!);
      const one = gems();
      fireEvent.click(await screen.findByRole('button', { name: 'Continuă' }));
      expect(shown()).toBe('40');
      expect(flights).toHaveLength(1);
      // the next chest is opened with the first one's gems still in the air
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      fireEvent.click(screen.getByRole('button', { name: 'Ia cufărul' }));
      expect(gems()).toBeGreaterThan(one);
      act(() => flights[0]!());
      await waitFor(() => expect(shown()).toContain(String(one)));
      expect(shown()).not.toContain(String(gems()));
    } finally {
      unmount();
      box.mockRestore();
      vi.mocked(flyTo).mockReset().mockImplementation(real.flyTo);
      act(() => useGamificationStore.getState().reset());
    }
    expect(useHeldGems.getState().held).toBe(0);
  });

  it('a page rises as one comes to it, and stands where it was on the way back (D-276)', () => {
    const { data, now } = withQuests(3);
    let go!: NavigateFunction;
    function At() {
      go = useNavigate();
      const { pathname } = useLocation();
      return <GamesFrame key={pathname} titleId="t" page="games" data={data} now={now} locale="ro" still={false}>x</GamesFrame>;
    }
    render(<MemoryRouter initialEntries={['/jocuri']}><At /></MemoryRouter>);
    const rises = () => screen.getByRole('main').classList.contains('rise-stagger');
    act(() => void go('/jocuri/misiuni'));
    expect(rises()).toBe(true);
    act(() => void go(-1));
    expect(rises()).toBe(false);
  });

  it('chests that wait are counted on the quests’ tab', () => {
    const { data, now } = withQuests(1);
    const { unmount } = render(<MemoryRouter><GamesFrame titleId="t" page="games" data={data} now={now} locale="ro" still>x</GamesFrame></MemoryRouter>);
    expect(document.querySelector('[data-slot=tab-bar] [data-count]')).toHaveAttribute('data-count', '2');
    expect(screen.getByRole('link', { name: 'Misiuni, 2 cufere de deschis' })).toBeInTheDocument();
    unmount();
    render(<MemoryRouter><GamesFrame titleId="t" page="games" {...withQuests(3)} locale="ro" still>x</GamesFrame></MemoryRouter>);
    expect(document.querySelector('[data-slot=tab-bar] [data-count]')).toBeNull();
  });

  it('the goal is the child’s to pick, on the XP’s card', async () => {
    act(() => useGamificationStore.getState().reset());
    const Counters = () => <StatsRow data={useGamificationStore((s) => s.data)} now={Date.now()} locale="ro" />;
    render(<Counters />);
    fireEvent.click(screen.getByRole('button', { name: '0 puncte XP azi' }));
    const card = await screen.findByRole('dialog');
    // (the first day: any level)
    expect(card).toHaveTextContent('Câștigă 15 XP');
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('aria-label'))).toEqual(['15 XP: un nivel', '60 XP: cam 2–3 niveluri', '100 XP: cam 3–4 niveluri', '150 XP: cam 4–6 niveluri']);
    for (const [name, asks] of [['150 XP: cam 4–6 niveluri', 'Câștigă 150 de XP'], ['60 XP: cam 2–3 niveluri', 'Câștigă 60 de XP']]) {
      fireEvent.click(screen.getByRole('radio', { name }));
      expect(screen.getByRole('radio', { name })).toBeChecked();
      expect(card).toHaveTextContent(asks!);
      expect(card.querySelector('[data-goal-about]')).toHaveTextContent(name!);
    }
    act(() => useGamificationStore.getState().reset());
  });

  it('the streak’s card speaks of what grows and what is kept, never of what is lost', async () => {
    const data = emptyData();
    const yesterday = dayKey(Date.now() - 86_400_000);
    data.streak = { ...data.streak, current: 6, longest: 9, coveredThrough: yesterday, activeDays: [yesterday] };
    for (const [locale, name, grows, kept] of [['ro', '6 zile la rând', 'Joacă azi și flacăra ajunge la 7!', 'Recordul tău: 9 zile la rând'], ['en', '6 day streak', 'Play today and the flame grows to 7!', 'Your best: 9 days in a row']] as const) {
      const { unmount } = render(<MemoryRouter><StatsRow data={data} now={Date.now()} locale={locale} /></MemoryRouter>);
      fireEvent.click(screen.getByRole('button', { name }));
      const card = await screen.findByRole('dialog');
      expect(card).toHaveTextContent(grows);
      expect(card).toHaveTextContent(kept);
      expect(card.textContent).not.toMatch(/pierz|lose/i);
      unmount();
    }
  });
});

describe('the counters of a new child', () => {
  const frame = (data = emptyData()) => render(<MemoryRouter><GamesFrame titleId="t" page="games" data={data} now={Date.now()} locale="ro" still>{null}</GamesFrame></MemoryRouter>);
  // (a phone's row and the laptop's column's)
  const rows = () => screen.queryAllByRole('button', { name: /inimi$/ }).length;

  it('come with the first run: nothing stands over the first key of a new child', () => {
    const { unmount } = frame();
    expect(rows()).toBe(0);
    unmount();
    const data = emptyData();
    data.stats.runs = 1;
    frame(data);
    expect(rows()).toBe(2);
  });

  it('the gems’ card shows the third thing they buy, and leads to it', async () => {
    render(<MemoryRouter><StatsRow data={{ ...emptyData(), gems: 7350 }} now={Date.now()} locale="ro" /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: /pietre prețioase$/ }));
    expect(await screen.findByRole('link', { name: 'Alege ajutoare în Șarpele' })).toHaveAttribute('href', '/joaca/sarpele/fara-sfarsit/calm');
  });

  it('a quest or the boosts lead a beginner to a calm run; to the usual pace once they know the game, or to that of their record', () => {
    const lv = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, { stars: 1 as const, bestScore: 1, completed: true, plays: 1 }]));
    const pace = (levels: number, endlessBest = {}) => sentPace({ ...emptyData(), games: { sarpele: { levels: lv(levels), endlessBest } } }, 'sarpele');
    expect(sentPace(emptyData(), 'sarpele')).toBe('calm');
    expect([pace(2), pace(3), pace(0, { calm: 90 }), pace(0, { turbo: 90 })]).toEqual(['calm', 'classic', 'calm', 'turbo']);
    // each quest that names a game, on a day that has one
    let links = 0;
    for (let d = 1; d <= 12; d++) {
      const day = render(<MemoryRouter><QuestList data={emptyData()} now={new Date(2027, 2, d, 12).getTime()} locale="ro" s={GAMES_STRINGS.ro} played={{}} /></MemoryRouter>);
      day.container.querySelectorAll('[data-quest-game]').forEach((a) => {
        const other = !!a.closest('[data-quest^="games-"]');
        links++;
        // (another game is met on its own page)
        expect(a.getAttribute('href')).toMatch(other ? /\/jocuri\/\w+\/$/ : /\/fara-sfarsit\/calm$/);
      });
      day.unmount();
    }
    expect(links).toBeGreaterThan(5);
  });

  it('the quest of the character leads to it until it is done', () => {
    const dressDay = Array.from({ length: 13 }, (_, i) => new Date(2027, 2, 1 + i, 12).getTime()).find((t) => selectQuests(emptyData(), t).some((q) => q.kind === 'dress'))!;
    const list = (data: GamificationData) => render(<MemoryRouter><QuestList data={data} now={dressDay} locale="ro" s={GAMES_STRINGS.ro} played={{}} /></MemoryRouter>);
    const todo = list(emptyData());
    expect(screen.getByRole('link', { name: 'Mergi la personaj' })).toHaveAttribute('href', expect.stringContaining('/jocuri/profil'));
    todo.unmount();
    list(dressed(emptyData(), dressDay));
    expect(screen.queryByRole('link', { name: 'Mergi la personaj' })).toBeNull();
    expect(screen.getAllByRole('button', { name: /Ia cufărul/ })).toHaveLength(1);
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
    const one = render(<MemoryRouter><StatsRow data={of(1, 1)} now={Date.now()} locale="ro" /></MemoryRouter>);
    for (const name of ['O zi la rând', '1 piatră prețioasă', '0 puncte XP azi']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
    one.unmount();
    render(<MemoryRouter><StatsRow data={of(25, 120)} now={Date.now()} locale="ro" /></MemoryRouter>);
    for (const name of ['25 de zile la rând', '120 de pietre prețioase']) expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('hand the focus to their card when opened with a key, so its shop is a Tab away', async () => {
    render(<MemoryRouter><StatsRow data={of(1, 500)} now={Date.now()} locale="ro" /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: '500 de pietre prețioase' }));
    const card = await screen.findByRole('dialog');
    expect(card).toHaveFocus();
    expect(card.querySelector('button:not(:disabled)')).not.toBeNull();
  });

  it('say how many gems are missing beside a key greyed for want of them', async () => {
    render(<MemoryRouter><StatsRow data={of(1, 5)} now={Date.now()} locale="ro" /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: '5 pietre prețioase' }));
    expect((await screen.findAllByText(/^Îți mai trebuie \d+ de pietre prețioase$/)).length).toBeGreaterThan(0);
  });

  describe('with a mouse', () => {
    const key = () => screen.getByRole('button', { name: '500 de pietre prețioase' });
    const wait = (ms: number) => act(() => new Promise<void>((r) => { setTimeout(r, ms); }));
    const mouse = { pointerType: 'mouse' };

    it('stay shut when the page brings one under a mouse at rest, and open once the mouse moves on it', async () => {
      render(<MemoryRouter><StatsRow data={of(1, 500)} now={Date.now()} locale="ro" /></MemoryRouter>);
      fireEvent.pointerEnter(key(), mouse);
      await wait(250);
      expect(screen.queryByRole('dialog')).toBeNull();
      fireEvent.pointerMove(key(), mouse);
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
    });

    it('keep the card the hover has opened when the key is clicked, and shut it on the next click', async () => {
      render(<MemoryRouter><StatsRow data={of(1, 500)} now={Date.now()} locale="ro" /></MemoryRouter>);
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
