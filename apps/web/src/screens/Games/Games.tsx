import { Fragment, Suspense, lazy, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Play, SearchX } from 'lucide-react';
import { TrophyIcon } from './QuestIcons';
import { BookmarkIcon, Button, buttonVariants, FinishIcon, GoalBar, SparkleIcon, StarIcon, cn, formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { GAMES, gamePath, type GameMeta } from '@/games/registry';
import { GameIcon } from '@/games/icons';
import { MedalMark } from '@/medals/MedalArt';
import { MedalsBefore } from '@/medals/News';
import { gameMedal } from '@/medals/steps';
import { dayKey, selectDailyGoal, useGamification, useGamificationSync, useNow, type Material } from '@/platform/gamification';
import { useHomeWay } from '@/platform/offline/homeScreen';
import { useHub } from '@/platform/hub/hubStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { playNextPath } from '@/screens/Play/next';
import { DuoCard } from '@/screens/Duo/DuoCard';
import { OutOf } from './Fact';
import { GamesFrame } from './Frame';
import { GameToolbar, NO_FILTERS, filtersOn, matches, useGameFilters, useGameSort, type GameFilters } from './Filters';
import { LeagueNews } from './Side';
import { ByeCard, useBye } from './ByeCard';
import { TodayCard } from './TodayCard';
import { homeOffer } from './homeOffer';
import { todayOf } from './today';
import { GAMES_STRINGS } from './strings';
import { useUnseen } from './unseen';
import { activityOf, hubProgress, orderGames, statusOf, type GameProgress } from './progress';
import { threeFor } from './three';
import { turnWeek } from './week';

const GamePicture = lazy(() => import('./GamePicture'));
const TodayThree = lazy(() => import('./TodayThree'));
/** Where the pictures of the new games stand three to a row, not two (Tailwind's `sm`). */
const WIDE = '(min-width: 40rem)';
const onWide = (cb: () => void) => { const q = window.matchMedia?.(WIDE); q?.addEventListener('change', cb); return () => q?.removeEventListener('change', cb); };
const WeekCard = lazy(() => import('./WeekCard'));
/** Its place, from the page's first picture on: the day's card stood there for a moment, and took what had come to the meadow for told (D-263). */
const WEEK_COMES = <div className="slab-border h-[30rem] rounded-2xl bg-card" />;
const HomeCard = lazy(() => import('./HomeCard'));

/*
 * `/jocuri`, the games (D-128): every game as a card in the middle column, as Duolingo shows its sections (what is
 * inside, how far the child is, the way in, and the game's picture in the corner), then a place for the next games.
 * The league and the quests have pages of their own; the right-hand panel leads to them. Since D-168 the list has an
 * order (by progress unless another is picked), favourites (a bookmark on each card, kept on the device) and one row of
 * keys for the order, the favourites and the filters.
 */
export function Games() {
  const { t } = useTranslation('shell');
  useDocumentTitle(t('seo.games'));
  useLibraryPage({ fluid: true });
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const s = GAMES_STRINGS[locale];
  const [filters, setFilters] = useGameFilters();
  const [sort, setSort] = useGameSort();
  const favourites = useHub((h) => h.favourites);
  const played = useHub((h) => h.played);
  const seen = useHub((h) => h.seen);
  const listRef = useRef<HTMLUListElement>(null);
  const favouritesKey = useRef<HTMLButtonElement>(null);

  // how much each game has been played; a game whose number grew since the hub last looked was played since then
  const activity = useMemo(() => Object.fromEntries(GAMES.map((g) => [g.id, activityOf(data, g.id)])), [data]);
  useEffect(() => { useHub.getState().noteActivity(activity, Date.now()); }, [activity]);
  const lastPlayed = (id: string) => (seen[id] !== undefined && activity[id]! > seen[id] ? now : (played[id] ?? 0));

  // every game of the registry (games/registry.ts) with the child's progress in it; the list shows those the filters
  // keep, in the order asked for, and the first card picks the one to play now whatever the list shows
  const entries = GAMES.map((game, index) => {
    const progress = hubProgress(data, game);
    return { game, index, progress, title: game.title[locale], lastPlayed: lastPlayed(game.id) };
  });
  // the first look of a new week turns the one before into a picture (week.ts), shown until the child has seen it
  const news = useHub((h) => h.news);
  // the child has just said „Gata pe azi”
  const bye = useBye(now);
  const levels = entries.reduce((n, e) => n + e.progress.done, 0);
  const stars = entries.reduce((n, e) => n + e.progress.stars, 0);
  const mark = useHub((h) => h.week);
  const turned = turnWeek(mark, now, { stars, levels, seen: activity, byDay: data.xp.byDay });
  useEffect(() => { if (turned) useHub.getState().remember(turned); }, [turned]);
  const noteOpen = (id: string) => useHub.getState().notePlayed(id, Date.now());
  const last = entries.reduce((a, e) => (e.lastPlayed > a.lastPlayed ? e : a));
  
  // once, on a day that went well: a grown-up is told of the Home Screen (homeOffer.ts)
  const asked = useSettings((s) => s.homeAsked);
  const classroom = useSettings((s) => s.classroomMode);
  const today = dayKey(now);
  useHomeWay();
  const home = classroom ? null : homeOffer({ asked, today, goalMet: selectDailyGoal(data, now).met, days: Object.values(data.xp.byDay).filter((n) => n > 0).length });
  // (only in the order by progress do the games not played yet stand together, so only there are they pictures side by side)
  const tiles = sort === 'progress';
  // the first days, one thing at a time (D-262): the row that orders and filters stood between a child and the pictures, and
  // the game of the first card stood among them again. They come with the third game begun, or once they are used
  const under = entries.filter((e) => statusOf(e.progress) !== 'new').length;
  const needed = classroom || under >= 3 || favourites.length > 0 || !tiles || filtersOn(filters) > 0 || filters.favourites;
  const [settled, setSettled] = useState(needed);
  if (needed && !settled) setSettled(true);
  const first = settled || bye || news ? null : todayOf(data, entries, now).entry.game.id;
  const games = orderGames(
    entries.filter(({ game, progress }) => game.id !== first && matches({ ...game.facets, status: statusOf(progress), favourite: favourites.includes(game.id) }, filters)),
    sort,
    locale,
  );

  // (on the first days „În doi” comes after the first row of pictures: under them all it lay five screens down, and two who came together did not find it)
  const row = useSyncExternalStore(onWide, () => (window.matchMedia?.(WIDE).matches ? 3 : 2));
  const duoAt = settled ? -1 : Math.min(games.length, games.filter((g) => statusOf(g.progress) !== 'new').length + row) - 1;
  const three = !bye && settled && data.stats.runs > 0 ? threeFor(entries, now, todayOf(data, entries, now).entry.game.id) : [];

  useUnseen(listRef, `${locale} ${games.map((g) => (tiles && statusOf(g.progress) === 'new' ? '' : '+') + g.game.id).join(' ')}`);

  const toggleFavourite = (id: string, at: number) => {
    // with only the favourites shown, taking a card off the favourites takes it off the list: the focus goes to the next card's bookmark
    // (or the one before, or the favourites key), never lost to the page
    const leaving = filters.favourites && favourites.includes(id);
    useHub.getState().toggleFavourite(id);
    if (leaving) {
      requestAnimationFrame(() => {
        const keys = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-favourite]');
        (keys?.[at] ?? keys?.[at - 1] ?? favouritesKey.current)?.focus();
      });
    }
  };

  return (
    <GamesFrame titleId="games-title" page="games" data={data} now={now} locale={locale} still={still} tellsMedals={bye}>
      {/* (read aloud but not drawn where a screen is short for its letters, `em` here being the reader's own size: the tab says it too, and the
          first card's key has to be on the first screen) */}
      <header className="grid gap-2 [@media(max-height:38.75em)]:sr-only">
        <h1 id="games-title" tabIndex={-1} className="text-display font-black text-heading outline-none">{s.title}</h1>
        {/* (nor the lead on a phone, where the friend in the first card says as much) */}
        <p className="max-w-prose text-body-lg text-muted-foreground max-sm:hidden">{s.hub.lead}</p>
      </header>
      {/* (a week just gone, one good picture and one key; then what to play today) */}
      {bye ? <ByeCard data={data} who={last.game.landing.host.who} now={now} locale={locale} still={still} /> : news && data.xp.total > 0 ? <Suspense fallback={WEEK_COMES}><WeekCard news={news} data={data} now={now} locale={locale} still={still} /></Suspense> : turned?.news && data.xp.total > 0 ? WEEK_COMES : (
        <>
          <LeagueNews data={data} locale={locale} still={still} onlyUp />
          <TodayCard data={data} entries={entries} now={now} locale={locale} still={still} onOpen={noteOpen} />
          <MedalsBefore data={data} locale={locale} />
        </>
      )}
      {three.length === 3 && <Suspense fallback={<div className="h-44 sm:h-56" />}><TodayThree three={three} locale={locale} still={still} onOpen={noteOpen} /></Suspense>}
      {settled && <DuoCard locale={locale} still={still} />}
      {home && <Suspense fallback={null}><HomeCard way={home} today={today} locale={locale} /></Suspense>}
      {settled && <GameToolbar locale={locale} filters={filters} onFilters={setFilters} sort={sort} onSort={setSort}
        shown={games.length} total={GAMES.length} favouritesRef={favouritesKey} />}
      <ul ref={listRef} aria-label={s.hub.gamesLabel}
        className={cn('grid gap-4', tiles ? 'grid-cols-2 max-[359px]:gap-2 max-[19rem]:grid-cols-[minmax(0,1fr)] sm:grid-cols-3' : 'grid-cols-[minmax(0,1fr)]')}>
        {games.map(({ game, progress }, at) => {
          const tile = tiles && statusOf(progress) === 'new';
          const Card = tile ? NewGame : HubCard;
          return (
            <Fragment key={game.id}>
            <li className={tile ? undefined : 'col-span-full'}>
              <Card game={game} locale={locale} progress={progress} made={gameMedal(data, game).made} still={still}
                favourite={favourites.includes(game.id)} onFavourite={() => toggleFavourite(game.id, at)}
                onOpen={() => noteOpen(game.id)} />
            </li>
            {at === duoAt && <li className="col-span-full"><DuoCard locale={locale} still={still} /></li>}
            </Fragment>
          );
        })}
        {games.length === 0 && <NoGames locale={locale} filters={filters} onClear={() => setFilters(NO_FILTERS)} />}
        <li className="col-span-full"><SoonCard locale={locale} /></li>
      </ul>
    </GamesFrame>
  );
}

/** Nothing left: no favourite yet (with only the favourites shown and nothing else on), or no game for this choice. Either way, one key clears it. */
function NoGames({ locale, filters, onClear }: { locale: Locale; filters: GameFilters; onClear(): void }) {
  const s = GAMES_STRINGS[locale].filters;
  const noFavourites = filters.favourites && filtersOn(filters) === 0;
  return (
    <li className="col-span-full grid grid-cols-[minmax(0,1fr)] justify-items-center gap-3 rounded-2xl border-2 border-border bg-card p-8 text-center max-[19rem]:p-4">
      {noFavourites ? <BookmarkIcon className="size-10" /> : <SearchX aria-hidden className="size-10 text-muted-foreground" />}
      <h2 className="text-h3 font-black text-heading">{noFavourites ? s.noFavourites : s.none}</h2>
      <p className="max-w-sm text-small text-muted-foreground">{noFavourites ? s.noFavouritesLead : s.noneLead}</p>
      <Button variant="secondary" size="sm" className="max-[19rem]:h-auto max-[19rem]:min-h-10 max-[19rem]:max-w-full max-[19rem]:shrink max-[19rem]:py-2 max-[19rem]:whitespace-normal" onClick={onClear}>{noFavourites ? s.showAll : s.clear}</Button>
    </li>
  );
}

/** A card's one link, laid over all of it. */
const WHOLE_CARD = 'absolute inset-0 z-1 rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring';

interface CardProps { game: GameMeta; locale: Locale; progress: GameProgress; /** What its medal is made of. */ made: Material | null; still: boolean; favourite: boolean; onFavourite(): void; onOpen(): void }

/**
 * A game not played yet, as a picture among others like it (two to a row on a phone, three from a tablet up): its own
 * scene with its friend, its name and a play sign; the whole of it is the way in. A child met a long column of the same
 * card with zeros on it; now what there is to discover is seen at a glance, by one who cannot read too. Only in the
 * order by progress, where the new games stand together, after those under way.
 */
function NewGame({ game, locale, progress: p, still, favourite, onFavourite, onOpen }: CardProps) {
  const s = GAMES_STRINGS[locale];
  const title = game.title[locale];
  return (
    <article data-new-game={game.id}
      className={cn('slab-border relative flex h-full flex-col rounded-2xl bg-card', !still && 'translate-y-0 transition-[translate] duration-200 ease-(--ease-out) hover:-translate-y-0.5 has-[[data-pad-start]:is(:active,[data-pressed=true])]:translate-y-0.5')}>
      {/* (over the whole card, under the bookmark) */}
      <Link to={gamePath(game.slug)} aria-label={`${s.hub.start} ${title}`} data-pad-start="" onClick={onOpen} className={WHOLE_CARD} />
      <FavouriteKey on={favourite} label={s.hub.favourite(title)} still={still} onToggle={onFavourite} />
      <Suspense fallback={<span className={cn('h-28 rounded-t-[calc(1rem-2px)] sm:h-32', game.landing.tint)} />}><GamePicture game={game} className="h-28 rounded-t-[calc(1rem-2px)] sm:h-32" /></Suspense>
      {/* (where a card is narrow for its letters the name has the row to itself, over the levels and the sign: beside the sign it was „Autostra-da”) */}
      <div className="flex flex-1 items-center gap-2 p-3 max-[24rem]:grid max-[24rem]:grid-cols-[minmax(0,1fr)_auto] max-[24rem]:content-between max-[24rem]:gap-y-1 max-[22.4rem]:p-2">
        <div className="grid min-w-0 flex-1 gap-1 max-[24rem]:contents">
          <h2 className="text-body leading-tight font-black text-balance text-heading [overflow-wrap:anywhere] max-[24rem]:col-span-2 max-[22.4rem]:text-small max-[22.4rem]:leading-tight">{title}</h2>
          {/* (how many levels it has, as on every card: D-157) */}
          <p className="flex items-center gap-1 text-small font-black tabular-nums text-muted-foreground [&>svg]:size-5"><FinishIcon /><span aria-hidden>{p.total}</span><span className="sr-only">{s.hub.levelCount(p.total)}</span></p>
        </div>
        {/* (a sign, not a key: the whole card is the key) */}
        <span aria-hidden className={cn(buttonVariants({ size: 'icon-sm' }), 'shrink-0')}><Play className="fill-current" /></span>
      </div>
    </article>
  );
}

/** A game of the registry as the hub's card: its icon, what is inside, how far the child is, its bookmark and the way in. */
function HubCard({ game, locale, progress: p, made, still, favourite, onFavourite, onOpen }: CardProps) {
  const s = GAMES_STRINGS[locale];
  const started = p.done > 0 || p.best > 0;
  const title = game.title[locale];
  return (
    <GameCard
      href={gamePath(game.slug)}
      title={title}
      art={<><GameIcon id={game.id} />{made && <MedalMark made={made} className="absolute -right-2.5 -bottom-2.5 size-7" />}</>}
      favourite={<FavouriteKey on={favourite} label={s.hub.favourite(title)} still={still} onToggle={onFavourite} />}
      progress={{ value: p.done, max: p.total, label: s.hub.levels(p.done, p.total) }}
      stats={[
        // how many levels it has: a tile like the stars and the record (it was a line over the name, with „Fără sfârșit”, D-157)
        { icon: <FinishIcon />, value: String(p.total), label: s.hub.levelCount(p.total) },
        { icon: <StarIcon />, value: <OutOf n={p.stars} of={p.maxStars} />, label: s.hub.stars(p.stars, p.maxStars) },
        // (the record is of the runs without end: in a game made of levels it stood at 0 for good, D-240)
        ...(game.facets.modes.includes('endless') ? [{ icon: <TrophyIcon />, value: formatCount(p.best, locale), label: s.hub.best(p.best) }] : []),
      ]}
      // (nothing is left to „continue” in a game with every level done)
      cta={statusOf(p) === 'done' ? s.endless.play : started ? s.hub.continue : s.hub.start}
      next={started && statusOf(p) !== 'done' ? playNextPath(game.slug) : undefined}
      onOpen={onOpen}
      still={still}
    />
  );
}

/**
 * A card's favourite key (D-168): a bookmark on a tab in the card's top right corner, grey when off and purple when on
 * (hearts are the shields in the app, so the owner asked for a sign of its own). Pressed, the bookmark sinks; let go,
 * it settles with a small overshoot as it turns on or off (D-180: a press and a settle, the tab itself never peels);
 * under reduced motion it only changes colour.
 */
function FavouriteKey({ on, label, still, onToggle }: { on: boolean; label: string; still: boolean; onToggle(): void }) {
  const id = useId();
  // how many times it has been turned on or off while shown (the "previous props" pattern): each one settles once,
  // the page's first paint none
  const [was, setWas] = useState(on);
  const [turns, setTurns] = useState(0);
  if (was !== on) {
    setWas(on);
    setTurns((n) => n + 1);
  }
  return (
    // a tab glued into the card's top right corner (D-168, the owner's choice of three drawn options): one drawn shape
    // laid over the card's border there, its inner corner rounded and a small concave curve where it meets the top and
    // the right edge. Off, it is the card's own border colour, so the border simply widens into it, the bookmark grey; on,
    // a soft purple (a third of the bookmark's colour over the card's), the border's grey easing into it over a few pixels
    <button type="button" aria-pressed={on} aria-label={label} data-favourite="" data-pad-side="" onClick={onToggle}
      className={cn('group/heart absolute -top-0.5 -right-0.5 z-10 h-[3.25rem] w-[3.75rem] cursor-pointer',
        // (the tab's colour does not change on hover: a gradient's stops keep the colour they were drawn with)
        on ? '[--tab:color-mix(in_oklab,var(--color-purple-500)_32%,var(--card))]' : '[--tab:var(--card-edge)]')}>
      {/* where the border runs into the tab (it stays put while the tab peels); drawn afresh when the tab turns on or
          off: a gradient's stops kept the colour they had, and the purple stayed */}
      <svg key={on ? 'on' : 'off'} aria-hidden viewBox="0 0 60 52" className="absolute inset-0 size-full overflow-visible">
        <defs>
          {/* eased: most of the change happens near the tab, so the border seems to widen into it rather than fade out */}
          <linearGradient id={`${id}-l`} x1="0" x2="1">
            <stop offset="0" style={{ stopColor: 'var(--card-edge)' }} />
            <stop offset="0.55" style={{ stopColor: 'color-mix(in oklab, var(--card-edge) 80%, var(--tab))' }} />
            <stop offset="0.85" style={{ stopColor: 'color-mix(in oklab, var(--card-edge) 35%, var(--tab))' }} />
            <stop offset="1" style={{ stopColor: 'var(--tab)' }} />
          </linearGradient>
          <linearGradient id={`${id}-r`} x1="0" x2="0" y1="1" y2="0">
            <stop offset="0" style={{ stopColor: 'var(--card-edge)' }} />
            <stop offset="0.55" style={{ stopColor: 'color-mix(in oklab, var(--card-edge) 80%, var(--tab))' }} />
            <stop offset="0.85" style={{ stopColor: 'color-mix(in oklab, var(--card-edge) 35%, var(--tab))' }} />
            <stop offset="1" style={{ stopColor: 'var(--tab)' }} />
          </linearGradient>
        </defs>
        <rect x="-24" y="0" width="24" height="2" fill={`url(#${id}-l)`} />
        <rect x="58" y="52" width="2" height="24" fill={`url(#${id}-r)`} />
      </svg>
      <span className={cn('absolute inset-0', !still && '[&_[data-mark]]:transition-[opacity,scale] [&_[data-mark]]:duration-150 group-active/heart:[&_[data-mark]]:scale-85')}>
        <svg aria-hidden viewBox="0 0 60 52" className="absolute inset-0 size-full overflow-visible">
          <path d="M0 2A12 12 0 0 1 12 14V24A16 16 0 0 0 28 40H46A12 12 0 0 1 58 52H60V24A24 24 0 0 0 36 0H0Z" data-tab="" style={{ fill: 'var(--tab)' }} />
        </svg>
        <span data-mark="" className={cn('absolute top-[38.5%] left-[60%] grid -translate-1/2 place-items-center [&_svg]:size-6', !on && 'opacity-50 grayscale group-hover/heart:opacity-80')}>
          {/* re-made on each turn, so its settle plays once (an inner box: the mark's own scale is the press) */}
          <span key={turns} className={cn('grid place-items-center', turns > 0 && !still && 'animate-settle')}><BookmarkIcon /></span>
        </span>
      </span>
    </button>
  );
}

/** The card's key keeps one width whatever it says. */
const KEY_WIDTH = 'min-w-40 max-sm:w-full max-[19rem]:min-w-0 max-[19rem]:shrink max-[19rem]:px-2';

interface GameCardProps {
  href: string;
  title: string;
  /** The game's icon (an app-style tile in itself). */
  art: ReactNode;
  /** The favourite key, a tab in the card's top right corner. */
  favourite: ReactNode;
  progress: { value: number; max: number; label: string };
  /** Its numbers as tiles: a sign and the bare value shown, the whole sentence („17 din 72 stele”) read out. */
  stats: Array<{ icon: ReactNode; value: ReactNode; label: string }>;
  cta: string;
  /** The game's next level: the key goes on with it at once, and the rest of the card opens the game's page. */
  next?: string;
  onOpen(): void;
  /** Motion is off: the card does not lift under a mouse. */
  still?: boolean;
}

/**
 * One game as a tile in two rows (many fit on the page), its heart a tab in the top right corner: its icon beside its name
 * and the levels bar ending in the finish; then how many levels it has, its stars and its record as flat tiles (a large
 * sign and the bare number, as the counters at the top of the page) with the way in at the end (a key named with the
 * game, „Începe Șarpele”). The key keeps one width whatever it says, so the rows above never move between „Începe” and
 * „Continuă”; on a phone it takes the whole row under the numbers.
 */
function GameCard({ href, title, art, favourite, progress, stats, cta, next, onOpen, still = false }: GameCardProps) {
  return (
    // under a mouse the card lifts a little, by translate alone (D-180: it keeps its size, as every card does, D-174); a
    // finger gets no hover, so nothing moves under it (Tailwind's `hover:` is for devices that can hover). It always
    // has a translate (0 at rest): going from none to one made the browser lay the page out again each time a card
    // passed under a still mouse during a scroll
    <article className={cn('group/card slab-border relative grid gap-3 rounded-2xl bg-card p-4 sm:px-5', !still && 'translate-y-0 transition-[translate] duration-200 ease-(--ease-out) hover:-translate-y-0.5 has-[>a:is(:active,[data-pressed=true])]:translate-y-0.5')}>
      {/* (over the whole card, under the bookmark: children press the picture first, and it did nothing) */}
      <Link to={href} aria-label={next ? title : `${cta} ${title}`} data-pad-start={next ? undefined : ''} onClick={onOpen} className={WHOLE_CARD} />
      {favourite}
      <div className="flex items-center gap-3 max-[19rem]:flex-wrap sm:gap-4">
        <span aria-hidden className="relative grid size-16 shrink-0 place-items-center sm:size-20 [&>svg]:size-full">{art}</span>
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-1.5 max-[19rem]:basis-full">
          {/* (the name stops short of the bookmark's tab in the corner; a long one takes a second line on a narrow phone, or
              with large text, rather than being cut: „Poteca Stropi…”) */}
          <h2 className="min-w-0 pr-10 text-h3 leading-tight font-black text-balance max-[19rem]:pr-0 text-heading [overflow-wrap:anywhere]">{title}</h2>
          <GoalBar value={progress.value} max={progress.max} tone="green" label={progress.label} end={<FinishIcon fit className="h-9 w-8" />} />
        </div>
      </div>
      {/* the tiles and the key are one height and stand on one line (aligned by their tops: the key's foot is a margin).
          The tiles are equal columns (D-178, owner's note): one row however long a number is, each as wide as the widest;
          on a phone the row spans the card, a little smaller, the key under it, and a tile whose number needs more takes
          it from the others („180/288” ran out of its own); with very large letters the last one goes on a second row.
          What is in them starts at the left (D-240): centred, a lone 0 floated in the middle of its tile.
          (22.4rem, not 359px: Tailwind puts a rule in px before `max-sm`, which then wins) */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <ul className="grid auto-cols-fr grid-flow-col gap-2 max-sm:flex max-sm:w-full max-sm:flex-wrap max-[359px]:gap-1">
          {stats.map((st) => (
            <li key={st.label} className="inline-flex h-12 min-w-max items-center gap-2 max-sm:grow max-sm:basis-0 rounded-xl bg-muted px-3 text-h3 font-black tabular-nums whitespace-nowrap text-heading max-sm:gap-1.5 max-sm:px-2 max-sm:text-body max-[22.4rem]:gap-1 max-[22.4rem]:text-small [&_svg]:size-7 [&_svg]:shrink-0 max-sm:[&_svg]:size-6 max-[22.4rem]:[&_svg]:size-5">
              {st.icon}
              <span aria-hidden>{st.value}</span>
              <span className="sr-only">{st.label}</span>
            </li>
          ))}
        </ul>
        {/* (what the key looks like; the card itself is pressed, and the key sinks with it) */}
        {next ? <Button asChild className={cn(KEY_WIDTH, 'z-2')}><Link to={next} aria-label={`${cta} ${title}`} data-pad-start="" onClick={onOpen}><Play aria-hidden />{cta}</Link></Button>
          : <span aria-hidden className={cn(buttonVariants(), KEY_WIDTH, 'group-has-[[data-pad-start]:is(:active,[data-pressed=true])]/card:translate-y-(--depth) group-has-[[data-pad-start]:is(:active,[data-pressed=true])]/card:shadow-none')}>{cta}<ArrowRight /></span>}
      </div>
    </article>
  );
}

/** Where the next games will appear: a slim dashed row. */
function SoonCard({ locale }: { locale: Locale }) {
  const s = GAMES_STRINGS[locale];
  return (
    <article className="flex items-center gap-4 max-[19rem]:flex-col rounded-2xl border-2 border-dashed border-border-strong p-4 sm:px-5">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-muted [&_svg]:size-7"><SparkleIcon /></span>
      <div className="grid gap-0.5">
        <h2 className="text-h3 font-black text-heading">{s.hub.soonTitle}</h2>
        <p className="text-small text-muted-foreground">{s.hub.soonLead}</p>
      </div>
    </article>
  );
}
