import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { DuelTurn, useHandOver, useStartKey } from './duel';
import { focusStops, topPanel } from './focus';
import { AnimatePresence, motion } from 'motion/react';
import { House, Lightbulb, Play, RotateCcw, Zap } from 'lucide-react';
import { Badge, Button, Card, Character, Kbd, StarIcon, cn, formatCount, holdCast, type CharacterId, type LevelStat, type Pose } from '@poiana/ui';
import { BoostShop, ShopGame, useShopStart, type BoostOffer } from './BoostShop';
import { FirstStart, KnowsSteering, RunOf, endlessRun } from './help';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { PadWords } from './padWords';
import { PILL } from './pills';
import type * as Results from './Results';
import { focusBoard } from './run';
import { BIG_SCREEN } from './screen';
import type { SoundAsk } from './SoundAsk';
import type { PowerLook } from './signs';
import { useStrayPress } from './strayPress';
import type { ShellStrings } from './strings';
import type { RulesKept } from './types';

/*
 * The panels over a game's board (D-143; drawn in D-132), shared by every game: the frame, the start panel and its
 * parts, the pause menu, the countdown, a short callout, and the three ways a run ends. A game passes its own words
 * and signs; the layout, the focus and the motion are the same everywhere.
 */

/*
 * Sizes (one rule for every panel): a card of 448 px at most (512 for the start panel), 24 px of padding and 56 px keys
 * from a tablet up; on a phone 16 px of padding, tighter rows and 48 px keys, so a panel fits the screen without a
 * scroll; on a short, wide screen (`short:`: a phone on its side, under 520 px tall) the friend's picture goes and the
 * rows sit side by side. A start panel takes its two columns on any screen wider than tall and under 820 px tall (a
 * laptop, a tablet held sideways), where its parts one under another would not fit (D-176), and on a screen of
 * television size every panel is drawn larger (`BIG_SCREEN`).
 */
/**
 * A key of a panel: the large size from a tablet up, the medium one (48 px) on a phone. With the reader's text enlarged
 * its words wrap and the key grows, where they ran out past its sides.
 */
export const KEY = 'h-auto min-h-[56px] py-1 leading-tight whitespace-normal max-sm:min-h-[48px] max-sm:rounded-lg max-sm:px-[min(1.25rem,6%)] max-sm:text-[length:min(var(--text-button),8vw)] max-sm:leading-tight max-sm:[&_svg]:size-[min(1.25rem,8vw)] short:min-h-[48px] short:rounded-lg short:px-[min(1.25rem,6%)] short:text-button short:leading-tight short:[&_svg]:size-5';
/** Keys side by side on a phone on its side; one goes under the others where enlarged text needs it. */
export const KEY_ROW = 'grid w-full grid-cols-[minmax(0,1fr)] gap-2 short:flex short:flex-wrap short:[&>button]:flex-auto';
/** A panel's title: on a phone it never grows past what its longest word has room for. */
export const TITLE = 'text-h1 font-black text-heading [overflow-wrap:anywhere] max-sm:text-[length:min(var(--text-h2),10vw)] max-sm:leading-[1.2] short:text-h2';
/** A panel's card: its padding and the gap between its rows. */
export const CARD = 'grid-cols-[minmax(0,1fr)] shadow-[0_8px_0_var(--card-edge)] max-sm:p-4 short:p-3';

/**
 * Tab goes round inside the panel (D-209): it used to walk out onto the bar's keys and the board's, which the panel
 * covers and no finger or mouse can reach. A dialog of the app's own over the game (a camp, a shop) lies outside the
 * game's screen and keeps its own focus, so it is left alone.
 *
 * Escape on the start panel leaves the game, by the panel's last key, as B does on a controller (kit/padPanel.ts): it
 * did nothing there. A result is not left by a key that was meant for the play.
 *
 * When the panel closes and nothing else takes the focus it goes on to the board: START took it away with itself, and a
 * screen reader began again at the top of the page.
 */
function useKeysInside(ref: RefObject<HTMLDivElement | null>, start: boolean) {
  useEffect(() => {
    const stage = ref.current?.closest('[data-game]');
    const onKey = (e: KeyboardEvent) => {
      const panel = ref.current;
      if (e.defaultPrevented || !panel) return;
      if (start && e.key === 'Escape' && !e.repeat && topPanel() === panel) { e.preventDefault(); focusStops(panel).at(-1)?.click(); }
      if (e.key !== 'Tab') return;
      const at = document.activeElement;
      if (at && at !== document.body && !panel.contains(at) && !panel.closest('[data-game]')?.contains(at)) return;
      const stops = focusStops(panel);
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (!first || !last) return;
      const inside = panel.contains(at);
      if (e.shiftKey ? !inside || at === first : !inside || at === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      queueMicrotask(() => { if (document.activeElement === document.body && stage?.isConnected) focusBoard(stage.querySelector('[data-board-box]')); });
    };
  }, [ref, start]);
}

/** How long a panel takes to melt away once it is answered. */
const LEAVE_MS = 150;

/**
 * The way out of a panel: it used to vanish between one frame and the next, dimmed screen and all. The game is live
 * again at once, as before; a picture of the panel, which no finger, key or screen reader meets, melts away over it.
 * It is taken as the panel looks at that moment: what an animation has done is no part of the copied element, so a word
 * still on its way in was not in the picture, and confetti long fallen lay in the middle of it in a heap. A level's
 * result, whose whole game goes with it, melts into the next level's start panel (between them the screen was blank).
 */
function useMeltAway(panel: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const el = panel.current;
    const stage = el?.parentElement;
    if (!el || !stage || typeof el.animate !== 'function') return;
    return () => {
      for (const a of el.getAnimations?.({ subtree: true }) ?? []) try { a.commitStyles(); } catch { /* (a part drawn by a stylesheet) */ }
      const ghost = el.cloneNode(true) as HTMLElement;
      queueMicrotask(() => {
        // (the panel is still there: React's trial unmount in development)
        if (el.isConnected) return;
        const on = stage.isConnected ? stage : document.querySelector('[data-game] [data-board-box]');
        if (!on) return; // (the game was left)
        ghost.inert = true;
        ghost.setAttribute('aria-hidden', 'true');
        ghost.dataset.leaving = '';
        ghost.style.pointerEvents = 'none';
        for (const x of ghost.querySelectorAll('[role="dialog"], [id]')) { x.removeAttribute('role'); x.removeAttribute('id'); }
        // (another panel has come in its place and dims the screen itself: dimmed twice, it went dark and light again)
        if (on.querySelector('[data-scrim]:not([data-leaving])')) ghost.style.background = ghost.style.backdropFilter = 'none';
        on.appendChild(ghost);
        const gone = () => ghost.remove();
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LEAVE_MS, easing: 'ease-out', fill: 'forwards' }).finished.then(gone, gone);
      });
    };
  }, [panel]);
}

/**
 * A start panel stands on the same line on every level (D-228): START was at another height on each card, so a finger
 * that pressed where it had been before missed it. On a phone that line is the screen's foot, by the thumb; on a larger
 * screen it lies a little up, and a card that needs that room has it before anything of it scrolls.
 */
const FOOT = 'flex-col items-center justify-end after:shrink sm:after:h-[14vh] short:after:h-0 [&>*]:shrink-0';

/** The panels on the screen now. */
let standing = 0;

/**
 * A panel over the game: dims and blurs what is behind and moves focus to its main key when it opens. It is centred on
 * the whole screen, the bar included (D-169: centred on the board under the bar, it sat low and was cramped on a
 * phone): it is fixed to the game's screen (`GameStage` contains its layout, so that is the screen the game fills),
 * clear of the notch and the home bar. It is never taller than the screen (D-153): on a small phone a panel that does
 * not fit scrolls inside itself, so nothing of it lies under the screen's edge (the start panel keeps its keys in view
 * and scrolls only what is over them: `IntroFrame`). `sudden`: a panel that comes up by itself (a start, a result): nothing
 * is under way behind it (`data-rest`: here it may be asked whose turn it is, platform/storage/follow.ts), and
 * the tapping that was meant for the game, or for the panel before it, does not press its keys (kit/strayPress.ts).
 * `describedBy`: what a screen reader says after the panel's name (the goal, the advice): the focus goes straight to the
 * main key, past the words over it. A panel that comes in another's place (the next level's, after a result) finds the
 * screen dimmed already: the light went up between the two and down again.
 */
export function Panel({ labelledBy, describedBy, children, wide = false, sudden }: { labelledBy: string; describedBy?: string; children: ReactNode; wide?: boolean | 'shop'; sudden?: 'start' | 'result' }) {
  const inside = useRef<HTMLDivElement>(null);
  useKeysInside(inside, sudden === 'start');
  useMoreBelow(inside);
  const scrim = useRef<HTMLDivElement>(null);
  const dropStray = useStrayPress(sudden === 'result');
  useMeltAway(scrim);
  useEffect(() => {
    const scene = scrim.current?.closest('[data-game]');
    return scene ? holdCast(scene, scrim.current!) : undefined;
  }, []);
  const [dimmed] = useState(() => standing > 0);
  useEffect(() => { standing++; return () => { standing--; }; }, []);
  return (
    <motion.div ref={scrim} data-scrim="" data-rest={sudden} onClickCapture={sudden ? dropStray : undefined} initial={dimmed ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.16, ease: 'easeOut' }}
      className={cn('fixed inset-0 z-30 flex justify-center overflow-hidden bg-background/75 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] backdrop-blur-[3px] short:p-2 short:pt-[max(0.5rem,env(safe-area-inset-top))] short:pr-[max(0.5rem,env(safe-area-inset-right))] short:pb-[max(0.5rem,env(safe-area-inset-bottom))] short:pl-[max(0.5rem,env(safe-area-inset-left))]', sudden === 'start' ? FOOT : 'items-center')}>
      <motion.div ref={inside} role="dialog" aria-labelledby={labelledBy} aria-describedby={describedBy}
        initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        // (the padding under it is the room for the card's lip, which a scrolling box would cut)
        // (a start panel with a shop is wider, so the shop's cards stand two by two with their names on one line, D-176;
        // on a screen wider than tall and under 820 px tall a start panel is as wide as on a phone on its side, for its
        // two columns)
        className={cn('flex max-h-full w-full flex-col overflow-y-auto pb-2 text-pretty [scrollbar-width:thin]', MORE, BIG_SCREEN,
          wide === 'shop' ? 'max-w-2xl short:max-w-3xl [@media(orientation:landscape)_and_(max-height:820px)]:max-w-3xl'
            : wide ? 'max-w-lg short:max-w-3xl [@media(orientation:landscape)_and_(max-height:820px)]:max-w-3xl'
              : 'max-w-md short:max-w-lg')}>
        {children}
      </motion.div>
    </motion.div>
  );
}

export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return ref;
}

/* ---------------- counts ---------------- */

/**
 * A total shown short from ten thousand up („12,5 K”, D-176, D-216), with the whole number for a screen reader. For
 * the panels' summary numbers (a score, a record, the XP); the bar's live counters stay whole, so each point is seen.
 */
export function Count({ n }: { n: number }) {
  if (Math.abs(n) < 10_000) return <>{formatCount(n)}</>;
  return <><span aria-hidden>{formatCount(n)}</span><span className="sr-only">{n}</span></>;
}

/** What ended an endless run: the title of the game's words for that cause (nothing for a run that has none). */
export const endedBy = (words: Readonly<Record<string, { title: string }>>, cause?: string): string | undefined => (cause ? words[cause]?.title : undefined);

/** The record's line of a start panel („Record: 12,5 K”), short for the eye and whole for a screen reader. */
export function bestLine(t: Pick<ShellStrings, 'best'>, n: number): ReactNode {
  if (Math.abs(n) < 10_000) return t.best(formatCount(n));
  return <><span aria-hidden>{t.best(formatCount(n))}</span><span className="sr-only">{t.best(n)}</span></>;
}

/* ---------------- before the start ---------------- */

/** A line of a tile: its sign, then what it says. */
export interface IntroLine { icon: ReactNode; text: ReactNode }

/**
 * Whether there is more under what a scrolling box shows, written on the box as `data-more`. A phone draws no scroll bar
 * (design/ui.css), so where the last line happened to end at the edge nothing said that the panel went on: its last
 * lines now fade out there, until the reader is at the end. (A result too: with the reader's text enlarged its keys lay
 * under the edge and nothing told of them.)
 */
export const MORE = 'data-more:[mask-image:linear-gradient(to_top,transparent,black_--spacing(7))]';
export function useMoreBelow(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => { el.toggleAttribute('data-more', el.scrollHeight - el.clientHeight - el.scrollTop > 8); };
    read();
    el.addEventListener('scroll', read, { passive: true });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(read) : null;
    ro?.observe(el);
    for (const c of el.children) ro?.observe(c);
    return () => { el.removeEventListener('scroll', read); ro?.disconnect(); };
  }, [ref]);
}

/**
 * How the start panel's parts lie: one under another; in two columns on a screen wider than tall and under 820 px tall;
 * and on a phone on its side they flow through the two columns, evenly filled, so a tip that would lie under the first
 * column's edge stands at the top of the second, where there is room. With the text much enlarged (`dense:`) there is one
 * column, and the name and the goal come first in it, before a chooser of the runner's or the like.
 */
const PARTS = cn('grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 low:gap-2 [@media(orientation:landscape)_and_(max-height:820px)]:grid-cols-2 [@media(orientation:landscape)_and_(max-height:820px)]:items-start',
  'short:block short:columns-2 short:dense:flex short:dense:flex-col short:dense:items-stretch! short:gap-3 short:dense:gap-0 short:[&>*]:contents short:[&>*>*]:break-inside-avoid short:[&>*>*+*]:mt-2 short:[&>*+*>*]:mt-2');
/**
 * With the shop of an endless run, on those same screens: what the run is in two columns, and the shop under it as wide
 * as the panel, its cards two by two. (As the second of two columns its cards lay one under another: a phone on its side
 * showed two and a half of them beside a column that was empty, and scrolled for the rest.)
 */
const SHOP_PARTS = cn('grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 low:gap-2 short:gap-2',
  '[@media(orientation:landscape)_and_(max-height:820px)]:[&>:first-child]:block [@media(orientation:landscape)_and_(max-height:820px)]:[&>:first-child]:columns-2 [@media(orientation:landscape)_and_(max-height:820px)]:[&>:first-child]:gap-3',
  '[@media(orientation:landscape)_and_(max-height:820px)]:[&>:first-child>*]:break-inside-avoid [@media(orientation:landscape)_and_(max-height:820px)]:[&>:first-child>*+*]:mt-3');

/**
 * The start panel's frame: wide, its parts one under another (two columns of them on a screen wider than tall and under
 * 820 px tall, D-176; it was only a phone on its side, and a laptop's panel scrolled), and under them `foot`, the keys,
 * which stay in view: when the board is too small for all of it, only the parts scroll (D-153). `shop`: the panel holds
 * the shop of boosts, and is wider for it.
 */
export function IntroFrame({ labelledBy, describedBy, children, foot, shop = false }: { labelledBy: string; describedBy?: string; children: ReactNode; foot?: ReactNode; shop?: boolean }) {
  const parts = useRef<HTMLDivElement>(null);
  useMoreBelow(parts);
  // (a game not won in yet: the friend, the name, the goal, and this key to all the rest; what is hidden, screens/Play/first.css)
  const first = useContext(FirstStart);
  // („În doi”: the hand-over stands in its place, and takes the start key and how to steer from the parts, kit/duel.ts)
  if (useContext(DuelTurn)) return <div hidden>{children}{foot}</div>;
  return (
    <Panel labelledBy={labelledBy} describedBy={describedBy} wide={shop ? 'shop' : !first} sudden="start">
      <Card padding="lg" className={cn('flex min-h-0 flex-col gap-5 max-sm:gap-3 low:gap-2 short:gap-2', CARD)}>
        {/* (the room round it is for the friend's ears, which the scrolling box cut) */}
        <div ref={parts} className={cn('-mx-2 -mt-2 min-h-0 overflow-y-auto px-2 pt-2 [overflow-wrap:anywhere] [scrollbar-width:thin]', MORE)}>
          <div data-first={first && ''} className={shop ? SHOP_PARTS : first ? '' : PARTS}>{children}</div>
        </div>
        {first}
        {foot}
      </Card>
    </Panel>
  );
}

/** A friend beside the small line over the name (the unit and the level, or the mode), a badge when it is a challenge, and the name. */
export function IntroHeader({ id, eyebrow, badge, title, who = 'tup', pose = 'wave' }: {
  id: string; eyebrow: ReactNode; badge?: string; title: string; who?: CharacterId; pose?: Pose;
}) {
  // („Fără sfârșit” over „Fără sfârșit · Clasic”: the line over the name has said it, so the pace alone is seen under it)
  const said = typeof eyebrow === 'string' && title.startsWith(`${eyebrow} · `) ? `${eyebrow} · ` : '';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:gap-x-3 dense:-order-2">
      <Character who={who} pose={pose} size={84} shadow={false} className="-my-2 -ml-2 shrink-0 max-sm:-my-[8px] max-sm:-ml-[8px] max-sm:size-[64px] short:-my-[8px] short:-ml-[8px] short:size-[56px]" />
      {/* (beside the friend, and under them where enlarged text needs the width) */}
      <div className="grid min-w-[min(100%,9rem)] flex-1 gap-1">
        <p className="flex flex-wrap items-center gap-2 text-caption font-extrabold tracking-[0.08em] text-brand-800 uppercase dark:text-brand-300">
          {eyebrow}
          {badge && <Badge variant="streak" size="sm"><Zap aria-hidden />{badge}</Badge>}
        </p>
        <h2 id={id} className={cn(TITLE, 'leading-tight')}>{said && <><span className="sr-only">{said.trim()}</span>{' '}</>}{title.slice(said.length)}</h2>
      </div>
    </div>
  );
}

/** What to do: the goal (and the time, when there is a limit), each with its own sign. */
export function GoalTile({ lines, id }: { lines: IntroLine[]; id?: string }) {
  return (
    <ul id={id} className="grid gap-2 rounded-2xl bg-muted p-4 text-body font-extrabold text-heading dense:-order-1 max-sm:p-3 low:gap-1 low:py-2 low:text-small short:px-3 short:py-2 [&_svg]:size-7 [&_svg]:shrink-0 max-sm:[&_svg]:size-6 low:[&_svg]:size-5">
      {/* each sign is as tall as a line of the words, so it sits level with the first line when the goal wraps */}
      {lines.map((l, i) => (
        <li key={i} className="flex items-start gap-3">
          <span aria-hidden className="flex h-[1lh] shrink-0 items-center">{l.icon}</span>
          <span className="min-w-0">{l.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** A line about what is new in the level. */
export function IntroTip({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-info-soft p-3 text-small font-bold text-info-text low:py-2 short:py-2">
      {/* the sign is as tall as a line of the words, so it sits level with the first line whether there is one or three */}
      <span aria-hidden className="flex h-[1lh] shrink-0 items-center [&>svg]:size-5"><Lightbulb /></span>
      <span>{children}</span>
    </p>
  );
}

/** The stars, one line each: a star, then what it asks (on a phone the stars say what they are; their name is for a screen reader). */
export function StarRows({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="grid gap-2">
      <p className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase max-sm:sr-only">{title}</p>
      <ul className="grid gap-2.5 rounded-2xl bg-muted p-4 text-body font-bold text-heading max-sm:gap-2 max-sm:p-3 max-sm:text-small low:gap-1 low:py-2 short:gap-1.5 short:px-3 short:py-2 short:text-small">
        {lines.map((line) => (
          <li key={line} className="flex items-start gap-3">
            <span aria-hidden className="flex h-[1lh] shrink-0 items-center"><StarIcon className="size-7 shrink-0 max-sm:size-6 low:size-5 short:size-6" /></span>
            <span className="min-w-0">{line}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The four keys that steer in every direction, as they lie on a keyboard: one over the row of three. */
export interface CrossKeys { up: string; left: string; down: string; right: string }
/** A group of key caps: a plain row, or the four directions as a cross. */
export type KeyCaps = readonly string[] | CrossKeys;
/* The keys of the games' hints, so each is drawn the same on every start card (D-269). */
export const ARROWS = { up: '↑', left: '←', down: '↓', right: '→' } as const;
export const WASD = { up: 'W', left: 'A', down: 'S', right: 'D' } as const;
/** (the bar of a keyboard has no word on it, in either language) */
export const SPACE = '␣';
const isCross = (g: KeyCaps): g is CrossKeys => !Array.isArray(g);

/**
 * How to steer, quietly under the keys: on a finger's screen the touch hint; otherwise the keys' caps (groups parted
 * by a slash; four directions drawn as the cross they make on a keyboard) with their hint under them. With a controller
 * connected, its own line instead (kit/padHints.ts). Once the game is known (`KnowsSteering`) the start card leaves it to
 * the pause card, and to who listens to the card instead of looking at it.
 */
export function KeysHint(steering: Steering) {
  const known = useContext(KnowsSteering);
  const duel = useContext(DuelTurn);
  useEffect(() => { steered = steering; });
  const lines = <SteerLines {...steering} />;
  return useHandOver(known && !duel ? <div className="sr-only" data-steering-known="">{lines}</div> : lines);
}

interface Steering { coarse: boolean; touch: string; keys: string; caps: readonly KeyCaps[] }
/** How the game on the screen is steered, as its start card had it, for its pause card. */
let steered: Steering | null = null;

function SteerLines({ coarse, touch, keys, caps }: Steering) {
  const pad = useContext(PadWords);
  return pad !== null || coarse ? <p className="text-center text-caption font-semibold text-muted-foreground">{pad ?? touch}</p> : (
    <div className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-1.5 text-center text-caption font-semibold text-muted-foreground">
      <div aria-hidden className="flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1">
        {caps.flatMap((group, g) => [
          ...(g > 0 ? [<span key={`sep-${g}`}>/</span>] : []),
          isCross(group) ? (
            <span key={g} className="grid grid-cols-3 gap-1">
              <Kbd className="col-start-2">{group.up}</Kbd>
              <Kbd className="col-start-1 row-start-2">{group.left}</Kbd>
              <Kbd className="col-start-2 row-start-2">{group.down}</Kbd>
              <Kbd className="col-start-3 row-start-2">{group.right}</Kbd>
            </span>
          ) : (
            <span key={g} className="inline-flex gap-1">{group.map((c) => <Kbd key={c} className={c === SPACE ? 'min-w-14' : undefined}>{c}</Kbd>)}</span>
          ),
        ])}
      </div>
      <p>{keys}</p>
    </div>
  );
}

/**
 * „Vrei sunet?” is a file of its own, asked for as a game loads on a device where it may still be asked: most starts never
 * need it, and each game's weight is counted (D-228). Should it not come, START is there without it.
 */
let Ask: typeof SoundAsk | null = null;
const mayAsk = () => { const s = useSettings.getState(); return s.muted && !s.classroomMode && s.soundAsked < SOUND_ASKS; };
export const loadSoundAsk = (): Promise<void> => import('./SoundAsk').then((m) => { Ask = m.SoundAsk; }, () => {});
if (mayAsk()) void loadSoundAsk();

/** START (it takes the focus) beside the way out, and on the first starts the question about the sound: the start panel's foot, always in view. */
export function IntroButtons({ t, onStart, onExit }: { t: ShellStrings; onStart(): void; onExit(): void }) {
  const start = useFocusOnMount<HTMLButtonElement>();
  useStartKey(onStart);
  // (asked or not is settled as the panel comes: an answer must not take the line away)
  const [ask] = useState(mayAsk);
  const [, came] = useState(false);
  useEffect(() => { if (ask && !Ask) void loadSoundAsk().then(() => came(true)); }, [ask]);
  const go = () => {
    if (mayAsk()) { const s = useSettings.getState(); s.set('soundAsked', s.soundAsked + 1); }
    onStart();
  };
  return (
    <>
      {ask && Ask && <Ask t={t} />}
      <div className="flex shrink-0 flex-wrap gap-2">
        <Button ref={start} data-start="" size="lg" className={cn(KEY, 'grow-[999]')} leading={<Play aria-hidden />} onClick={go}>{t.start}</Button>
        <Button size="lg" variant="quiet" className={cn(KEY, 'grow')} onClick={onExit}>{t.exit}</Button>
      </div>
    </>
  );
}

export interface GameIntroProps {
  t: ShellStrings;
  /** The small line over the name: the unit and the level, or the mode. */
  eyebrow: ReactNode;
  /** A challenge's badge beside it. */
  badge?: string;
  title: string;
  /** What to do, a line each with its sign. */
  goals: IntroLine[];
  /** What is new in this level. */
  tip?: string;
  /** What each star asks (adventure). */
  stars?: string[];
  coarse: boolean;
  /** How to steer: by touch, by keys, and the keys' caps in groups. */
  controls: { touch: string; keys: string; caps: readonly KeyCaps[] };
  /** The friend who greets: Țup, unless the game is another friend's. */
  who?: CharacterId;
  /** Endless: the boosts the run offers, shown as the shop over the keys (D-174) when the play screen opens one. */
  boosts?: readonly BoostOffer[];
  onStart(): void;
  onExit(): void;
}

/**
 * Before the start (redrawn in D-132): Țup beside the level's name, then the goal as one clear line with its own sign,
 * the three stars one line each (a star, then what it asks), a hint if the level has one, in endless the shop of
 * boosts (D-174), how to steer in one quiet line, and START.
 */
export function GameIntro({ t, eyebrow, badge, title, goals, tip, stars, coarse, controls, who, boosts, onStart, onExit }: GameIntroProps) {
  const id = useId();
  const start = useShopStart(boosts, onStart);
  const shop = useContext(ShopGame) !== null && !!boosts?.length;
  return (
    <IntroFrame labelledBy={id} describedBy={`${id}goal`} shop={shop} foot={<IntroButtons t={t} onStart={start} onExit={onExit} />}>
      {/* what the level is, then what it asks and how it is steered: one under the other, side by side on a short, wide screen */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 low:gap-2 short:gap-2">
        <IntroHeader id={id} eyebrow={eyebrow} badge={badge} title={title} who={who} />
        <GoalTile id={`${id}goal`} lines={goals} />
        {tip && <IntroTip>{tip}</IntroTip>}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 max-sm:gap-3 low:gap-2 short:gap-2">
        {stars && <StarRows title={t.starsTitle} lines={stars} />}
        {shop && <BoostShop t={t} offers={boosts!} />}
        <KeysHint coarse={coarse} {...controls} />
      </div>
    </IntroFrame>
  );
}

/* ---------------- paused ---------------- */

export function PauseMenu({ t, onResume, onRestart, onExit }: { t: ShellStrings; onResume(): void; onRestart(): void; onExit(): void }) {
  const id = useId();
  const duel = useContext(DuelTurn);
  const whose = useContext(RunOf);
  const resume = useFocusOnMount<HTMLButtonElement>();
  return (
    <Panel labelledBy={id} describedBy={whose ? `${id}who` : undefined}>
      <Card padding="lg" className={cn('grid gap-4 text-center max-sm:gap-3 short:gap-3', CARD)}>
        <div className="grid gap-1">
          <h2 id={id} className={TITLE}>{t.paused}</h2>
          {whose && <div id={`${id}who`} role="status" className="not-empty:my-1">{whose}</div>}
          <p className="text-body text-muted-foreground max-sm:text-small short:hidden">{t.pausedHint}</p>
        </div>
        <div className={KEY_ROW}>
          <Button ref={resume} size="lg" className={KEY} leading={<Play aria-hidden />} onClick={onResume}>{t.resume}</Button>
          {!duel && <Button size="lg" variant="quiet" data-again="" className={KEY} leading={<RotateCcw aria-hidden />} onClick={() => { endlessRun.keep(); onRestart(); }}>{t.restart}</Button>}
          <Button size="lg" variant="quiet" className={KEY} leading={<House aria-hidden />} onClick={onExit}>{t.exit}</Button>
        </div>
        {steered && <SteerLines {...steered} />}
      </Card>
    </Panel>
  );
}

/* ---------------- 3, 2, 1 ---------------- */

/**
 * 3, 2, 1, go: big in the middle of the screen, as the panels are (D-169), and lets every touch through. The last word
 * melts away over the first moment of play. A press while it counts is felt: the number hops (with motion off it blinks),
 * whatever the game keeps of that press.
 */
export function Countdown({ n, t, still }: { n: number; t: ShellStrings; still: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useMeltAway(box);
  useEffect(() => {
    const felt = (e: Event) => {
      if ((e as KeyboardEvent).repeat || (e.target as Element).closest?.('[data-hud]')) return;
      box.current?.animate?.(still ? [{ opacity: 0.5 }, { opacity: 1 }] : [{ scale: 1 }, { scale: 1.2 }, { scale: 1 }], 200);
    };
    for (const kind of ['pointerdown', 'keydown', 'padpress']) window.addEventListener(kind, felt);
    return () => { for (const kind of ['pointerdown', 'keydown', 'padpress']) window.removeEventListener(kind, felt); };
  }, [still]);
  return (
    <div ref={box} className={cn('pointer-events-none fixed inset-0 z-30 grid place-items-center', BIG_SCREEN)} aria-hidden>
      <AnimatePresence mode="popLayout">
        <motion.span key={n}
          initial={still ? { opacity: 0 } : { scale: 2.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0, scale: still ? 1 : 0.6, transition: { duration: 0.14, ease: 'easeOut' } }}
          transition={still ? { duration: 0.12 } : { type: 'spring', stiffness: 380, damping: 24, opacity: { duration: 0.12 } }}
          className="font-heading text-[clamp(4rem,14vmin,8rem)] font-black text-brand-600 [-webkit-text-stroke:4px_var(--card)] [paint-order:stroke_fill] drop-shadow-[0_6px_0_var(--card-edge)] dark:text-brand-300">
          {n > 0 ? n : t.go}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

/* ---------------- a short message, in the bar's band ---------------- */

export type CalloutTone = 'gold' | 'danger' | 'info' | 'super';

/**
 * A short message of the game („Combo x3”, a power-up's name). It stands in the band under the bar (`Hud`'s `callout`),
 * at its end, never over the board: nothing covers what the child is steering.
 */
export function Callout({ text, tone, id }: { text: string; tone: CalloutTone; id: number }) {
  const paint = { gold: [PILL.gold, 'shadow-[0_3px_0_var(--color-gold-600)]'], danger: [PILL.red, 'shadow-[0_3px_0_color-mix(in_oklab,var(--color-red-700),black_30%)]'], info: [PILL.blue, 'shadow-[0_3px_0_color-mix(in_oklab,var(--color-blue-800),black_30%)]'], super: [PILL.purple, 'shadow-[0_3px_0_color-mix(in_oklab,var(--color-purple-700),black_30%)]'] }[tone];
  return (
    <motion.span key={id} aria-hidden data-callout initial={{ x: 16, opacity: 0, scale: 0.8 }} animate={{ x: 0, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.16, ease: 'easeOut' } }} transition={{ type: 'spring', stiffness: 500, damping: 24 }}
      // (on a phone on its side a long one takes two smaller lines: there is only the bar's end for it, D-204; and enlarged
      // text grows only as far as that place holds a word: it lay over the readings)
      className={cn('inline-flex h-9 max-w-full min-w-0 items-center rounded-full px-3.5 text-small font-black tracking-wide uppercase short:h-auto short:min-h-9 short:rounded-2xl short:px-[min(0.75rem,1.6vw)] short:py-1 short:text-[length:min(var(--text-small),2.4vw)] short:tracking-normal short:leading-[1.15]', paint)}>
      <span className={cn('min-w-0 truncate', text.length > 12 && 'short:text-center short:text-[length:min(var(--text-caption),2.3vw)] short:leading-[1.15] short:tracking-normal short:whitespace-normal')}>{text}</span>
    </motion.span>
  );
}

/* ---------------- the end of a run ---------------- */

/** The tiles of a result's numbers: side by side, and one under another where enlarged text needs the width. */
export const STATS = 'grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,--spacing(19)),1fr))] gap-3';

/**
 * One number of a result: its name on a band over the value, as the tiles of a level won, in the quiet form of the same
 * colours (a plain grey tile beside those read as a reproach, D-269).
 */
export function Stat({ label, value, icon, look }: { label: string; value: ReactNode; icon?: ReactNode; look: PowerLook }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl border-2 border-current/35 bg-card [@media(max-height:340px)]:flex [@media(max-height:340px)]:items-stretch', look.text)}>
      <dt className={cn('px-1 py-1 text-caption font-black tracking-[0.06em] uppercase max-sm:py-0.5 short:py-0.5 max-[379px]:tracking-normal [@media(max-height:340px)]:grid [@media(max-height:340px)]:place-items-center [@media(max-height:340px)]:px-2', look.soft)}>{label}</dt>
      <dd className="flex grow items-center justify-center gap-1.5 px-2 py-2 text-h2 font-black text-heading tabular-nums max-sm:py-1 max-sm:text-h3 short:py-1 short:text-h3 [&_svg]:size-6 [&_svg]:shrink-0 max-sm:[&_svg]:size-5">{icon}{value}</dd>
    </div>
  );
}

export interface ResultWonProps {
  t: ShellStrings;
  /** The level's name. */
  title: string;
  /** What the win brings, or the next thing to look forward to: a line of its own under the level's name. */
  news?: string;
  /** The level was a unit's challenge. */
  boss?: boolean;
  stars: number;
  /** What each star asks, as the start panel has it (the same list), and which of the last two the run kept: the card names the first one missed. */
  rules?: string[];
  kept?: RulesKept;
  score: number;
  xp: number;
  /** How long the run took (ms): where the first star missed asks for a time, the third number is the child's own, beside what the star asks. */
  ms?: number;
  /** A third number after the score and the XP (the card shows three). */
  extra?: LevelStat;
  still: boolean;
  /** CONTINUE opens the next level; otherwise it goes back to the map. */
  hasNext: boolean;
  onNext(): void;
  onRetry(): void;
}

export interface ResultLostProps {
  t: ShellStrings;
  /** The level's name. */
  title: string;
  /** What happened, with its small sign, and a line of advice. */
  heading: string;
  icon: ReactNode;
  hint: string;
  /** The loss by game and cause (`snake.wall`): the card tells it in other words the next times (kit/again.ts). */
  tell?: string;
  /** The part of the hint that is told in other words, where the run adds something of its own to it (else all of it). */
  advice?: string;
  /** Who takes it, the game's own host (Țup where none is given), and how. */
  who?: CharacterId;
  pose?: Pose;
  score: number;
  /** How far the goal got. */
  goal: { value: number; max: number; label: string } | null;
  still: boolean;
  /** One more key of the game's own between the two (a game with a camp sends the child there: D-197). */
  more?: { label: string; leading?: ReactNode; onPress(): void };
  onRetry(): void;
  onExit(): void;
}

export interface ResultEndlessProps {
  t: ShellStrings;
  /** The small line under the heading: the mode and the difficulty. */
  subtitle?: string;
  /** What ended the run, in the words of a level lost („S-au terminat încercările!”). */
  why?: string;
  stars: number;
  score: number;
  xp: number;
  /** The score beat the best so far. */
  newBest: boolean;
  /** The best before this run. */
  best: number;
  /** The game's own host (Țup where none is given): the friend who greets the result (D-163: it was always Țup). */
  who?: CharacterId;
  still: boolean;
  onRetry(): void;
  onExit(): void;
}

/**
 * The three cards that end a run live in a file of their own (Results.tsx), asked for as a game loads: they are first
 * needed a whole run later, and each game's weight is counted (D-212). Should the file not come, or take too long, a
 * plain card with the same words and keys stands in, so no one is left before an empty board.
 */
let results: typeof Results | null = null;
export const resultsAsked: Promise<void> = import('./Results').then((m) => { results = m; }, () => {});
const PLAIN_AFTER_MS = 2500;

function useResults(): typeof results | 'plain' {
  const [plain, setPlain] = useState(false);
  const [, came] = useState(false);
  useEffect(() => {
    if (results) return;
    let here = true;
    const settle = () => { if (here) { if (results) came(true); else setPlain(true); } };
    const id = window.setTimeout(settle, PLAIN_AFTER_MS);
    void resultsAsked.then(settle);
    return () => { here = false; window.clearTimeout(id); };
  }, []);
  return results ?? (plain ? 'plain' : null);
}

function PlainResult({ heading, children }: { heading: string; children: ReactNode }) {
  const id = useId();
  return (
    <Panel labelledBy={id} sudden="result">
      <Card padding="lg" className={cn('grid justify-items-center gap-4 text-center', CARD)}>
        <h2 id={id} className={TITLE}>{heading}</h2>
        <div className={KEY_ROW}>{children}</div>
      </Card>
    </Panel>
  );
}

/** A level won. */
export function ResultWon(props: ResultWonProps) {
  const card = useResults();
  const { t, boss, stars, hasNext, onNext, onRetry } = props;
  if (card !== 'plain') return card && <card.Won {...props} />;
  return (
    <PlainResult heading={`${boss ? t.wonBoss : t.won} ${t.starsOf(stars)}`}>
      <Button size="lg" className={KEY} onClick={onNext}>{hasNext ? t.next : t.backToMap}</Button>
      <Button size="lg" variant="quiet" className={KEY} onClick={onRetry}>{t.playAgain}</Button>
    </PlainResult>
  );
}

/** A level lost. */
export function ResultLost(props: ResultLostProps) {
  const card = useResults();
  const { t, heading, hint, more, onRetry, onExit } = props;
  if (card !== 'plain') return card && <card.Lost {...props} />;
  return (
    <PlainResult heading={`${heading} ${hint}`}>
      <Button size="lg" className={KEY} onClick={onRetry}>{t.retry}</Button>
      {more && <Button size="lg" variant="quiet" className={KEY} onClick={more.onPress}>{more.label}</Button>}
      <Button size="lg" variant="quiet" className={KEY} data-leaves="" onClick={onExit}>{t.backToMap}</Button>
    </PlainResult>
  );
}

/** An endless run over. */
export function ResultEndless(props: ResultEndlessProps) {
  const card = useResults();
  const { t, newBest, onRetry, onExit } = props;
  if (useContext(DuelTurn)) return null;
  if (card !== 'plain') return card && <card.Endless {...props} />;
  return (
    <PlainResult heading={newBest ? t.newBest : t.endlessOver}>
      <Button size="lg" className={KEY} onClick={onRetry}>{t.playAgain}</Button>
      <Button size="lg" variant="quiet" className={KEY} data-leaves="" onClick={onExit}>{t.exit}</Button>
    </PlainResult>
  );
}
