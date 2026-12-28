import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link, useNavigationType } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChestArt, GamepadArt, LeagueEmblem, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { selectLeague, selectQuests, type GamificationData } from '@/platform/gamification';
import { SkipLink } from '@/ui/SkipLink';
import { FootSlot } from '@/screens/Family/foot';
import { Bar } from '@/screens/Landing/Landing';
import { SidePanel, StatsRow, type GamesPage } from './Side';
import { GAMES_PATH, LEAGUE_PATH, PROFILE_PATH, QUESTS_PATH } from '@/games/paths';
import { MyFace, useThingsToSee } from '@/avatar/MyFace';
import { MedalNews } from '@/medals/News';
import { PROFILE_STRINGS } from '@/screens/Profile/strings';
import { useToasts } from '@/ui/toastStore';
import { GAMES_STRINGS } from './strings';
import '@/design/ui.css';

interface FrameProps {
  /** The id of the page's h1, where the skip link lands. */
  titleId: string;
  /** Which of the games' pages this is (a game's own page counts as the games). */
  page: GamesPage;
  data: GamificationData;
  now: number;
  locale: Locale;
  still: boolean;
  /** A page's own card at the top of the right-hand panel (a game's endless mode). */
  asideTop?: ReactNode;
  /** The page tells the medals just won in a way of its own (the goodbye card). */
  tellsMedals?: boolean;
  children: ReactNode;
}

/** The gap the pinned column keeps from the screen's edges. */
const EDGE = 16;

/**
 * Where a sticky column pins: at the top's gap when it fits the screen; when it is taller, far enough above the top
 * that its bottom rests at the bottom's gap. Measured again whenever the column or the window changes size.
 * Someone with a keyboard comes to it from the end of the page, where a tall column's first keys (the four counters) lie
 * above the screen and no scroll brings them down: it is then pinned by its top, until the focus goes under the screen
 * or leaves the column.
 */
function useStickyTop(ref: RefObject<HTMLElement | null>): number {
  const [top, setTop] = useState(EDGE);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pin = (to: number) => { el.style.top = `${to}px`; setTop(to); };
    const measure = () => pin(Math.min(EDGE, window.innerHeight - el.offsetHeight - EDGE));
    const onFocus = (e: FocusEvent) => {
      const at = e.target as HTMLElement;
      const box = at.getBoundingClientRect();
      if (!at.matches(':focus-visible') || (box.top >= 0 && box.bottom <= window.innerHeight)) return;
      if (box.top < 0) pin(EDGE); else measure();
      at.scrollIntoView({ block: 'nearest' });
    };
    const onLeave = (e: FocusEvent) => { if (!el.contains(e.relatedTarget as Node | null)) measure(); };
    measure();
    el.addEventListener('focusin', onFocus);
    el.addEventListener('focusout', onLeave);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); el.removeEventListener('focusin', onFocus); el.removeEventListener('focusout', onLeave); };
  }, [ref]);
  return top;
}

/** Whether a page has been shown in this visit. */
let visited = false;

/**
 * The frame of every games page (D-128), as Duolingo frames its own: the landing's bar (its tabs: the games, the league,
 * the quests; on a phone and a tablet the same tabs sit at the bottom), the page, and the right-hand panel: the four
 * counters (on a phone a flat band under the bar that scrolls away with the page, D-153: only a page's own header pins there), the page's own card if it has one, and short cards for the other tabs.
 */
export function GamesFrame({ titleId, page, data, now, locale, still, asideTop, tellsMedals, children }: FrameProps) {
  const { t } = useTranslation('shell');
  // the page rises as one comes to it; back on it with the browser's own key it is where it was left, and played its
  // whole entrance again over a page the child had just seen (D-276). (The first page of a visit counts as „back” to the router too.)
  const back = useNavigationType() === 'POP' && visited;
  const [rises] = useState(!still && !back);
  useEffect(() => { visited = true; }, []);
  // „merge și fără internet” is told on one page, not on the next ones too
  useEffect(() => () => useToasts.getState().dismissId('offline-ready'), []);
  // before the first run of all: a new child met „0 0 5 0” (four signs that mean nothing yet), a league, a goal and
  // three quests round the one thing to press. They come with the first run; until then the page is one calm column
  // (or with the first gems: the quest of the character can be done before any game, and its gems need their counter)
  const fresh = data.stats.runs === 0 && data.xp.total === 0 && data.gems === 0;
  // the child's own page is all the character's: no counters, no panel, the whole width
  const own = page === 'me';
  return (
    <div data-ui className="min-h-dvh bg-background text-foreground">
      <SkipLink target={titleId}>{t('welcome.skip')}</SkipLink>
      <Bar still={still} />
      {/* on a phone the four spread across the screen; from a small tablet up they keep together at the left, under the
          logo, as the page's words do (spread over 800 px they read as four strays, D-176) */}
      {!fresh && !own && <StatsRow data={data} now={now} locale={locale}
        className="mx-auto min-h-16 max-w-6xl bg-background px-4 sm:justify-start sm:gap-x-4 sm:px-5 sm:[--room:7rem] lg:hidden" />}
      <div className={cn('mx-auto grid grid-cols-[minmax(0,1fr)] gap-8 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 max-lg:short:pt-2 [@media(orientation:landscape)_and_(max-height:27em)]:pt-2 max-lg:short:pb-12 sm:px-5 lg:pb-20',
        own ? 'max-w-6xl max-lg:pt-1' : fresh ? 'max-w-3xl' : 'max-w-6xl lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_23rem] xl:gap-16')}>
        {/* the page's sections, then the column's cards, rise into place one after another as the page first appears
            (D-180), once: a scroll or a new number never plays it again; with motion off they are simply there */}
        <main className={cn('grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-8 max-lg:short:gap-4 [@media(orientation:landscape)_and_(max-height:27em)]:gap-4', rises && !still && 'rise-stagger')}>{children}</main>
        {!fresh && !own && <Aside data={data} now={now} locale={locale} page={page} top={asideTop} still={still || !rises} />}
        <FootSlot fresh={fresh} me={own} />
      </div>
      <TabBar page={page} data={data} now={now} locale={locale} still={still} />
      <MedalNews data={data} locale={locale} still={still} quiet={tellsMedals} />
    </div>
  );
}

/**
 * The right-hand column. From a laptop up it stays in view while the page scrolls (D-133, D-135): pinned by its top when
 * it fits the screen, by its bottom when it is taller (it scrolls with the page until its last card is in view). On a
 * tablet it stands under the page, its cards two by two (a card alone at the end takes the row), not stretched to 700 px
 * each (D-176); a game's page has only today's goal there, so it keeps one column.
 */
function Aside({ data, now, locale, page, top, still }: { data: GamificationData; now: number; locale: Locale; page: GamesPage; top?: ReactNode; still: boolean }) {
  const aside = useRef<HTMLElement>(null);
  const stickyTop = useStickyTop(aside);
  return (
    <aside ref={aside} style={{ top: stickyTop }}
      className={cn('grid content-start gap-6 lg:sticky lg:self-start', !top && 'md:max-lg:grid-cols-2 md:max-lg:[&>section:last-child:nth-of-type(odd)]:col-span-2', !still && 'rise-stagger')}>
      <StatsRow data={data} now={now} locale={locale} className="hidden lg:flex" />
      {top}
      <SidePanel data={data} now={now} locale={locale} page={page} brief={!!top} />
    </aside>
  );
}

/** The bar's tabs at the bottom of a phone or a tablet (the bar shows them from a laptop up): the games, the league
 *  (its emblem the child's own tier) and the quests (a chest). Not on a phone held sideways (`short:`, D-176): the tabs
 *  took a quarter of its 320 to 440 px of height, so there the bar at the top shows them, as on a laptop. */
function TabBar({ page, data, now, locale, still }: { page: GamesPage; data: GamificationData; now: number; locale: Locale; still: boolean }) {
  const s = GAMES_STRINGS[locale];
  // chests waiting to be opened are said on their tab: a quest finished in a game was found only by going to look
  const ready = selectQuests(data, now).filter((q) => q.done && !q.claimed).length;
  const news = useThingsToSee(data);
  // four drawings of one weight: each box is cut to its ink, and the sizes give them the same body (28 px, the wide ones
  // a little wider than tall): the chest was two thirds of the face, beside a gamepad in thin lines
  const items: Array<{ id: GamesPage; to: string; label: string; icon: ReactNode; count?: number; /** What the count is of (the quests' chests). */ said?: string }> = [
    { id: 'games', to: GAMES_PATH, label: s.nav.games, icon: <GamepadArt size={32} /> },
    { id: 'league', to: LEAGUE_PATH, label: s.nav.league, icon: <LeagueEmblem tier={selectLeague(data, now).tierId} size={26} /> },
    { id: 'quests', to: QUESTS_PATH, label: s.nav.quests, icon: <ChestArt fit size={29} />, count: ready },
    { id: 'me', to: PROFILE_PATH, label: s.nav.me, icon: <MyFace size={30} />, count: news, said: PROFILE_STRINGS[locale].toSee(news) },
  ];
  return (
    <nav aria-label={s.nav.label} data-slot="tab-bar"
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-border bg-card px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] short:hidden lg:hidden">
      <ul className="mx-auto flex max-w-md gap-1 max-[12rem]:-mx-2 max-[12rem]:gap-0">
        {items.map((it) => {
          const here = it.id === page;
          return (
            <li key={it.id} className="flex-auto">
              <Link to={it.to} aria-current={here ? 'page' : undefined}
                className={cn(
                  'group/tab flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-transparent px-1 py-1 max-[359px]:px-0 max-[359px]:tracking-[0.02em] text-caption font-extrabold uppercase tracking-[0.06em] text-muted-foreground transition-colors hover:bg-muted max-[19rem]:px-0 max-[19rem]:text-[0.5rem] max-[19rem]:tracking-normal max-[12rem]:border-0 max-[12rem]:text-[0.44rem]',
                  here && 'border-blue-300 bg-info-soft text-info-text hover:bg-info-soft',
                )}>
                {/* the tab's sign settles as its page arrives, and sinks a little under the finger (D-180) */}
                <span className={cn('relative grid size-8 place-items-center', !still && 'transition-[scale] duration-100 ease-(--ease-press) group-active/tab:scale-90', here && !still && 'animate-settle')}>{it.icon}
                  {!!it.count && <span aria-hidden data-count={it.count} className="absolute -top-1 -right-2.5 max-[19rem]:right-0 grid h-5 min-w-5 place-items-center rounded-full border-2 border-card bg-green-700 px-1 text-[0.6875rem] leading-none font-black tracking-normal text-white tabular-nums">{it.count}</span>}
                </span>
                {it.label}{!!it.count && <span className="sr-only">, {it.said ?? s.quests.ready(it.count)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
