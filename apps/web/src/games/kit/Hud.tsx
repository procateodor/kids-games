import { Fragment, createContext, memo, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Pause, Volume2, VolumeX, X } from 'lucide-react';
import { Button, Character, ClockIcon, HeartIcon, ProgressBar, TrophyIcon, cn, formatCount, wholeCount, type CharacterId } from '@poiana/ui';
import { DuelTurn } from './duel';
import { MOVE_UP, PILL, PILL_IN, PILL_OUT } from './pills';
import type { PowerLook } from './powerLook';
export type { PowerLook };
import { useRestful } from './run';
import { BIG_SCREEN, SHORT_SCREEN } from './screen';
import type { ShellStrings } from './strings';

/**
 * What the play screen adds to a game's band (D-148): the pills a finished run earned (XP, the streak, a quest). The
 * screen provides them and the bar shows them after the game's own chips, so nothing floats over the board or the bar.
 */
export const HudRewards = createContext<ReactNode>(null);

/** One reading of the bar (the time, the score, the hearts): a flat chip of one height, its sign or its word, then the number. */
export function Chip({ children, tone = 'plain', className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: 'plain' | 'alert' }) {
  return (
    // (slimmer under 360 px wide, so the leave key, two readings and the two keys stand on one line, D-178)
    <span className={cn('inline-flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-3 text-h3 font-black tabular-nums [&_svg]:size-6 max-[639px]:h-[44px] max-[639px]:px-[min(0.75rem,3.5vw)] max-[639px]:text-[length:min(var(--text-h3),6vw)] max-[639px]:[&_svg]:size-[min(1.5rem,7vw)] short:h-[44px] short:text-[length:min(var(--text-h3),3.6vw)] max-[359px]:gap-1 max-[359px]:px-2 max-[359px]:text-[length:min(var(--text-body),6vw)] max-[359px]:[&_svg]:size-5',
      'transition-colors duration-200', tone === 'alert' ? 'bg-danger-soft text-danger-text' : 'bg-muted text-heading', className)} {...props}>
      {children}
    </span>
  );
}

/** A value that changes again within this long is one that runs (metres, a combo's points), and does not pop. */
const RUNNING_MS = 900;

/**
 * A chip's number: it swells for a moment when it changes, so a life lost or points won are seen where they are counted.
 * A clock and a number that keeps running stay still.
 */
function Reading({ value, digits, still }: { value: ReactNode; digits?: number; still: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef({ value, at: -Infinity });
  useEffect(() => {
    if (Object.is(last.current.value, value)) return;
    const now = performance.now();
    const running = now - last.current.at < RUNNING_MS;
    last.current = { value, at: now };
    if (!still && !running) ref.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.28)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
  }, [value, still]);
  // (the thousands' point has its room from the start as well; from ten thousand up the figures stand closer by as much, or a
  // third reading was pushed off the line of a small phone)
  return <span ref={ref} className="text-right short:in-[.flex-col]:text-center" style={digits ? { minWidth: digits === 4 ? 'calc(4ch + .3em)' : `${digits}ch`, letterSpacing: digits > 4 ? '-.05em' : undefined } : undefined}>{typeof value === 'number' ? wholeCount(value) : value}</span>;
}

/** A reading as plain data: a sign or a short word (hidden on a phone, still read out), then the value. */
export interface HudChip {
  id: string;
  icon?: ReactNode;
  label?: string;
  value: ReactNode;
  tone?: 'plain' | 'alert';
  /** `timer` for a clock that runs down. */
  role?: 'timer';
  /** What a screen reader says in place of the sign and the number. */
  ariaLabel?: string;
  /** How many digits the value keeps room for, so the chip (and the goal's bar beside it) does not move as it grows. */
  digits?: number;
}

/** The seconds left on a timed level: a clock, red in the last ten seconds. */
export const timeChip = (t: ShellStrings, timeLeft: number): HudChip => ({
  id: 'time', icon: <ClockIcon />, value: timeLeft, digits: timeLeft > 99 ? 3 : 2, tone: timeLeft <= 10 ? 'alert' : 'plain', role: 'timer',
  ariaLabel: `${t.hud.timeLeft}: ${timeLeft}`,
});
/** The score, under its word. */
export const scoreChip = (t: ShellStrings, score: number): HudChip => ({ id: 'score', label: t.hud.score, value: score, digits: score > 9999 ? 5 : 4 });

export interface HudProps {
  t: ShellStrings;
  /** The level's name, or the mode and the difficulty. */
  title: string;
  /** The goal's count, drawn as the bar under the name; null when the run has no goal (endless). */
  progress: { value: number; max: number; label: string; /** How far the bar is filled, where what is half done shows too. */ shown?: number } | null;
  /** With no goal: a short reading after the best score („Lungime 7”). */
  detail?: string;
  /** The readings, left to right, before the hearts. */
  chips: HudChip[];
  /** Shown as a chip when given (adventure). */
  hearts?: number;
  /** The best score so far, shown when the run has no goal. */
  best?: number;
  muted: boolean;
  still: boolean;
  canPause: boolean;
  onPause(): void;
  onExit(): void;
  onToggleSound(): void;
  pauseRef?: React.Ref<HTMLButtonElement>;
  /** Țup beside the goal: he hops each time `cheers` rises and celebrates once the level is won. */
  buddy?: { cheers: number; won: boolean; /** Who it is: Țup, unless the game is another friend's. */ who?: CharacterId };
  /** The row under the bar, kept for what only this game shows (Snake's combo and the powers in use), and its name. */
  extras?: ReactNode;
  extrasLabel?: string;
  /** A short message of the moment (`Callout`), at the end of the same row: in the bar's band, not over the board. */
  callout?: ReactNode;
}

/**
 * The bar's keys: 48 px for a finger whatever the size of the reader's text (in rem they grew with it, and at twice the
 * size the pause key stood past a phone's edge). On a phone under 360 px wide the two at the end are 40, with a reach of 44.
 */
/** On the smallest phones on their side: what makes way for the callout while there is one. */
const ASIDE = 'slim:group-has-[[data-callout]]/hud:invisible';
const BAR_KEY = 'size-[48px] shrink-0 [&_svg]:size-[24px]';
const SLIM_KEY = 'max-[359px]:size-[40px] max-[359px]:after:absolute max-[359px]:after:-inset-[4px] max-[359px]:[&_svg]:size-[20px]';
/** The two keys beside three readings, on a phone under 390 px wide: as they are under 360 for everyone (D-205). */
const FULL_KEY = 'max-[389px]:size-[40px] max-[389px]:after:absolute max-[389px]:after:-inset-[4px] max-[389px]:[&_svg]:size-[20px]';

/** The narrowest the level's name and bar may be beside the rest of the bar's line (11rem): any less is a stub. */
const READABLE = 176;

/**
 * What the level's name takes whole, with the goal's count at its other end (from a tablet up): on a tablet held upright
 * 176 px were enough for the bar and not for its name („PRIMII MOFT…” with half a screen free under it).
 */
function nameRoom(row: HTMLElement): number {
  const name = row.querySelector<HTMLElement>('[data-hud-name]');
  const count = row.querySelector<HTMLElement>('[data-hud-count]');
  if (!name || !count || typeof document.createRange().getBoundingClientRect !== 'function') return 0;
  const text = document.createRange();
  text.selectNodeContents(name);
  const beside = count.getBoundingClientRect().width;
  // (a phone on its side gives the name two lines: one that would need a third is cut, so it asks for all there is)
  if (text.getClientRects().length > 2) return row.clientWidth;
  return beside > 1 ? Math.min(row.clientWidth / 2, text.getBoundingClientRect().width + beside + 14) : 0;
}

/** The same on a phone held on its side, where the name shares its line with the goal's count (15rem). */
const READABLE_SHORT = 240;

/**
 * Whether the bar's line leaves its progress too little room (D-178): the line's width less everything else on it (the
 * leave key, Țup, the readings, the keys, and the gaps between them). `crowded`: the progress takes a row of its own;
 * those others keep their widths whichever way the line is laid out, so the answer never flips back and forth. A phone
 * on its side always keeps one line; there `tight` (D-204) says that the friend, the hearts and the readings' words give way to the
 * level's name („GRI…” told nobody anything). The room they would take is remembered while they are away, so that
 * answer does not flip either. Measured again when the line or any of them changes size.
 */
function useRoom(row: { current: HTMLDivElement | null }, hasProgress: boolean): 'plenty' | 'crowded' | 'tight' {
  const [room, setRoom] = useState<'plenty' | 'crowded' | 'tight'>('plenty');
  const shown = useRef(room);
  shown.current = room;
  const full = useRef(0);
  const name = useRef(0);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) { setRoom('plenty'); return; }
    const measure = () => {
      // (each one's box as drawn: Țup is an SVG, which has no offsetWidth; one that is hidden measures 0 and takes no gap)
      const others = [...el.children].filter((c) => !c.hasAttribute('data-hud-progress')).map((c) => c.getBoundingClientRect().width).filter((w) => w > 0);
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const taken = others.reduce((sum, w) => sum + w, 0) + gap * others.length;
      if (window.matchMedia?.(SHORT_SCREEN).matches) {
        if (!hasProgress) { setRoom('plenty'); return; }
        if (shown.current !== 'tight') { full.current = taken; name.current = nameRoom(el); }
        setRoom(el.clientWidth - Math.max(full.current, taken) < Math.max(READABLE_SHORT, name.current) ? 'tight' : 'plenty');
        return;
      }
      setRoom(el.clientWidth - taken < Math.max(READABLE, nameRoom(el)) ? 'crowded' : 'plenty');
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    return () => ro.disconnect();
  }, [row, hasProgress]);
  return room;
}

/**
 * The bar over the board (redrawn in D-132; shared since D-143), in three parts on one line: leave; the level's name
 * with its goal's count on the same line and the bar under them; then Țup cheering, the readings as chips of one height
 * (time, score, hearts; each keeps room for its digits, so the bar never changes width mid-game) and the two keys
 * (sound, pause). Under it, a band of fixed height: the game's own extras, then what a finished run earned (`HudRewards`,
 * from the play screen), and at its end the callout of the moment. On a screen of television size the whole bar is
 * drawn larger (`BIG_SCREEN`, D-176).
 */
/** What the band gives up when it does not all fit, one after another: the powers' names, the combo's word, the callout's size, the gaps. */
const GIVES = ['data-signs', 'data-short', 'data-small', 'data-stack'] as const;

/**
 * Keeps the band's pills inside the band: a third pill, or the second beside a callout, lay past a phone's edge, cut in
 * two. They keep to one line, since a second one would push the board down (or lie over it) in the middle of a run; so
 * they grow shorter, down to their signs, and the words left out are still read out. Written on the band itself, before
 * the browser paints; the pills' own classes do the rest (`group-data-signs/band:…`).
 */
function useBandFit() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const band = ref.current;
    const pills = band?.querySelector<HTMLElement>('[data-pills]');
    const box = pills?.parentElement;
    if (!band || !pills || !box) return;
    /** What is left of the line (less than 0: what the pills reach past it), and how many of those on it are a sign alone. */
    const spare = () => {
      // (a pill on its way out has left the line)
      const here = ([...pills.children] as HTMLElement[]).filter((c) => getComputedStyle(c).position !== 'absolute');
      const css = getComputedStyle(box);
      const gaps = (parseFloat(getComputedStyle(pills).columnGap) || 0) * Math.max(0, here.length - 1);
      const room = box.clientWidth - (parseFloat(css.paddingLeft) || 0) - (parseFloat(css.paddingRight) || 0);
      // (what the finished run earned stands after them on the same line)
      const earned = ([...(pills.nextElementSibling?.firstElementChild?.children ?? [])] as HTMLElement[]).reduce((sum, c) => sum + c.offsetWidth + 8, 0);
      return { left: room - here.reduce((sum, c) => sum + c.offsetWidth, gaps) - earned, signs: here.filter((c) => !c.matches('[data-combo],[data-chances]')).length, earned, room };
    };
    const fit = () => {
      // (a pill on its way out goes as it last stood: it had its words back while it faded, two lines of them in a sign's place)
      for (const c of pills.children) {
        if (c.hasAttribute('data-motion-pop-id') && !c.hasAttribute('data-went')) for (const g of ['data-went', ...GIVES]) c.toggleAttribute(g, g === 'data-went' || band.hasAttribute(g));
      }
      for (const g of [...GIVES, 'data-over', 'data-earned']) band.removeAttribute(g);
      box.style.minWidth = '';
      if (!box.clientWidth) return; // not shown (the smallest phones on their side, D-204)
      for (const g of GIVES) { if (spare().left >= 0) return; band.setAttribute(g, ''); }
      // the callout gives way before the pills do: it is cut short, and they keep all the room they take (four powers lay
      // over the combo's number for as long as it stood there); all the band at most: more than that and they lay over the
      // keys beside it
      const before = spare();
      if (before.left < 0 && !before.earned) box.style.minWidth = `${Math.min(band.clientWidth, Math.ceil(box.clientWidth - before.left))}px`;
      // the last to give way: each pill over the end of the one before it, by as much as it takes; never over the combo
      // or the chances, whose number stands at their end
      // (the run is over once something was earned: its pills then leave the line to that, which gives up its own words
      // where it is too long as well)
      const { left, signs, earned, room } = spare();
      if (left < 0 && earned) { band.setAttribute('data-over', ''); band.toggleAttribute('data-earned', earned - 8 > room); return; }
      pills.style.setProperty('--lap', `${left < 0 && signs > 1 ? Math.ceil(-left / (signs - 1)) : 0}px`);
    };
    // where the words come or go, the pills that stood there go straight to their new places: they grew at once and the ones
    // after them glided, so each lay over the next for as long (a callout that left)
    const given = () => GIVES.filter((g) => band.hasAttribute(g)) + pills.style.getPropertyValue('--lap');
    let stood: Element[] = [];
    let glide = 0;
    const settle = () => {
      const was = given();
      fit();
      if (given() !== was) {
        for (const c of stood) c.toggleAttribute('data-straight', !c.hasAttribute('data-motion-pop-id'));
        clearTimeout(glide);
        glide = window.setTimeout(() => { for (const c of pills.children) c.removeAttribute('data-straight'); }, 300);
      }
      stood = [...pills.children];
    };
    settle();
    const ro = new ResizeObserver(settle);
    ro.observe(band);
    const mo = new MutationObserver(settle);
    // (a pill that starts to leave gives its room back at once, not a second time once it has gone)
    mo.observe(band, { childList: true, characterData: true, subtree: true, attributeFilter: ['data-motion-pop-id'] });
    return () => { ro.disconnect(); mo.disconnect(); clearTimeout(glide); };
  }, []);
  return ref;
}

/**
 * The friend in the bar, drawn again only when something of his changes: the bar follows a score that runs, up to
 * sixteen times a second, and his fifteen moving parts were gone through each time.
 */
const Friend = memo(function Friend({ who, won, cheers, still, tight }: { who: CharacterId; won: boolean; cheers: number; still: boolean; tight: boolean }) {
  const rest = useRestful();
  return (
    <Character who={who} size={48} pose={won ? 'celebrate' : 'idle'} react={cheers} motion={!still && (!rest || won)} shadow={false}
      className={cn('-my-2 shrink-0 max-md:hidden', tight && 'hidden')} />
  );
});

/** The browser's close watcher (Chrome on Android; not in every browser, and not in TypeScript's own list yet). */
type Watcher = { onclose: (() => void) | null; destroy(): void };

/** So near the screen's side a finger that comes in is the phone's own „back” (iOS). */
const EDGE_PX = 24;

/**
 * A phone's back key, or a finger that came in over the screen's edge, pauses a run under way; from the pause it leaves,
 * as ever. It threw the child out of the middle of a level. (By the browser's own watcher, as the app's windows do it:
 * `BackCloses` of @poiana/ui; with a mouse it would hear Escape, which the games hear themselves.) Safari has no such
 * watcher and tells of the stroke only once the page is gone: there the stroke is not begun at all while the run goes on
 * (D-228), and the board still hears the finger. The keys at the edge keep their press.
 */
function useBackPauses(live: boolean, pause: () => void) {
  const latest = useRef(pause);
  latest.current = pause;
  useEffect(() => {
    const Watch = (window as { CloseWatcher?: new () => Watcher }).CloseWatcher;
    if (!live || !window.matchMedia?.('(pointer: coarse)').matches) return;
    if (!Watch) {
      const hold = (e: TouchEvent) => {
        const x = e.touches[0]?.clientX ?? EDGE_PX;
        if (e.cancelable && (x < EDGE_PX || x > window.innerWidth - EDGE_PX) && !(e.target instanceof Element && e.target.closest('button, a, input'))) e.preventDefault();
      };
      document.addEventListener('touchstart', hold, { passive: false });
      return () => document.removeEventListener('touchstart', hold);
    }
    let watcher: Watcher;
    try { watcher = new Watch(); } catch { return; }
    watcher.onclose = () => latest.current();
    return () => { watcher.onclose = null; watcher.destroy(); };
  }, [live]);
}

/**
 * While a run goes on, a touch on the board itself is the game's from the moment it lands (D-272). The browser would keep
 * its beginning to itself, though nothing there scrolls: Chrome on Android tells of no move in the first 15 pixels or so,
 * and Safari may bring up its magnifier. Only on the board's own box: a key, a panel and the page keep their touches,
 * and with them the click, the focus and the scrolling. (Not passive: a passive listener can take nothing.)
 */
function useBoardTouch(inside: RefObject<HTMLElement | null>, live: boolean) {
  useEffect(() => {
    const box = live && inside.current?.closest('[data-game]')?.querySelector('[data-board-box]');
    if (!box) return;
    const take = (e: Event) => { if (e.cancelable && (e.target === box || (e.target as Element).matches('[data-board-box] > canvas'))) e.preventDefault(); };
    box.addEventListener('touchstart', take, { passive: false });
    return () => box.removeEventListener('touchstart', take);
  }, [inside, live]);
}

/** The band under the bar: the game's pills, what the run earned, and the message of the moment. */
function Band({ children, aside }: { children: ReactNode; aside: boolean }) {
  return (
    <div ref={useBandFit()} data-band="" className={cn('group/band -mx-2 -my-1.5 flex h-14 items-center short:w-[clamp(168px,calc(27vw-30px),260px)] short:shrink-0 short:justify-end slim:pointer-events-none slim:absolute slim:top-1 slim:left-16 slim:z-10 slim:m-0 slim:h-11 slim:w-[min(10rem,30vw)] slim:justify-start', aside && 'slim:right-[124px] slim:left-auto slim:w-[min(10rem,22vw)] slim:justify-end')}>
      {children}
    </div>
  );
}

export function Hud({ t, title, progress, detail, chips, hearts, best, muted, still, canPause, onPause, onExit, onToggleSound, pauseRef, buddy, extras, extrasLabel, callout }: HudProps) {
  const rewards = useContext(HudRewards);
  useBackPauses(canPause, onPause);
  // the level's name and its bar take a row of their own under the rest, as wide as the screen, whenever beside the
  // leave key, the readings and the keys they would be left narrower than READABLE (D-178, owner's notes: squeezed
  // between them it was a stub; first with a timer and a score, then on any phone). A phone on its side keeps one line.
  const row = useRef<HTMLDivElement>(null);
  useBoardTouch(row, canPause);
  const duel = useContext(DuelTurn);
  const room = useRoom(row, !!progress || !!duel);
  const crowded = room === 'crowded';
  const tight = room === 'tight';
  const full = chips.length > 2;
  const rest = useRestful();
  const pace = title.split(' · ')[1];
  // a run that has passed the record takes it along
  const score = chips.find((c) => c.id === 'score')?.value;
  const top = best && typeof score === 'number' ? Math.max(best, score) : best;
  return (
    // a phone on its side has no height to spare: the band stands at the end of the bar's own line there (D-153)
    // (one column that may be narrower than what is in it: the band's callout does not widen the bar past the screen)
    <div data-hud="" className={cn('group/hud relative grid grid-cols-[minmax(0,1fr)] gap-2 px-3 pt-3 pb-2 sm:px-4 short:flex short:items-center short:gap-3 short:pt-2 short:pb-1', BIG_SCREEN)}>
      <div ref={row} className={cn('flex items-center gap-2 sm:gap-3 short:min-w-0 short:flex-1', crowded && 'flex-wrap gap-y-2.5 short:flex-nowrap')}>
        <Button variant="ghost" size="icon" aria-label={canPause ? t.hud.pause : t.hud.exit} onClick={canPause ? onPause : onExit}
          // (two at once have one pause between them, on the line of their halves, and leave from there: screens/Duo/both)
          className={cn(duel?.half && 'invisible', BAR_KEY, 'text-muted-foreground hover:text-heading [&_svg]:stroke-[3]')}>
          <X aria-hidden />
        </Button>
        <div data-hud-progress="" className={cn('min-w-0 flex-1', !duel && ASIDE, crowded && 'order-last basis-full px-1 short:order-none short:basis-auto short:px-0', crowded && full && 'max-[359px]:order-none max-[359px]:basis-0')}>
          {duel ? duel.bar : progress ? (
            // (the fill's spring lays the bar out again every frame: on a device that cannot keep up it goes straight to its place)
            <MotionConfig reducedMotion={still || rest ? 'always' : 'never'}>
              <ProgressBar value={progress.shown ?? progress.value} max={progress.max} size="md" aria-label={t.hud.progress}
                // (on a phone on its side a long name takes two lines, which the bar's height has room for; so close, the marks of
                // Â and Ș stand out of the line, and what is cut off at its edge gives them their room)
                label={<span data-hud-name="" className={cn('block truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase short:line-clamp-2 short:-mt-[0.25em] short:-mb-[0.1em] short:pt-[0.25em] short:pb-[0.1em] short:leading-[1.1] short:whitespace-normal', tight && 'text-[calc(var(--text-xs)*14/15)] tracking-tight')}>{title}</span>}
                valueLabel={(
                  // (room for the count's digits from the start, so the line never changes as it grows)
                  <span data-hud-count="" className="whitespace-nowrap text-heading max-sm:sr-only">
                    <span className={cn('slim:sr-only', tight && 'sr-only')}>{progress.label} </span><span className="inline-block text-right" style={{ minWidth: `${wholeCount(progress.max).length}ch` }}>{wholeCount(progress.value)}</span> / {wholeCount(progress.max)}
                  </span>
                )} />
            </MotionConfig>
          ) : (
            // (on its own row on a phone: the pace at one end, the record and the count at the other; between the keys both were cut, „Căpșun…”, D-208)
            <div className={cn('grid min-w-0 gap-0.5', crowded && 'flex items-center justify-between gap-3 short:grid short:gap-0.5')}>
              <p className="min-w-0 truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
                {/* („Fără sfârșit · Clasic”: where there is no room for both, the pace alone) */}
                {pace ? <><span className="max-[359px]:hidden short:hidden">{title}</span><span className="hidden max-[359px]:inline short:inline">{pace}</span></> : title}
              </p>
              {/* one line, whatever the width: on a narrow phone the detail gives way first, then the record is cut short
                  (the line wrapped into four lines and pushed the bar's keys down, D-165) */}
              <p className={cn('flex min-w-0 items-center gap-1.5 whitespace-nowrap text-small font-extrabold text-heading [&_svg]:size-5 [&_svg]:shrink-0', crowded && 'shrink-0 short:shrink')}>
                {/* on a phone, either way up, the trophy says „record” and the bare number follows; the words are read out all the same */}
                {/* the record stands still for most of a run: short from ten thousand up („12,5 K”, D-176, D-216), whole when read out */}
                <TrophyIcon /><span className="min-w-0 truncate max-sm:hidden short:hidden"><span aria-hidden>{t.best(formatCount(top ?? 0))}</span><span className="sr-only">{t.best(top ?? 0)}</span></span>
                <span className="shrink-0 tabular-nums sm:hidden short:inline"><span aria-hidden>{formatCount(top ?? 0)}</span><span className="sr-only">{t.best(top ?? 0)}</span></span>
                {detail !== undefined && <><span aria-hidden className="mx-1 shrink-0 text-muted-foreground">·</span><span className="min-w-0 shrink-[100] truncate">{detail}</span></>}
              </p>
            </div>
          )}
        </div>
        {buddy && (
          <Friend who={buddy.who ?? 'tup'} won={buddy.won} cheers={buddy.cheers} still={still} tight={tight} />
        )}
        <div className={cn('flex shrink-0 items-center gap-[6px] sm:gap-[8px]', crowded && 'ml-auto max-w-full flex-wrap justify-end short:ml-0 short:flex-nowrap', crowded && full && 'max-[359px]:basis-full')}>
          {chips.map((c) => (
            // (three readings on an upright phone are slimmer, so they stand on the leave key's line and not under it, D-205;
            // under 360 px wide they do not fit there whatever their size: they and the two keys take the second line, and the
            // level's name comes up beside the leave key, which stood alone on a line of its own)
            <Chip key={c.id} tone={c.tone} role={c.role} aria-label={c.ariaLabel} className={cn(!!duel && ASIDE, !!c.label && 'short:flex-col short:justify-center short:gap-0', (c.digits ?? 0) > 4 && 'max-[639px]:px-2', full && 'max-[639px]:gap-1 max-[639px]:px-2 short:px-2 max-[639px]:text-[length:min(var(--text-body),5vw)] max-[639px]:[&_svg]:size-5')}>
              {c.icon}
              {/* (on a phone on its side the word stands small over its number: beside it there was no room, and a bare number said nothing) */}
              {c.label && <span className={duel?.half ? 'sr-only' : 'text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase max-sm:sr-only short:not-sr-only short:text-[10px] short:leading-[1.1]'}>{c.label}</span>}
              {/* room for its digits from the start (tabular figures): a score going from 90 to 100 moves nothing */}
              <Reading value={c.value} digits={c.digits} still={still || c.role === 'timer'} />
            </Chip>
          ))}
          {hearts !== undefined && (
            <Chip className={cn('max-sm:hidden', tight && 'hidden')} aria-label={t.hud.hearts(hearts)}>
              <HeartIcon /><Reading value={hearts} digits={1} still={still} />
            </Chip>
          )}
          {/* 48 px, as the key that leaves (D-176: at 40 they were under the 44 px a finger needs); 40 on a phone under
              360 px wide, where the bar has no room for more, with a reach of 44 past their faces (they stand 6 apart).
              Their lip's room is taken from above them, so the bar is no taller than the key that leaves.
              (The sound's key is named by what it does next, so it is not also „pressed”: „Oprește sunetul, apăsat”.) */}
          <Button variant="quiet" size="icon" data-sound-key="" aria-label={muted ? t.hud.soundOn : t.hud.soundOff} onClick={onToggleSound} className={cn(BAR_KEY, '-mt-1', SLIM_KEY, full && FULL_KEY)}>
            {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
          </Button>
          <Button ref={pauseRef} variant="quiet" size="icon" aria-label={t.hud.pause} onClick={onPause} disabled={!canPause} className={cn(duel?.half && 'invisible', BAR_KEY, '-mt-1', SLIM_KEY, full && FULL_KEY)}>
            <Pause aria-hidden />
          </Button>
        </div>
      </div>
      {extras !== undefined && (
        // (a pill on its way out is no pill to lie over: the new combo, first on the line, was pulled out over the band's edge
        // beside the old one, and the whole row went with it and came back)
        // The band keeps its height whether or not anything is in it, so the board under it never moves. It is taller
        // than its pills by their foot and the spring they pop in with, and reaches past its own ends by as much (the
        // first pill pops from the band's very edge, where a scrolling box would cut it, D-154). Its pills grow shorter
        // where they do not all fit (`useBandFit`); the callout stands outside that scroll, at the band's end, and takes the room it needs
        // first (D-176: at the end of the scroll it lay past a phone's edge, „Coșul lui So…”), cut short only when
        // longer than the whole band. On a phone on its side the band is a short place at the bar's end with room for one
        // thing: while there is a callout the pills make way for it (D-204: it covered half the combo). On the smaller of
        // those phones there is no such place either: the callout stands where the level's name does, for its moment; in a turn
        // of „În doi”, whose bar is not to be covered, where the readings do.
        <Band aside={!!duel}>
          <div className="short:group-has-[[data-callout]]/band:hidden slim:hidden flex h-full min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-hidden px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div data-pills="" className="flex shrink-0 items-center gap-2 empty:hidden group-data-over/band:hidden group-data-stack/band:gap-0 group-data-stack/band:[&>:not([data-motion-pop-id],[data-combo],[data-chances])~*]:[margin-left:calc(var(--lap)*-1)]" aria-label={extrasLabel} role="group">{extras}</div>
            {/* what a finished run earned, beside the combo and as the combo is: under the result panel's dimmed screen with
                the rest of the bar (the owner: lifted over that screen, D-169, it sat over the panel) */}
            {rewards !== null && <div className="hidden min-w-0 has-[>:not(:empty)]:flex">{rewards}</div>}
          </div>
          {/* (the message fades as it goes; a new one takes the old one's place at once) */}
          <div className="flex min-w-0 items-center justify-end pr-2 empty:hidden">
            <AnimatePresence>{callout ? <Fragment key="callout">{callout}</Fragment> : null}</AnimatePresence>
          </div>
        </Band>
      )}
    </div>
  );
}

/*
 * Two chips for the row under the bar, the same in every game that has combos or timed power-ups (D-143). Each is a
 * child of the game's own `AnimatePresence` (with `mode="popLayout"` and a key per chip), so it pops in and fades out.
 */

/** The combo's pill: gold, orange from ×3, dark red from ×4. `label` is the game's wording („Combo ×3”). */
export function ComboChip({ combo, label, still, ref }: { combo: number; label: string; still: boolean; ref?: React.Ref<HTMLSpanElement> }) {
  // („Combo ×3”: where the band is full, „×3”)
  const [, word, times] = /^(.*\s)([x×]\d+)$/u.exec(label) ?? [];
  return (
    // (each step is a pill of its own: the old one goes the moment the next is there, where the two lay over each other
    // and neither could be read; the new one is there whole from its first frame, or the band stood empty between two steps)
    <motion.span ref={ref} layout={still ? false : 'position'} data-combo=""
      initial={combo > 2 ? { scale: still ? 1 : 0.8 } : still ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ opacity: 0, scale: still ? 1 : 0.6, transition: PILL_OUT }}
      // (the first one waits until the powers' pills have moved up for it: it stood over their names meanwhile)
      transition={still ? { duration: 0.15 } : combo > 2 ? PILL_IN(520, 20) : { ...PILL_IN(520, 20), delay: MOVE_UP, opacity: { duration: 0.12, delay: MOVE_UP } }}
      className={cn('group/band inline-flex h-9 shrink-0 items-center rounded-full px-3 text-body font-black tracking-wide whitespace-pre [&:has(~[data-combo])]:invisible',
        combo >= 4 ? [PILL.red, 'shadow-[0_3px_0_color-mix(in_oklab,var(--color-red-700),black_30%)]'] : combo >= 3 ? [PILL.orange, 'shadow-[0_3px_0_var(--color-orange-700)]'] : [PILL.gold, 'shadow-[0_3px_0_var(--color-gold-600)]'])}>
      {times ? <><span className="group-data-short/band:sr-only">{word}</span>{times}</> : label}
    </motion.span>
  );
}

/** An active power-up: its icon in a ring that empties as its time runs out (`left` from 1 to 0), then its name. */
/** (`word`: what a reading is of, before it; said with no room for it, its sign telling it to the eye) */
export function PowerChip({ icon, word, name, left, still, look }: { icon: ReactNode; word?: string; name: string; left: number; still: boolean; look: PowerLook }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  const ending = left < 0.25;
  // a name with a number in it („Putere 3”, „0:45”) is a reading, not a name: it stays where the others make way
  const reads = /\d/.test(name);
  return (
    <motion.span layout={still ? false : 'position'} initial={still ? { opacity: 0 } : { scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, scale: still ? 1 : 0.5, transition: PILL_OUT }}
      transition={still ? { duration: 0.15 } : PILL_IN(500, 18)}
      className={cn('group/band inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full py-0.5 pr-3 pl-0.5 whitespace-nowrap', !reads && 'group-data-signs/band:pr-0.5', look.soft, ending && !still && 'animate-pulse')}>
      <span className="relative grid size-9 place-items-center">
        <svg viewBox="0 0 44 44" className={cn('absolute inset-0 size-full -rotate-90', look.ring)} aria-hidden>
          <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" className="stroke-track" />
          <circle cx="22" cy="22" r={r} fill="none" strokeWidth="5" stroke="currentColor" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - left)} style={{ transition: still ? undefined : 'stroke-dashoffset 0.2s linear' }} />
        </svg>
        <span className={cn('relative grid place-items-center text-caption font-black [&_svg]:size-4 [&_svg]:stroke-[2.5]', look.text)}>
          {icon}
        </span>
      </span>
      <span className={cn('text-small font-extrabold', !reads && 'group-data-signs/band:sr-only', look.text)}>{word && <span className="group-data-signs/band:sr-only">{word} </span>}{name}</span>
    </motion.span>
  );
}
