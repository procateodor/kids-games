import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useInView } from 'motion/react';
import { ArrowDown, Moon, Play, Search, Settings, ShieldCheck, Sparkles, Star, Sun, WifiOff } from 'lucide-react';
import {
  Button, Character, Kbd, KbdGroup, SegmentedControl, SegmentedControlItem, SpeechBubble, cn, type Pose,
} from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useSettings } from '@/platform/settings/settingsStore';
import { resolveTheme } from '@/platform/settings/theme';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { changeLocale } from '@/platform/i18n/init';
import { GAMES } from '@/games/registry';
import { hasPlayed } from './hasPlayed';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { SkipLink } from '@/ui/SkipLink';
import { WhoSlot } from '@/screens/Family/slots';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { SyncBadgeSlot } from '@/ui/SyncBadgeSlot';
import { useLate } from '@/ui/late';
import { loadCommands, openCommands } from '@/ui/commands/CommandHost';
import { Logo } from './Logo';
import { Apple, Beads, Carrot, Island, NumberBlock, Sky, StarToy, Stone, Syllable } from './art';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useSolidHeader } from '@/screens/Games/headerTint';
import '@/design/ui.css';

const Below = lazy(() => import('./Below'));
const loadSettings = () => import('./Settings');
const preloadSettings = () => { loadSettings().catch(() => {}); };
const preloadCommands = () => { loadCommands().catch(() => {}); };
const Footer = lazy(() => import('./Below').then((m) => ({ default: m.Footer })));

/*
 * The landing, rebuilt on @poiana/ui (D-127). For children: the cast in a glade, one big „Intră în poiană”, then the
 * game that exists (Snake: its card, its units and its endless mode, D-130). For grown-ups: how a game plays (a path of
 * levels, stars and chests; hearts, streaks and a league since D-128), the short facts and what parents ask (the news sign-up stood here until D-262: it took an address and then said it had not been sent). `/` stays
 * the landing (D-118): „Intră în poiană” marks the welcome as seen and opens the games page; the card opens Snake's page.
 *
 * Contracts kept from the previous landing: the headline is #welcome-title inside the hero <section>, which
 * scripts/prerender-hero.mjs copies (with the [data-landing-header] bar) for the first paint on GitHub Pages, and
 * `data-og-hide` marks what the sharing card leaves out; the games region is named by its heading; the footer has no
 * links. The cast moves for longer than five seconds, so the bar has a switch that stops every animation (WCAG 2.2.2).
 */



export function Landing() {
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  useDocumentTitle(t('common:app.title'));
  const set = useSettings((s) => s.set);
  const pref = useSettings((s) => s.reducedMotion);
  const still = useReducedMotionSetting(pref);
  const markSeen = () => set('welcomed', true);
  // (a page of its own, so the back key comes back to it: it left the site)
  const enter = () => { markSeen(); navigate('/jocuri/'); };
  // While the landing is shown the whole page is the library's (D-127).
  useLibraryPage({ fluid: true });

  return (
    <div data-ui data-landing className="min-h-dvh overflow-x-clip bg-background text-foreground">
      <SkipLink target="welcome-title">{t('welcome.skip')}</SkipLink>
      <Bar onNavigate={markSeen} still={still} />
      <main>
        <Hero onEnter={enter} still={still} />
        {/* below the fold, in its own chunk (D-102 budgets): requested as the landing mounts, so it is usually there
            before anyone scrolls; its space is held meanwhile, so the page does not jump */}
        <Suspense fallback={<div className="min-h-dvh" />}>
          <Below onOpen={markSeen} onEnter={enter} still={still} />
        </Suspense>
      </main>
      <Suspense><Footer still={still} /></Suspense>
    </div>
  );
}

/* ---------- the bar: logo, the main places, the search, language, light or dark, settings ---------- */

// The album and progress pages are being rebuilt with the games: until they return, their links lead to the games page.
/** The bar's tabs (D-128): the games (and each game's page), the week's league and today's quests, each a page. */
/** The bar's two icon keys (theme, settings): the key keeps its size, as tall as the search field beside it; the sign is 24 px, not the size's 20 (D-152). */
const BAR_KEY = "[&_svg]:size-6";
const NAV = [['/jocuri/', 'nav.games'], ['/jocuri/clasament/', 'nav.league'], ['/jocuri/misiuni/', 'nav.quests'], ['/jocuri/profil/', 'nav.me']] as const;
/** The tab a path belongs to: the league, the quests and the child's page by their own path, every other games page to the games. */
const tabOf = (path: string) => NAV.slice(1).find(([to]) => `${path}/`.startsWith(to))?.[1] ?? (/^\/jocuri(\/|$)/.test(path) ? 'nav.games' : null);

/** The site's bar (the landing and the games page share it). */
export function Bar({ onNavigate, still }: { onNavigate?(): void; still: boolean }) {
  useSolidHeader();
  const { t } = useTranslation(['shell', 'common']);
  const tab = tabOf(useLocation().pathname);
  const set = useSettings((s) => s.set);
  const theme = useSettings((s) => s.theme);
  const locale = useSettings((s) => s.locale);
  const dark = resolveTheme(theme) === 'dark';
  // The switch shows the choice at once and the language follows once its slab has slid over (~0.2 s): changing the
  // language re-renders the whole page, and done at the same moment it held up the slab's slide (Chrome).
  const [picked, setPicked] = useState<string>(locale);
  useEffect(() => setPicked(locale), [locale]);
  const swap = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(swap.current), []);
  const chooseLocale = (l: string) => {
    setPicked(l);
    window.clearTimeout(swap.current);
    swap.current = window.setTimeout(() => { set('locale', l as Locale); void changeLocale(l as Locale); }, still ? 0 : 220);
  };
  // the menu's code (Radix's menus, D-102 budgets) comes in on the gear's first press; from then on the gear is its trigger
  const { Part: SettingsMenu, coming, ask } = useLate(loadSettings);
  // `?diag=1` opens Settings with the diagnostics panel (doc 11 §D.4), as the shell's header did.
  useEffect(() => { if (new URLSearchParams(location.search).get('diag') === '1') void ask(); }, [ask]);
  const gear = (
    <Button variant="quiet" size="icon-sm" className={BAR_KEY} data-testid="header-settings" data-pressed={coming} aria-haspopup="dialog" aria-label={t('header.settings')}
      onPointerEnter={preloadSettings} onFocus={preloadSettings} onClick={SettingsMenu || coming ? undefined : () => void ask()}>
      <Settings />
    </Button>
  );
  return (
    <header data-landing-header className="bg-background pt-[env(safe-area-inset-top)]">
      {/* `max-[19rem]:` here and on the games pages is a phone whose text is set about twice as large (a 320 px phone is
          20 rem wide at the usual size): the bar takes a second row, as its settings key ran off the screen */}
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 max-[19rem]:flex-wrap max-lg:short:max-[30rem]:flex-wrap max-lg:short:gap-1.5 max-lg:short:py-2 sm:px-5">
        {/* the logo and the links are centred on one line, the middle of the keys' faces at the right (D-152). The logo's
            box is taller above its word than below (the leaf stands on the baseline), so the box's middle is not the
            drawing's: it is raised by the 0.12 em measured between the two, at every width. */}
        <div className="flex shrink-0 items-center">
          <Link to="/" aria-label={t('nav.home')} className="tap flex min-h-11 shrink-0 items-center rounded-lg outline-offset-4 max-sm:min-w-11"><Logo compact className="-translate-y-[0.12em]" /></Link>
          {/* from a laptop up, and on a phone held sideways, where the games pages drop their tab bar (D-176) */}
          <nav aria-label={t('nav.label')} className="ml-6 hidden items-center gap-1 max-lg:short:ml-2 max-sm:short:ml-1 max-sm:short:gap-0 short:flex lg:flex">
            {NAV.map(([to, key]) => (
              <Button key={key} asChild variant="ghost" size="sm" className="aria-[current=page]:bg-info-soft aria-[current=page]:text-info-text max-lg:short:min-w-11 max-lg:short:px-2 max-sm:short:px-1.5 max-lg:short:tracking-[0.03em]">
                <Link to={to} onClick={onNavigate} aria-current={tab === key ? 'page' : undefined}>{t(key)}</Link>
              </Button>
            ))}
          </nav>
        </div>
        <div className="ml-auto flex items-center gap-2 max-[19rem]:flex-wrap" data-og-hide="keep">
          <OfflineStatus />
          <SyncBadgeSlot />
          <WhoSlot />
          <SearchField />
          <SegmentedControl size="sm" value={picked} onValueChange={chooseLocale} aria-label={t('common:language.label')}>
            <SegmentedControlItem value="ro" lang="ro" aria-label={t('common:language.ro')}>RO</SegmentedControlItem>
            <SegmentedControlItem value="en" lang="en" aria-label={t('common:language.en')}>EN</SegmentedControlItem>
          </SegmentedControl>
          {/* below 1280 px the dark key lives in Settings (its look), so the bar and its tabs fit; motion is only in Settings */}
          <Button variant="quiet" size="icon-sm" className={cn('max-xl:hidden', BAR_KEY)} aria-label={t('welcome.themeDark')} aria-pressed={dark}
            onClick={() => set('theme', dark ? 'light' : 'dark')}>
            {dark ? <Sun /> : <Moon />}
          </Button>
          {/* the settings are a menu under the gear with nested menus (product owner) */}
          {SettingsMenu ? <SettingsMenu gear={gear} startOpen /> : gear}
        </div>
      </div>
    </header>
  );
}

/**
 * Whether the games are saved for offline, said to a screen reader only: what it shows lives in Settings now (D-147),
 * so the bar keeps room on a phone.
 */
function OfflineStatus() {
  const { t } = useTranslation('shell');
  const state = useOfflineStore((s) => s.state);
  if (state !== 'preparing' && state !== 'ready') return null;
  return <span className="sr-only" data-state={state} data-testid="offline-badge" role="status">{state === 'ready' ? t('offline.readyWords') : t('offline.preparing')}</span>;
}

/**
 * The global search (D-128, product owner): a field-like key in the bar that opens the command palette (Ctrl K, ⌘K on
 * a Mac, does the same anywhere). From 1280 px it reads „Caută” with the keys; below, only the magnifier (the tabs need
 * the room), on a key like the settings' beside it: a small empty field there looked like nothing to press.
 */
function SearchField() {
  const { t } = useTranslation('shell');
  const [mac] = useState(() => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  // down under the finger as the keys beside it, and until the palette's code has come
  const [coming, setComing] = useState(false);
  const press = () => { openCommands(); setComing(true); loadCommands().catch(() => {}).finally(() => setComing(false)); };
  return (
    <button type="button" onClick={press} onPointerEnter={preloadCommands} data-pressed={coming} aria-haspopup="dialog" aria-keyshortcuts="Meta+K Control+K"
      className={cn('flex shrink-0 items-center gap-2 rounded-lg border-2 text-small font-bold outline-offset-2',
        'max-xl:pressable max-xl:face-quiet max-xl:size-10 max-xl:justify-center max-xl:border-(--neutral-edge) max-xl:after:absolute max-xl:after:-inset-x-1 max-xl:after:top-0 max-xl:after:-bottom-2',
        'xl:h-(--control-sm) xl:w-52 xl:border-b-4 xl:border-border-strong xl:bg-input xl:px-3 xl:text-muted-foreground xl:transition-colors xl:hover:border-subtle',
        'xl:active:mt-0.5 xl:active:h-[calc(var(--control-sm)-2px)] xl:active:border-b-2 xl:data-[pressed=true]:mt-0.5 xl:data-[pressed=true]:h-[calc(var(--control-sm)-2px)] xl:data-[pressed=true]:border-b-2')}>
      <Search aria-hidden className="size-6 shrink-0 xl:size-4 xl:stroke-[2.75]" />
      <span className="max-xl:sr-only">{t('commands.button')}</span>
      <KbdGroup aria-hidden className="ml-auto max-xl:hidden [@media(pointer:coarse)]:hidden"><Kbd>{mac ? '⌘' : 'Ctrl'}</Kbd><Kbd>K</Kbd></KbdGroup>
    </button>
  );
}

/* ---------- the hero: the glade with the cast, the headline and the way in ---------- */

function Title({ back }: { back: boolean }) {
  const { t } = useTranslation('shell');
  const full = t(back ? 'welcome.titleBack' : 'welcome.title');
  const m = /^(.*?)(Poiana\W*)$/u.exec(full);
  return (
    <h1 id="welcome-title" tabIndex={-1} className="text-[length:min(2.5rem,19vw)] leading-[1.05] font-black tracking-tight text-balance sm:text-5xl max-lg:short:text-4xl lg:text-6xl">
      {m ? <>{m[1]}<span className="text-brand-700 dark:text-brand-300">{m[2]}</span></> : full}
    </h1>
  );
}

function Hero({ onEnter, still }: { onEnter(): void; still: boolean }) {
  const { t } = useTranslation(['shell', 'common']);
  // the third fact counts the registry's games and all their levels (light: no game's code comes with it). It named
  // the first game alone, which was the whole list when there was one (D-161)
  const games = t('common:count.game', { count: GAMES.length });
  const levels = t('common:count.level', { count: GAMES.reduce((n, g) => n + g.levelCount, 0) });
  // `/` stays the front page for everybody (D-118), but it greeted a child who plays here every day as a stranger
  const [back] = useState(hasPlayed);
  const facts: Array<[ReactNode, string]> = [
    [<ShieldCheck key="a" />, t('welcome.factAds')],
    [<WifiOff key="o" />, t('welcome.benefit3Title')],
    [<Star key="c" />, t('welcome.factGames', { games, levels })],
  ];
  return (
    <section aria-labelledby="welcome-title" className="relative">
      {/* side by side from a laptop up and on any screen held sideways (`split`, D-176): on a phone held sideways the picture
          alone filled the first screen and the way in was two screens down */}
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pt-6 pb-14 stack:max-md:gap-5 stack:max-md:pt-2 short:pt-2 short:pb-10 md:pt-10 split:grid-cols-[1.25fr_1fr] lg:gap-12 lg:pt-20 lg:pb-28 xl:pt-24 xl:pb-32">
        <Glade still={still} />
        {/* beside the picture (a laptop, a screen held sideways), the words start at the left; under it (a phone or a tablet
            held upright), they are centred */}
        <div className="flex min-w-0 flex-col items-start gap-5 short:gap-3 stack:items-center stack:text-center split:-order-1">
          {/* (on a phone the words take two lines: no wider than they are, so the sign stands by them and not at the far edge) */}
          <p className="inline-flex max-sm:max-w-[16.5rem] items-center gap-2 rounded-full bg-brand-50 px-3 slim:hidden py-1.5 text-caption font-extrabold tracking-[0.08em] text-balance text-brand-800 uppercase dark:bg-night-700 dark:text-brand-300">
            <Sparkles className="size-4 shrink-0" aria-hidden />{keepAges(t('welcome.eyebrow'))}
          </p>
          <Title back={back} />
          <p className="max-w-[36ch] text-lg text-muted-foreground sm:text-xl">{t('welcome.lead')}</p>
          {/* the main key and the grown-ups' quiet key on one line (a short label, so both fit beside the picture); stacked,
              full width, on a phone, and wrapping rather than overlapping wherever the column is narrower */}
          <div className="flex w-full flex-col gap-3 pt-1 stack:justify-center sm:w-auto sm:flex-row sm:flex-wrap" data-og-hide="drop">
            <Button size="lg" leading={<Play />} className="w-full sm:w-auto" data-pad-main="" data-pad-start="" onClick={onEnter}>{t(back ? 'welcome.enterBack' : 'welcome.enter')}</Button>
            <Button asChild size="lg" variant="quiet" trailing={<ArrowDown />} className="w-full sm:w-auto"><a href="#adulti" onClick={glideTo}>{t('welcome.adultsShort')}</a></Button>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-small font-bold text-muted-foreground stack:justify-center">
            {facts.map(([icon, text]) => (
              <li key={text} className="inline-flex items-center gap-1.5 [&_svg]:size-4 [&_svg]:text-brand-600 dark:[&_svg]:text-brand-300">{icon}{text}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/**
 * An in-page link that glides to its section (an instant jump under reduced motion: the system's or the motion switch's)
 * and hands focus to it, so the keyboard carries on from there.
 */
function glideTo(e: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(e.currentTarget.hash.slice(1));
  if (!target) return;
  e.preventDefault();
  const reduced = document.documentElement.dataset.reducedMotion === 'true' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  target.focus({ preventScroll: true });
}

/** An age range and its unit stay on one line („3–10 ani”, "ages 3–10"): word joiners round the dash, no-break spaces. */
const keepAges = (s: string) => s.replace(/(\d+)\s*–\s*(\d+)/g, '$1\u2060–\u2060$2').replace(/(\d) (ani|years)/g, '$1\u00a0$2').replace(/(ages) (\d)/gi, '$1\u00a0$2');

/** Who stands where on the island (centre and width, % of the scene) and the lines each says. */
const CAST: Record<'martinel' | 'tup' | 'ilinca', { x: number; w: number; rest: Pose }> = {
  martinel: { x: 27, w: 30, rest: 'idle' }, tup: { x: 51, w: 28, rest: 'wave' }, ilinca: { x: 74, w: 22, rest: 'idle' },
};
const LINES: Record<keyof typeof CAST, string[]> = {
  tup: ['welcome.sayTup1', 'welcome.sayTup2', 'welcome.sayTup3'],
  martinel: ['welcome.sayBear1', 'welcome.sayBear2', 'welcome.sayBear3'],
  ilinca: ['welcome.sayIlinca1', 'welcome.sayIlinca2'],
};
/** The toys of the games, bobbing round the island: where (% of the scene), how wide (%), their tilt and phase. */
const TOYS: Array<{ el: ReactNode; x: number; y: number; w: number; tilt: number; delay: number }> = [
  { el: <NumberBlock n={3} className="size-full" />, x: 2, y: 20, w: 12, tilt: -8, delay: 0 },
  { el: <Beads className="size-full" />, x: 20, y: 4, w: 17, tilt: 6, delay: -1.2 },
  { el: <Apple className="size-full" />, x: 62, y: 0, w: 9, tilt: 10, delay: -2.4 },
  { el: <Carrot className="size-full" />, x: 90, y: 34, w: 8, tilt: 18, delay: -0.8 },
  { el: <Syllable text="MA" className="size-full" />, x: 0, y: 58, w: 12, tilt: 8, delay: -3.1 },
  { el: <Stone n={5} className="size-full" />, x: 88, y: 64, w: 12, tilt: -6, delay: -1.9 },
  { el: <StarToy className="size-full" />, x: 44, y: 8, w: 7, tilt: 0, delay: -4 },
];

/**
 * The hero's picture: the cast on a floating island under a rainbow, the games' toys bobbing round it. They take turns
 * in a speech bubble; a tap on one of them makes them cheer and say one of their lines. All decoration (aria-hidden),
 * so the taps are a pointer's extra, never the only way to anything.
 */
function Glade({ still }: { still: boolean }) {
  const { t } = useTranslation('shell');
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.4 });
  const [turn, setTurn] = useState(0);
  const [said, setSaid] = useState<{ who: keyof typeof CAST; line: string } | null>(null);
  const [cheer, setCheer] = useState<keyof typeof CAST | null>(null);
  // each tap makes the friend hop once (squash and stretch) as well as cheer
  const [hops, setHops] = useState<Partial<Record<keyof typeof CAST, number>>>({});
  const talking = !still && seen;
  useEffect(() => {
    if (!talking) return;
    const id = window.setInterval(() => { setSaid(null); setTurn((n) => n + 1); }, 3600);
    return () => window.clearInterval(id);
  }, [talking, said]);
  useEffect(() => {
    if (!cheer) return;
    const id = window.setTimeout(() => setCheer(null), 1400);
    return () => window.clearTimeout(id);
  }, [cheer]);
  const order = ['tup', 'martinel', 'ilinca'] as const;
  const auto = order[turn % 3]!;
  const speaker = said?.who ?? auto;
  const line = said?.line ?? LINES[auto][Math.floor(turn / 3) % LINES[auto].length]!;
  const tap = (who: keyof typeof CAST) => {
    const lines = LINES[who];
    const now = said?.who === who ? lines.indexOf(said.line) : -1;
    setSaid({ who, line: lines[(now + 1) % lines.length]! });
    setCheer(who);
    setHops((h) => ({ ...h, [who]: (h[who] ?? 0) + 1 }));
  };
  const pose = (who: keyof typeof CAST): Pose => (cheer === who ? 'cheer' : who === speaker && !still ? 'talk' : CAST[who].rest);
  return (
    // over the words (a phone), the picture gives way so that the one key a child needs is on the first screen: it stood
    // under the fold on a 390×664 px page (a phone with the browser's bars) and on every smaller one. 25.5rem is the bar,
    // the words down to the key and the gaps; never under 11rem wide
    <div ref={ref} aria-hidden className="relative mx-auto aspect-[5/4] w-full max-w-xl select-none @container stack:max-w-[clamp(11rem,calc((100svh-25.5rem)*1.25),36rem)]">
      <Sky still={still} />
      <div className={cn('absolute inset-0', !still && 'animate-float')}>
        <Island />
        {order.map((who) => (
          // a pointer's extra inside a picture hidden from assistive tech: nothing here is reachable only this way
          // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
          <div key={who} onClick={() => tap(who)} className="absolute bottom-[25%] -translate-x-1/2 cursor-pointer"
            style={{ left: `${CAST[who].x}%`, width: `${CAST[who].w}%` }}>
            <Character who={who} size={220} motion={!still} react={hops[who] ?? 0} className="h-auto w-full transition-transform duration-200 hover:-translate-y-1" pose={pose(who)} />
          </div>
        ))}
      </div>
      {TOYS.map(({ el, x, y, w, tilt, delay }, i) => (
        <span key={i} className={cn('absolute block aspect-square drop-shadow-[0_3px_0_rgb(0_0_0/0.08)]', !still && 'animate-bob')}
          style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, rotate: `${tilt}deg`, animationDelay: `${delay}s`, ['--tilt' as string]: `${tilt}deg` }}>
          {el}
        </span>
      ))}
      {/* the speech bubble on its own layer above the toys (so none covers it), floating in step with the island */}
      <div className={cn('pointer-events-none absolute inset-0 z-20', !still && 'animate-float')}>
        {/* each line comes up over the friend who says it (the bubble glided across, one friend's words over another's head) */}
        <div className="absolute top-[22%] -translate-x-1/2 @max-[15rem]:top-[8%]" style={{ left: `${CAST[speaker].x}%` }}>
          <SpeechBubble key={`${speaker}${line}`} size="sm" tail="bottom" className="whitespace-nowrap shadow-[0_4px_0_var(--card-edge)]">{t(line as 'welcome.sayTup1')}</SpeechBubble>
        </div>
      </div>
    </div>
  );
}

