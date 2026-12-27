import { Suspense, lazy, useEffect, useRef, useState, type ComponentType } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowUp, Infinity as InfinityIcon, Trophy } from 'lucide-react';
import { Button, Character, cn, formatCount, Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, FinishIcon, LearningPath, StarIcon, TrophyIcon, type PathNodeState, UnitBanner, unitBannerKey } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useAppSound } from '@/platform/audio/appSound';
import type { Difficulty } from '@/games/kit/types';
import type { Prizes } from '@/games/prizes';
import { FRIEND_WORDS } from '@/games/kit/friend/words';
import { GAMES_PATH, gamePath, playEndlessPath, playLevelPath, type GameMeta, type GameModule, type PathFriend as Friend, type UnitSummary } from '@/games/registry';
import { gamificationActions, selectCanSkip, useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { FROM_PAGE, forgetLeft, leftFor, type Left } from '@/screens/Play/left';
import { MedalKey } from '@/medals/MedalKey';
import { GamesFrame } from './Frame';
import { DuoCard } from '@/screens/Duo/DuoCard';
import { EndlessCard } from './EndlessCard';
import { Fact, OutOf } from './Fact';
import { usePinnedTint } from './headerTint';
import Meet from './Meet';
import { NextUp } from './NextUp';
import { Pill } from './Pill';
import { PrizeCard } from './PrizeCard';
import { GAMES_STRINGS } from './strings';
import { whole } from './whole';
import { activityOf, gameProgress, statusOf, unitItems } from './progress';

/*
 * `/jocuri/<slug>/`, a game's own page (D-128; any game of the registry since D-143): its name, how far the child is (levels, stars, record), then the level path
 * laid out as Duolingo's learn page: a header right over the levels, pinned at the top while they scroll (the way back,
 * the game and the unit in view, in that unit's colour; it changes as the next unit's name comes up under it), and the
 * three units, each named between two lines, a boss at the end of each. The endless mode leads the right-hand panel (over the path on a phone and a tablet), then the games' own
 * cards: the league in short, today's quests and the day.
 */
/**
 * How each level looked the last time its game's page showed the path, in memory for this visit to the site only
 * (nothing is stored): a level finished on the play screen is done by the time the path comes back, so the path is told
 * which ones changed and pops their sign as it appears. The first showing pops nothing. Kept per game.
 */
const lastShown = new Map<string, Map<string, PathNodeState>>();
/** Tests only: back to a visit that has shown no path yet. */
export const forgetShown = () => { lastShown.clear(); };
const isDone = (st: PathNodeState) => st === 'completed' || st === 'perfect';

/** The levels that became done (or perfect) since the game's path was last shown. */
function useJustDone(gameId: string, states: Map<string, PathNodeState>): Set<string> {
  const [just] = useState(() => {
    const before = lastShown.get(gameId);
    if (!before) return new Set<string>();
    return new Set([...states].filter(([id, st]) => isDone(st) && before.get(id) !== st).map(([id]) => id));
  });
  useEffect(() => { lastShown.set(gameId, states); }, [gameId, states]);
  return just;
}

const StickerCard = lazy(() => import('@/album/StickerCard').catch(() => ({ default: () => null })));

/** How long after it arrives a page keeps the place it glided to, as its later parts (the prizes, the stickers) come in over it. */
const SETTLES_MS = 2500;

/**
 * Takes the page to its place once it is laid out, and again whenever it grows in the first moments: a card that came
 * over the path pushed the level just won down to the foot of the screen. The child's first touch, key or wheel ends it.
 */
function arrive(place: () => void): () => void {
  let grown: ResizeObserver | undefined;
  let late = 0;
  const hands = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const;
  const stop = () => {
    grown?.disconnect();
    clearTimeout(late);
    hands.forEach((h) => window.removeEventListener(h, stop, true));
  };
  // after the page has taken its place at the top (the router's own scroll, and the layout of the path)
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      place();
      if (typeof ResizeObserver !== 'function') return;
      // (the page itself: the body is as tall as the screen)
      const page = document.querySelector<HTMLElement>('main') ?? document.body;
      let tall = page.offsetHeight;
      grown = new ResizeObserver(() => {
        if (page.offsetHeight === tall) return;
        tall = page.offsetHeight;
        place();
      });
      grown.observe(page);
      late = window.setTimeout(stop, SETTLES_MS);
      hands.forEach((h) => window.addEventListener(h, stop, { capture: true, passive: true }));
    });
  });
  return () => { cancelAnimationFrame(frame); stop(); };
}

/** Where the two friends of a unit stand: on the left of the path's first turn, on the right of its second. */
const FRIEND_SPOTS = [{ side: 'left', top: '16%' }, { side: 'right', top: '64%' }] as const;

export function GamePage({ game, module, Camp, prizes }: { game: GameMeta; module: GameModule; Camp?: ComponentType<{ locale: Locale }>; prizes?: Prizes }) {
  const { t } = useTranslation('shell');
  const locale = useSettings((s) => s.locale) as Locale;
  const title = game.title[locale];
  useDocumentTitle(t('seo.game', { title }));
  useLibraryPage({ fluid: true });
  useGamificationSync();
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const navigate = useNavigate();
  const s = GAMES_STRINGS[locale];
  const p = gameProgress(data, game, module);
  const play = (d: Difficulty) => navigate(playEndlessPath(game.slug, d), { state: FROM_PAGE });
  // back from an endless run: at which pace; or from a level, by a key of the game's own
  // (told beside the trail when the way out was a step back: Play/left.ts)
  const state = useLocation().state as Left | null;
  const [from] = useState(() => leftFor(gamePath(game.slug)) ?? state);
  useEffect(forgetLeft, []);
  const pace = module.endless?.difficulties.find((d) => d.id === from?.endless)?.id;
  // the browser's back and forward, to a page of this visit: it stands where it was left, and the browser sees to that
  // (but a level just won is brought into sight that way too: its sign pops, and the cards over the path may have grown)
  const how = useNavigationType();
  const [returned] = useState(() => how === 'POP' && from === state && lastShown.has(game.id));
  const units = useRef<Array<HTMLDivElement | null>>([]);
  const banner = useRef<HTMLDivElement>(null);
  const unit = useUnitInView(units, banner);
  const pinned = useStuckAtTop(banner);
  const pinnedBottom = usePinnedBottom(banner);
  const tabBar = useTabBarHeight();
  const shown = module.units[unit] ?? module.units[0]!;
  usePinnedTint(pinned, banner, shown.tone, still);
  const unitsItems = module.units.map((u) => unitItems(data, game, module, u.unit, locale));
  const states = new Map(unitsItems.flat().map((i) => [i.id, i.state] as const));
  const sound = useAppSound();
  const justDone = useJustDone(game.id, useStableMap(states));
  // not won once yet: the page opens with a first meeting (Meet.tsx) in place of its zeros
  const fresh = statusOf(p) === 'new';
  // As the page arrives it glides to where the child is on the path (D-154): the level just finished, which pops as the
  // path comes back, or else the level to play next. Back from an endless run it stands at the endless card instead, so
  // „one more” is there: on a phone the page went down the path, a long scroll from it. A level already in view (the first one, on a new game) moves nothing.
  useEffect(() => {
    if (returned && !justDone.size) return;
    if (pace && !returned) {
      return arrive(() => {
        // (a laptop has one in the column too, already in view)
        const cards = [...document.querySelectorAll<HTMLElement>('[data-endless-card]')].filter((el) => el.offsetHeight > 0);
        if (cards.some((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < window.innerHeight / 2; })) return;
        const r = cards[0]?.getBoundingClientRect();
        // its foot over the tabs and the key that goes back up, where the screen has the room
        if (r) window.scrollBy({ top: r.bottom - window.innerHeight + Math.max(0, Math.min(150, window.innerHeight - r.height - 8)), behavior: 'instant' });
      });
    }
    // (nor on a first meeting, whose key is at the top; but „Înapoi la hartă” after a first level lost shows the map)
    if (fresh && !from?.level) return;
    const first = [...justDone][0];
    const next = unitsItems.flat().find((i) => i.state === 'current')?.id;
    const id = first ?? next;
    if (!id) return;
    return arrive(() => {
      const el = document.querySelector(`[data-path-id="${id}"]`);
      if (!el) return;
      if (first) sound.sign(still ? 0 : undefined);
      const r = el.getBoundingClientRect();
      // (the bottom tenth and a bit is the phone's tab bar)
      if (!first && r.top >= 80 && r.bottom <= window.innerHeight - 110) return;
      el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    });
    // once, as the page arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [guide, setGuide] = useState(false);
  const toEndless = () => {
    const card = [...document.querySelectorAll<HTMLElement>('[data-endless-card]')].find((el) => el.offsetHeight > 0);
    card?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    card?.querySelector<HTMLElement>('[data-endless-play]')?.focus({ preventScroll: true });
  };
  // every level done: the page says so, and the endless mode comes before the path (it waited under 24 levels or more)
  const finished = p.done >= p.total;

  return (
    <GamesFrame titleId="game-title" page="games" data={data} now={now} locale={locale} still={still}
      // a game made of levels only has no endless card, and no best score among its facts (D-193)
      asideTop={module.endless && <><EndlessCard game={game} endless={module.endless} locale={locale} onPlay={play} pace={pace} className="max-lg:hidden" /><DuoCard game={game} locale={locale} still={still} className="max-lg:hidden" /></>}>
      {/* (a first meeting has no medal yet: there is one thing to do on it) */}
      <header className={cn('grid gap-x-4 gap-y-2', !fresh && 'grid-cols-[minmax(0,1fr)_auto] items-start')}>
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 self-center">
          {/* (with enlarged text a long name keeps to the screen instead of growing past it) */}
          <h1 id="game-title" tabIndex={-1} className="min-w-0 text-[length:min(var(--text-display),14vw)] leading-[1.1] font-black text-heading outline-none">{title}</h1>
          {fresh && activityOf(data, game.id) === 0 && <Pill tone="new" large>{s.meet.new}</Pill>}
        </div>
        {!fresh && <MedalKey game={game} data={data} locale={locale} still={still} />}
        {!fresh && <p className="col-span-full max-w-prose text-body-lg text-muted-foreground">{whole(finished ? s.game.finished(p.maxStars - p.stars, !!module.endless) : module.endless ? s.game.lead : s.game.leadLevels)}</p>}
      </header>
      {fresh ? <Meet game={game} progress={p} locale={locale} still={still} /> : (
        <section aria-labelledby="progress-title" className="grid gap-3">
          <h2 id="progress-title" className="sr-only">{s.game.progress}</h2>
          <dl className="flex flex-wrap gap-3 max-sm:gap-2 max-[22.4rem]:gap-1.5">
            <Fact icon={<FinishIcon />} label={s.game.levels} value={<OutOf n={p.done} of={p.total} />} slim={!!module.endless} />
            <Fact icon={<StarIcon />} label={s.game.stars} value={<OutOf n={p.stars} of={p.maxStars} />} slim={!!module.endless} />
            {module.endless && <Fact slim icon={<TrophyIcon />} label={s.game.best} value={formatCount(p.best, locale)} spoken={p.best.toLocaleString(locale === 'ro' ? 'ro-RO' : 'en-GB')} />}
          </dl>
        </section>
      )}
      {finished && <NextUp game={game} module={module} data={data} locale={locale} />}
      {finished && module.endless && <EndlessCard game={game} endless={module.endless} locale={locale} onPlay={play} pace={pace} className="lg:hidden" />}
      <DuoCard game={game} locale={locale} still={still} className="lg:hidden" />
      {/* a game with heroes, gear or a shop shows them here, in its own corner (D-194) */}
      {Camp && <Camp locale={locale} />}
      {/* a game with looks shows what its stars have won and what comes next, to try on here as in its start panel (D-183) */}
      {prizes && <PrizeCard gameId={game.id} prizes={prizes} locale={locale} />}
      {/* the game's page of the album (D-255); a first meeting has enough to show */}
      {!fresh && <Suspense fallback={<div className="h-72" />}><StickerCard game={game} data={data} locale={locale} /></Suspense>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
        {/* pinned over the levels while they scroll, across the whole column; it shows the unit under it */}
        {/* on a phone and a tablet it pins at the very top (the counters scroll away, D-153) and, once pinned, grows
            into a bar from edge to edge with square corners, as the page's own bar is (D-161): its sides and the gap
            over it close and its top pads by the same gap, so its words stay where they were and the page under it does
            not move. On a laptop it floats, with a strip over it hiding what scrolls past */}
        <div ref={banner} className="sticky top-[env(safe-area-inset-top)] z-20 max-lg:-mx-4 max-lg:pb-3 max-lg:short:pb-1.5 sm:max-lg:-mx-5 lg:top-4 lg:before:absolute lg:before:inset-x-0 lg:before:-top-6 lg:before:h-6 lg:before:bg-background">
        <UnitBanner
          compact
          bright
          eyebrow={`${title} · ${s.unit(shown.unit)}`}
          title={shown.title[locale]}
          tone={shown.tone}
          leading={(
            <Link to={GAMES_PATH} aria-label={s.game.back} data-pad-back="" className="relative grid size-11 max-[19rem]:size-[48px] shrink-0 place-items-center rounded-xl bg-black/10 transition-[background-color,scale] duration-150 hover:bg-black/20 active:scale-92 active:duration-75 [&_svg]:size-6 [&_svg]:stroke-[3]">
              <ArrowLeft aria-hidden />
            </Link>
          )}
          // on a phone the endless card lies under every level: a key that stays in sight leads down to it (a laptop has the
          // card in the column; on a 320 px phone, or with the text twice as large, the units' names need the room)
          trailing={module.endless && !finished && (
            <button type="button" data-endless-down="" aria-label={s.endless.down} title={s.endless.title} onClick={toEndless}
              className={cn(unitBannerKey(shown.tone), 'ml-auto lg:hidden max-[359px]:hidden max-[19rem]:hidden')}>
              <InfinityIcon aria-hidden />
            </button>
          )}
          onGuidebook={() => setGuide(true)}
          guidebookLabel={s.game.guide}
          // on a phone held sideways (`short:`, D-176) it is slimmer, pinned or not: it took a third of a 320 px screen
          className={cn('relative isolate mb-0 transition-[background-color,color] duration-300 ease-out max-lg:mx-4 max-lg:mt-2 max-lg:short:py-2 sm:max-lg:mx-5',
            // the bar it is once pinned lies on its slab, under its words, in the same colour, and only fades in: nothing is laid out again as
            // the child scrolls (its sides, its top and its corners grew over 200 ms, each frame a new layout, D-276)
            "max-lg:before:absolute max-lg:before:-inset-x-4 sm:max-lg:before:-inset-x-5 max-lg:before:-top-2 max-lg:before:bottom-0 max-lg:before:-z-1 max-lg:before:bg-inherit max-lg:before:[box-shadow:inherit] max-lg:before:transition-opacity max-lg:before:duration-200",
            // (only where there is a bar: on a laptop the empty sign was one more thing in the row, and pushed the way back into the middle)
            !pinned && 'max-lg:before:opacity-0', still && 'transition-none max-lg:before:transition-none')}
        />
        </div>
        <div className="mx-auto grid w-full max-w-md gap-12">
        {module.units.map((u, k) => {
          const levels = module.levels.filter((l) => l.unit === u.unit);
          const items = (unitsItems[k] ?? []).map((i) => ({
            ...i, ...(justDone.has(i.id) && { justDone: true }),
            // a level tried again and again: its card has the way round, as the card of a level lost has (D-274)
            ...(i.id !== module.levels.at(-1)?.id && selectCanSkip(data, game.id, i.id) && { more: { label: FRIEND_WORDS[locale].skipLine, onPress: () => gamificationActions().skipLevel(game.id, i.id) } }),
          }));
          const open = items.some((i) => i.state !== 'locked');
          return (
            <div key={u.unit} ref={(el) => { units.current[k] = el; }} className="relative">
            {u.friends.map((f, i) => <PathFriend key={f.who} {...f} {...FRIEND_SPOTS[i]!} open={open} still={still} />)}
            <LearningPath
              header="divider"
              trail
              unit={{ eyebrow: s.unit(u.unit), title: u.title[locale], tone: u.tone }}
              items={items}
              labels={s.path}
              levelText={(i, n) => `${levels[i - 1]?.boss ? s.boss : s.level(i, n)} · ${levels[i - 1]?.goal[locale] ?? ''}`}
              pinnedTop={pinnedBottom}
              pinnedBottom={tabBar}
              onStart={(id) => navigate(playLevelPath(game.slug, id), { state: FROM_PAGE })}
            />
            </div>
          );
        })}
        </div>
      </div>
      {/* after the levels: the endless mode, then a way back up (it shows once the page has scrolled) */}
      {module.endless && <EndlessCard game={game} endless={module.endless} locale={locale} onPlay={play} pace={pace} className={cn(finished && 'max-lg:hidden')} />}
      <BackToTop label={s.game.top} still={still} />
      <UnitGuide open={guide} onOpenChange={setGuide} title={title} unit={shown} levels={module.levels.filter((l) => l.unit === shown.unit)} locale={locale} />
    </GamesFrame>
  );
}

/** A round key pinned at the bottom right of the column, once the page has scrolled well down: back to the top. On a
 *  phone and a tablet it stands clear of the tabs at the bottom (and of the home bar under them), and steps aside while a
 *  level's card is open, or the endless card's PLAY key is under it: it lay over the end of either key. */
function BackToTop({ label, still }: { label: string; still: boolean }) {
  const [shown, setShown] = useState(false);
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // (its place without the small move it hides by, or it would come and go at the edge)
    const over = () => {
      const el = place.current;
      const top = (el?.offsetParent?.getBoundingClientRect().top ?? 0) + (el?.offsetTop ?? 0);
      return !!el && [...document.querySelectorAll('[data-endless-play]')].some((key) => {
        const r = key.getBoundingClientRect();
        return r.right > el.getBoundingClientRect().left && r.bottom > top && r.top < top + el.offsetHeight;
      });
    };
    const read = () => setShown(window.scrollY > 600 && !over());
    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, []);
  return (
    // it comes up with a small spring as it appears and sinks away as it goes (D-180), by transform and opacity only,
    // and holds still once it is there
    <div ref={place} className={cn('sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 justify-self-end transition-[opacity,translate,scale] duration-200 max-lg:short:bottom-6 lg:bottom-6',
      still ? 'transition-none' : shown ? 'duration-300 ease-(--ease-spring)' : 'ease-out',
      'max-lg:[body:has([data-slot=level-card][data-state=open])_&]:invisible',
      shown ? 'opacity-100' : 'pointer-events-none translate-y-3 scale-90 opacity-0')}>
      <Button variant="quiet" size="icon" className="max-[359px]:-mr-2 max-[359px]:size-11" aria-label={label} tabIndex={shown ? undefined : -1} aria-hidden={shown ? undefined : true}
        // the focus goes up with the page: it stayed on this key as it faded, on something not seen and hidden from a reader
        onClick={() => { document.getElementById('game-title')?.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); }}>
        <ArrowUp aria-hidden />
      </Button>
    </div>
  );
}

/**
 * Friends at every turn of each unit's path, as Duolingo sets its characters beside the trail: the path swings right
 * (round the third level) then left (round the seventh), so one friend stands on the left of the first turn and one on
 * the right of the second (FRIEND_SPOTS; who they are is the game's own, in its module). A unit not open yet shows its
 * friends greyed and still; a tap makes an open one hop.
 */
function PathFriend({ who, pose, side, top, open, still }: Friend & { side: 'left' | 'right'; top: string; open: boolean; still: boolean }) {
  const [hops, setHops] = useState(0);
  return (
    // a pointer's extra on a picture hidden from assistive tech: nothing is reachable only this way
     
    <div aria-hidden onClick={open ? () => setHops((n) => n + 1) : undefined}
      className={cn('absolute z-0 w-28 sm:w-32', side === 'left' ? '-left-2 sm:-left-6' : '-right-2 sm:-right-6', open ? 'cursor-pointer' : 'opacity-50 grayscale')}
      style={{ top }}>
      <Character who={who} pose={open ? pose : 'idle'} size={128} motion={open && !still} react={hops} flip={side === 'right'} className="h-auto w-full" />
    </div>
  );
}

/** The unit's guide (the header's „Ghid”): what the unit is about and each of its levels with its goal. */
function UnitGuide({ open, onOpenChange, title, unit, levels, locale }: {
  open: boolean; onOpenChange(open: boolean): void; title: string; unit: UnitSummary; levels: GameModule['levels']; locale: Locale;
}) {
  const s = GAMES_STRINGS[locale];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={s.chest.close}>
        <DialogHeader>
          <p className="text-caption font-extrabold uppercase tracking-[0.08em] text-muted-foreground">{title} · {s.unit(unit.unit)}</p>
          <DialogTitle>{unit.title[locale]}</DialogTitle>
          <DialogDescription>{whole(unit.about[locale])}</DialogDescription>
        </DialogHeader>
        <DialogBody last className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <h3 className="text-body font-extrabold text-heading">{s.game.guideLevels}</h3>
          <ol className="grid gap-2">
            {levels.map((l) => (
              <li key={l.id} className="flex items-start gap-3 rounded-xl bg-muted p-3 max-[19rem]:flex-col max-[19rem]:gap-1">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-small font-black tabular-nums text-heading [&_svg]:size-4">
                  {l.boss ? <Trophy aria-hidden className="text-gold-600" /> : l.index}
                </span>
                <span className="grid gap-0.5">
                  <span className="text-body font-extrabold text-heading">{l.boss ? `${s.boss} · ` : ''}{l.title[locale]}</span>
                  <span className="text-small text-muted-foreground">{l.goal[locale]}</span>
                </span>
              </li>
            ))}
          </ol>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Which unit the pinned header shows: the last whose name has come up to just under it (the first before any has).
 * Read on scroll, once a frame.
 */
function useUnitInView(units: { current: Array<HTMLElement | null> }, banner: { current: HTMLElement | null }): number {
  const [at, setAt] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // a unit takes the header once its name has come up to just under it
      const line = (banner.current?.getBoundingClientRect().bottom ?? 120) + 48;
      let k = 0;
      units.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) k = i; });
      setAt(k);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, [units, banner]);
  return at;
}

/**
 * Where the pinned banner ends, from the top of the screen (its sticky offset and its height): a level's card keeps
 * clear of it (D-176; on a phone held sideways it opened under it). Measured again when the banner changes size.
 */
function usePinnedBottom(el: { current: HTMLElement | null }): number {
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const measure = () => setBottom(Math.round((parseFloat(getComputedStyle(node).top) || 0) + node.offsetHeight));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, [el]);
  return bottom;
}

/** How much of the screen's foot the phone's tab bar covers (px): nothing where the tabs are in the page's own bar. */
function useTabBarHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const measure = () => setHeight(document.querySelector<HTMLElement>('[data-slot="tab-bar"]')?.offsetHeight ?? 0);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return height;
}

/** Whether the banner is pinned: it has come up to the top of the screen and the page has scrolled on under it. */
function useStuckAtTop(el: { current: HTMLElement | null }): boolean {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const node = el.current;
      if (!node) { setStuck(false); return; }
      // held at its sticky offset, not merely above it: past the last unit the banner scrolls away with its column, and
      // then it is no longer pinned (it kept the status bar's colour there, owner's note)
      const at = parseFloat(getComputedStyle(node).top) || 0;
      setStuck(window.scrollY > 0 && Math.abs(node.getBoundingClientRect().top - at) < 1);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // (without a scroll too: what stands above may still arrive, and the page's sections rise into place as it opens, so a
    // scroll in that moment read the bar a few pixels off its place)
    window.addEventListener('animationend', onScroll);
    const grown = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
    grown?.observe(document.body);
    return () => { grown?.disconnect(); window.removeEventListener('animationend', onScroll); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, [el]);
  return stuck;
}

/** The same Map while its entries stay the same, so an effect keyed on it runs only when a level's state changes. */
function useStableMap<K, V>(next: Map<K, V>): Map<K, V> {
  const [held, setHeld] = useState(next);
  const same = held.size === next.size && [...next].every(([k, v]) => held.get(k) === v);
  if (!same) setHeld(next);
  return same ? held : next;
}
