import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { motion, useReducedMotionConfig, type Transition } from 'motion/react';
import { Check, Crown, Dumbbell, Lock, NotebookText, Star, Trophy } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { BackCloses } from '../overlays/internal';
import { ChestArt, STICKER_BORDER, StarIcon } from './art';
import { INSTANT, SPRING_POP, SPRING_SOFT, TONE_FACE, TONE_KEY_SURFACE, TONE_ON_WHITE_KEY, TONE_STROKE, TONE_SURFACE, TONE_TEXT, type Tone } from './tones';

/* ---------- PathNode ---------- */

export type PathNodeKind = 'lesson' | 'chest' | 'boss' | 'bonus';
export type PathNodeState = 'locked' | 'available' | 'current' | 'completed' | 'perfect';

const NODE_SIZE: Record<Exclude<PathNodeKind, 'chest'>, string> = {
  // in rem (60 x 70 and 74 x 86 px at the browser's size), so the keys grow with the page on a very large screen (D-176)
  lesson: 'h-[3.75rem] w-[4.375rem] [&_svg]:size-8',
  bonus: 'h-[3.75rem] w-[4.375rem] [&_svg]:size-8',
  boss: 'h-[4.625rem] w-[5.375rem] [&_svg]:size-10',
};
const LOCKED_FACE = '[--face:var(--disabled)] [--face-hover:var(--disabled)] [--edge:var(--line-strong)] [--label:var(--disabled-foreground)]';
/** The words the path shows and says; Romanian by default, every one replaceable (another language). */
export interface PathLabels {
  start: string;
  open: string;
  replay: string;
  locked: string;
  lockedHint: string;
  chestDetail: string;
  /** A finished level without every star: the second key, to go for them all. */
  aim: string;
  /** The stars won on a finished level, read out („2 din 3 stele”); they are drawn in its card. */
  stars: (won: number) => string;
  /** What a screen reader hears after a node's title. */
  states: Record<PathNodeState, string>;
  /** The same of a level gone round for now, and the line in its card („Te așteaptă aici”). */
  later?: { state: string; line: string };
}
export const RO_PATH_LABELS: PathLabels = {
  start: 'Start', open: 'Deschide', replay: 'Joacă din nou', locked: 'Blocat',
  lockedHint: 'Termină nivelurile de dinainte și se deschide și acesta.', chestDetail: 'O surpriză te așteaptă', aim: 'Țintește 3 stele',
  stars: (n) => `${n} din 3 stele`,
  states: { locked: 'blocat', available: 'deschis', current: 'urmează acum', completed: 'terminat', perfect: 'terminat perfect' },
};

export interface PathNodeProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  kind?: PathNodeKind;
  state: PathNodeState;
  /** The unit's colour (available and current nodes). */
  tone?: Tone;
  /** The node's name ("Culori"); the state is added for screen readers. */
  label: string;
  /** 0..1, the ring around the current node. */
  progress?: number;
  /** A completed lesson wears a crown instead of a star. */
  crown?: boolean;
  /** How the sign arrives when the level becomes done (default `bounce`). */
  pop?: LevelPop;
  /** Pop the sign once as the node appears: the level was finished elsewhere (on the play screen) since the path was last shown. */
  justDone?: boolean;
  /** The speech-tooltip over the current node. */
  startLabel?: string;
  /** What a screen reader hears for each state (Romanian by default). */
  stateLabels?: Record<PathNodeState, string>;
  /** The child went round it for now: it stays open, with a sprout for its sign (what is not ripe yet), and this said of it. */
  later?: string;
}

/** A sprout: two leaves on a stem, one colour, as large as the star beside it. */
function Sprout() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden data-sign="sprout" className="fill-current">
      <path d="M12.2 10.6C11.6 5.6 7.6 2.6 1.9 3.1c-.5 5.4 2.8 9.4 8.3 9.6v7.7c0 1 .8 1.9 1.9 1.9s1.9-.9 1.9-1.9v-4.1c4.7.3 8.2-3 8.1-8.3-4.7-.7-8.3.9-9.9 3.6Z" />
    </svg>
  );
}

function NodeGlyph({ kind, state, crown, later }: { kind: PathNodeKind; state: PathNodeState; crown?: boolean; later?: boolean }) {
  if (later) return <Sprout />;
  // a locked level keeps its own sign, in grey (the face says it is locked; the label says it in words)
  if (kind === 'boss') return <Trophy aria-hidden className="fill-current stroke-[2.25]" />;
  if (kind === 'bonus') return <Dumbbell aria-hidden className="stroke-[3]" />;
  if (state === 'locked') return <Star aria-hidden className="fill-current stroke-[2.25]" />;
  if (state === 'perfect' || crown) return <Crown aria-hidden className="fill-current stroke-[2.25]" />;
  if (state === 'completed') return <Check aria-hidden className="stroke-[4]" />;
  return <Star aria-hidden className="fill-current stroke-[2.25]" />;
}

/** How a level's sign arrives when the level is done: `spin` (a spring from nothing with a quarter turn), `bounce` (a springy scale only) or `soft` (a short fade and grow). */
export type LevelPop = 'spin' | 'bounce' | 'soft';
const LEVEL_POP: Record<LevelPop, { from: { scale: number; rotate?: number; opacity?: number }; transition: Transition }> = {
  spin: { from: { scale: 0, rotate: -40 }, transition: { ...SPRING_POP, delay: 0.1 } },
  bounce: { from: { scale: 0.3 }, transition: { type: 'spring', stiffness: 600, damping: 15, delay: 0.1 } },
  soft: { from: { scale: 0.7, opacity: 0 }, transition: { duration: 0.28, ease: 'easeOut', delay: 0.05 } },
};

/**
 * The node's sign, which pops in when the level becomes done (completed or perfect) while the path is on screen: the
 * moment a child finishes it. Still on first paint and under reduced motion.
 */
function GlyphPop({ state, pop: style, onMount = false, children }: { state: PathNodeState; pop: LevelPop; /** Pop once as it appears (a level finished elsewhere). */ onMount?: boolean; children: React.ReactNode }) {
  const reduce = useReducedMotionConfig();
  // count the times the level turns done while shown (the "previous props" pattern: no effect, no ref read in render);
  // a level finished on the play screen starts at one, so it pops as the path appears
  const [prev, setPrev] = React.useState(state);
  const [pops, setPops] = React.useState(onMount ? 1 : 0);
  if (prev !== state) {
    setPrev(state);
    if (state === 'completed' || state === 'perfect') setPops((n) => n + 1);
  }
  const pop = pops > 0 && !reduce;
  const look = LEVEL_POP[style];
  return (
    <motion.span
      key={pops}
      className="relative grid place-items-center"
      initial={pop ? look.from : false}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      // on the path's arrival, a beat later than a pop in place, so the child sees it once the page is there
      transition={pop ? { ...look.transition, delay: pops === 1 && onMount ? 0.45 : (look.transition.delay ?? 0) } : INSTANT}
    >
      {children}
    </motion.span>
  );
}

/**
 * A level on the learning path: a round 3D key. Locked is grey with a lock; available wears the unit colour; current
 * stands in a grey ring that breathes, its arc of progress in its colour, under a nodding START bubble; completed keeps the
 * unit colour with a check, perfect is gold with a crown, both with two still bands of light across the face. Chest, boss (bigger, a trophy) and bonus (purple, a dumbbell) nodes share the same states.
 */
export const PathNode = React.forwardRef<HTMLButtonElement, PathNodeProps>(function PathNode(
  { kind = 'lesson', state, tone = 'brand', label, progress = 0, crown, pop = 'bounce', justDone = false, startLabel = 'Start', stateLabels = RO_PATH_LABELS.states, later, className, ...props },
  ref,
) {
  // the app's motion setting (an app's MotionConfig) as well as the system's
  const reduce = useReducedMotionConfig();
  const current = state === 'current';
  const done = state === 'completed' || state === 'perfect';
  const aria = `${label}, ${later ?? stateLabels[state]}`;

  let node: React.ReactNode;
  if (kind === 'chest') {
    node = (
      <button
        ref={ref}
        type="button"
        aria-label={aria}
        data-slot="path-node"
        data-node-state={state}
        className={cn('relative grid place-items-center rounded-2xl transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5', className)}
        {...props}
      >
        <ChestArt size={84} state={done ? 'open' : state === 'locked' ? 'closed' : 'ready'} muted={state === 'locked'} />
      </button>
    );
  } else {
    const face = state === 'locked' ? LOCKED_FACE : state === 'perfect' ? 'face-gold' : kind === 'bonus' ? 'face-super' : TONE_FACE[tone];
    node = (
      <button
        ref={ref}
        type="button"
        aria-label={aria}
        data-slot="path-node"
        data-node-state={state}
        className={cn('pressable relative grid place-items-center rounded-[50%] [--depth:8px]', face, NODE_SIZE[kind], className)}
        {...props}
      >
        {/* a level still to play: a small gloss on the face's upper left; a level done: two still bands of light across it */}
        {state !== 'locked' && !done && <span aria-hidden className="pointer-events-none absolute left-[18%] top-[14%] h-[22%] w-[34%] -rotate-12 rounded-[50%] bg-white/35" />}
        {done && (
          <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
            <span className="absolute -inset-y-2 left-[16%] w-[22%] -skew-x-[28deg] bg-white/25" />
            <span className="absolute -inset-y-2 left-[46%] w-[9%] -skew-x-[28deg] bg-white/25" />
          </span>
        )}
        <GlyphPop state={state} pop={pop} onMount={justDone && (state === 'completed' || state === 'perfect')}>
          <NodeGlyph kind={kind} state={state} crown={crown} later={later !== undefined} />
        </GlyphPop>
      </button>
    );
  }

  if (!current) return node;
  const ring = kind === 'boss' ? 118 : kind === 'chest' ? 112 : 102;
  const r = (ring - 10) / 2;
  return (
    // The level to play next stands still under the finger (D-180: it bounced, so a child aimed at a moving key); its
    // ring breathes and its START bubble nods instead. Both are still with motion off.
    <div className="relative grid place-items-center" style={{ width: ring, height: ring }}>
      {/* (the breath is on a box round the ring, not on its <svg>: an animated svg element is not handed to the
          compositor, so it cost a style pass on every frame) */}
      {kind !== 'chest' && (
        <span aria-hidden className={cn('absolute inset-0', !reduce && 'animate-breathe')}>
          <svg viewBox={`0 0 ${ring} ${ring}`} className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx={ring / 2} cy={ring / 2} r={r} fill="none" strokeWidth="10" className="stroke-track" />
            <motion.circle cx={ring / 2} cy={ring / 2} r={r} fill="none" strokeWidth="10" strokeLinecap="round" className={TONE_STROKE[tone]}
              initial={false} animate={{ pathLength: Math.max(0.001, Math.min(1, progress)), opacity: progress > 0 ? 1 : 0 }} transition={reduce ? INSTANT : SPRING_SOFT} />
          </svg>
        </span>
      )}
      <span
        aria-hidden
        className={cn('absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-border bg-card px-3 py-1.5 text-h3 font-black uppercase tracking-[0.04em]', TONE_TEXT[tone], !reduce && 'animate-nod')}
      >
        {startLabel}
        <span className="absolute left-1/2 top-full size-3 -translate-x-1/2 -translate-y-[5px] rotate-45 border-b-2 border-r-2 border-border bg-card" />
      </span>
      {node}
    </div>
  );
});

/* ---------- UnitBanner ---------- */

export interface UnitBannerProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  tone?: Tone;
  onGuidebook?: () => void;
  guidebookLabel?: string;
  /**
   * The pinned header of a page with several units (Duolingo's): smaller, its title not a heading (each unit names
   * itself on the path, `header="divider"`), and `leading` at its left end, before both lines of words (a way back).
   */
  compact?: boolean;
  leading?: React.ReactNode;
  /** A second key beside the guidebook's (`unitBannerKey(tone)` is their look), before it. */
  trailing?: React.ReactNode;
  /** In the level keys' own bright colour (white text below AA there, as on the keys), so the header matches them. */
  bright?: boolean;
}

/** The look of a key on the unit's header (the guidebook's, and one put beside it). */
export const unitBannerKey = (tone: Tone) => cn(
  'inline-flex h-12 shrink-0 items-center gap-2 rounded-lg border-2 slab-key px-4 max-sm:px-3 max-[19rem]:px-1.5 text-button font-extrabold uppercase tracking-[0.06em] [&_svg]:size-6 [&_svg]:-translate-y-[0.055em]',
  tone === 'gold' ? '[--rim:--alpha(var(--color-gold-800)/30%)] hover:bg-white/25' : '[--rim:rgb(0_0_0/0.2)] hover:bg-black/10',
);

/**
 * The unit's header on the path: a coloured slab with the section and unit (on a darker chip), the title and a guidebook
 * key. On a phone its padding, its gaps and the key (a sign alone there) are tighter, so the words get the room: on a
 * 320 px phone „ȘARPELE · UNITATEA 1” was cut to „ȘARPELE · UNI…” (D-176).
 */
export function UnitBanner({ eyebrow, title, tone = 'brand', onGuidebook, guidebookLabel = 'Ghid', compact = false, leading, trailing, bright = false, className, ...props }: UnitBannerProps) {
  const Title = compact ? 'p' : 'h2';
  return (
    <header data-slot="unit-banner" data-bright-surface={bright ? '' : undefined}
      className={cn('mb-1 flex items-center justify-between gap-4 max-sm:gap-2 max-[19rem]:gap-1', compact ? 'rounded-3xl p-4 max-sm:px-3 max-[19rem]:px-1.5' : 'rounded-2xl px-5 py-4 max-sm:px-4', bright ? TONE_KEY_SURFACE[tone] : TONE_SURFACE[tone], className)} {...props}>
      {/* the way back (or any `leading`) stands before the words, beside both lines */}
      <div className="flex min-w-0 items-center gap-3 max-sm:gap-2.5 max-[19rem]:gap-1">
        {leading}
        <div className="grid min-w-0 justify-items-start gap-0.5">
          {/* on the keys' bright colour the eyebrow is plain light words (as Duolingo's); elsewhere it sits on a darker chip */}
          <p className={cn('max-w-full truncate text-caption font-extrabold uppercase tracking-[0.08em] max-sm:line-clamp-2 max-sm:leading-tight max-sm:tracking-[0.02em] max-sm:whitespace-normal max-[19rem]:line-clamp-none max-[19rem]:text-[length:min(0.5rem,3.8vw)] max-[19rem]:[overflow-wrap:anywhere]',
            bright ? 'opacity-80' : cn('rounded-full px-2.5 py-0.5', tone === 'gold' ? 'bg-white/45' : 'bg-black/25'))}>{eyebrow}</p>
          <Title className={cn('max-w-full font-black text-current', compact ? 'truncate text-h3 max-sm:line-clamp-2 max-sm:leading-tight max-sm:whitespace-normal max-[359px]:text-body max-[19rem]:line-clamp-none max-[19rem]:text-[0.625rem]' : 'truncate text-h2')}>{title}</Title>
        </div>
      </div>
      {trailing}
      {onGuidebook && (
        <button
          type="button"
          onClick={onGuidebook}
          className={unitBannerKey(tone)}
        >
          <NotebookText aria-hidden />
          <span className="max-sm:sr-only">{guidebookLabel}</span>
        </button>
      )}
    </header>
  );
}

/* ---------- LessonPopover ---------- */

export interface LessonPopoverProps {
  title: React.ReactNode;
  /** "Nivelul 3 din 5". */
  detail?: React.ReactNode;
  tone?: Tone;
  state: PathNodeState;
  kind?: PathNodeKind;
  /** The stars won on it (0 to 3): a finished level's card shows them, so a child who cannot read sees what is left to win. */
  stars?: number;
  onStart?: () => void;
  startLabel?: string;
  labels?: PathLabels;
  /** One more key under Start, quieter than it (the way round a level that will not be won yet). */
  more?: { label: string; onPress(): void };
}

/**
 * What the card under a level says (Duolingo's): in the unit's bright colour, the title, a line under it („Nivelul 3 din
 * 5”), and a white key (Start, or Joacă din nou on a level done); a level done without every star adds a gold key to go
 * for them. A locked level: a plain card with a word on how it opens. A perfect level's card is gold.
 */
export function LessonPopover({ title, detail, tone = 'brand', state, kind = 'lesson', stars, onStart, startLabel, labels = RO_PATH_LABELS, more }: LessonPopoverProps) {
  const locked = state === 'locked';
  const done = state === 'completed' || state === 'perfect';
  const surface: Tone = state === 'perfect' ? 'gold' : tone;
  const action = startLabel ?? (kind === 'chest' ? labels.open : done ? labels.replay : labels.start);
  return (
    // never wider than the screen leaves beside the path's 12 px collision padding (it overflowed a 320 px phone), and
    // tighter on a phone held sideways, so it fits the band between a pinned header and the tab bar (D-176)
    <div data-bright-surface={locked ? undefined : ''} className={cn('grid w-[min(20rem,calc(100vw-1.5rem))] grid-cols-[minmax(0,1fr)] gap-4 rounded-2xl p-5 max-[19rem]:p-3 [@media(max-height:520px)_and_(orientation:landscape)]:gap-3 [@media(max-height:520px)_and_(orientation:landscape)]:p-4', locked ? 'slab-border bg-card text-foreground' : POP_SURFACE[surface])}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-1">
        <div className="flex items-start justify-between gap-3 max-[19rem]:flex-wrap">
          <p className={cn('min-w-0 text-h3 font-black', locked ? 'text-heading' : 'text-current')}>{title}</p>
          {done && stars !== undefined && (
            // (a star not won yet is a hollow in the card's own colour: the grey one was lost on the bright cards)
            <span data-slot="level-stars" className={cn('flex shrink-0 gap-0.5 [--track:rgb(0_0_0/0.2)] [&_svg]:size-6', STICKER_BORDER)}>
              {[1, 2, 3].map((n) => <StarIcon key={n} aria-hidden empty={n > stars} />)}
              <span className="sr-only">{labels.stars(stars)}</span>
            </span>
          )}
        </div>
        <p className={cn('text-body', locked ? 'text-small text-muted-foreground' : 'opacity-90')}>{locked ? labels.lockedHint : detail}</p>
      </div>
      {locked ? (
        <Button disabled block leading={<Lock aria-hidden />}>{labels.locked}</Button>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <button type="button" onClick={onStart} className={cn('pressable inline-flex h-12 max-[19rem]:h-auto max-[19rem]:min-h-12 w-full items-center justify-center rounded-xl text-button font-extrabold uppercase tracking-[0.06em]', TONE_ON_WHITE_KEY[surface])}>
            {action}
          </button>
          {state === 'completed' && kind !== 'chest' && <Button variant="gold" block onClick={onStart}>{labels.aim}</Button>}
          {more && (
            <button type="button" data-more="" onClick={more.onPress} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl px-3 py-2 text-body font-extrabold text-current underline decoration-2 underline-offset-4 transition-colors duration-150 hover:bg-black/10 active:bg-black/20">
              {more.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- LearningPath ---------- */

export interface PathItem {
  id: string;
  kind?: PathNodeKind;
  state: PathNodeState;
  title: string;
  crown?: boolean;
  /** The stars won on a finished level (0 to 3), shown in its card. */
  stars?: number;
  /** 0..1 for the current node's ring. */
  progress?: number;
  /** The level became done since the path was last shown: its sign pops in once, as the path appears. */
  justDone?: boolean;
  /** The child went round it for now (`PathLabels.later` says so); it is open still. */
  later?: boolean;
  /** One more key in its card, under Start. */
  more?: { label: string; onPress(): void };
}
export interface LearningPathProps extends React.HTMLAttributes<HTMLDivElement> {
  unit: { eyebrow: React.ReactNode; title: React.ReactNode; tone?: Tone };
  items: PathItem[];
  onStart?: (id: string) => void;
  onGuidebook?: () => void;
  /** Writes the popover's detail line. */
  levelText?: (index: number, total: number) => React.ReactNode;
  /** The path's words in another language (Romanian by default). */
  labels?: PathLabels;
  /**
   * Classes for the unit banner: a page that scrolls through several units makes it sticky (`sticky top-4 z-10`), so
   * the unit in view stays named over its levels, as Duolingo's does; the next unit's banner pushes it away.
   */
  bannerClassName?: string;
  /**
   * `banner` (the default): the unit's coloured banner over its levels. `divider`: its name between two lines, for a page
   * that pins one header showing the unit in view (Duolingo's).
   */
  header?: 'banner' | 'divider';
  /** Joins the levels with a soft track behind them (the landing's picture of a path), measured from where they really are. */
  trail?: boolean;
  /**
   * How tall the header a page pins over the path is (px): a level's card keeps clear of it, so on a short screen (a
   * phone held sideways) it opens where it is seen whole instead of under the header (D-176).
   */
  pinnedTop?: number;
  /** How tall whatever a page pins under the path is (px; a phone's tab bar): a level's card keeps clear of it too. */
  pinnedBottom?: number;
}

/**
 * Where a level's card fits neither under its level nor over it (a small phone, or one held sideways), its START key lay
 * under the tab bar or off the screen, and a child had to guess to scroll. The page glides just enough to show it whole:
 * the card counts first, then as much of its level as there is room for.
 */
function showWhole(card: HTMLElement, top: number, bottom: number, still: boolean) {
  const r = card.getBoundingClientRect();
  if (!r.height) return;
  const under = r.bottom - (window.innerHeight - bottom);
  const over = r.top - top;
  const by = under > 0 ? Math.min(under, over) : Math.min(over, 0);
  if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: still ? 'auto' : 'smooth' });
}

/** An S-shaped stretch of track from one level's middle to the next. */
const stretch = (a: { x: number; y: number }, z: { x: number; y: number }) => {
  const h = (z.y - a.y) * 0.55;
  return `M${a.x} ${a.y} C${a.x} ${a.y + h} ${z.x} ${z.y - h} ${z.x} ${z.y}`;
};

/** The track behind a path's levels: one stretch between each two, redrawn whenever the list changes size. */
function PathTrail({ list, count }: { list: React.RefObject<HTMLOListElement | null>; count: number }) {
  const [centres, setCentres] = React.useState<Array<{ x: number; y: number }>>([]);
  React.useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const o = el.getBoundingClientRect();
      setCentres([...el.querySelectorAll('[data-path-id] [data-slot=path-node]')].map((n) => {
        const r = n.getBoundingClientRect();
        return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top };
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [list, count]);
  return (
    <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible">
      {centres.slice(1).map((z, i) => <path key={i} d={stretch(centres[i]!, z)} fill="none" strokeWidth="14" strokeLinecap="round" className="stroke-track" />)}
    </svg>
  );
}

/** The level card's colour (D-128): the unit's bright colour, as its keys and header (the owner's choice over AA, `data-bright-surface`). */
const POP_SURFACE: Record<Tone, string> = {
  brand: 'bg-brand-500 text-white', green: 'bg-green-500 text-white', blue: 'bg-blue-500 text-white',
  gold: 'bg-gold-500 text-gold-800', purple: 'bg-purple-500 text-white', streak: 'bg-orange-500 text-white',
};
const ARROW: Record<Tone, string> = { brand: 'fill-brand-500', green: 'fill-green-500', blue: 'fill-blue-500', gold: 'fill-gold-500', purple: 'fill-purple-500', streak: 'fill-orange-500' };
/** How far each level stands from the middle, in px at the browser's own size (applied in rem, D-176); never so far that
 *  it leaves the screen (large text on a phone put the outer levels past its edges). */
const ZIGZAG = [0, 44, 70, 44, 0, -44, -70, -44];
const aside = (px: number) => (px === 0 ? '0' : `calc(${Math.sign(px)} * min(${Math.abs(px) / 16}rem, max(0px, 50vw - 3.25rem)))`);

/**
 * The learning path: the unit banner, then a zig-zag column of nodes. Tapping a node opens its popover (title,
 * "Nivelul 3 din 5", START); the current node's ring breathes under its START bubble.
 */
export function LearningPath({ unit, items, onStart, onGuidebook, levelText = (i, n) => `Nivelul ${i} din ${n}`, labels = RO_PATH_LABELS, bannerClassName, header = 'banner', trail = false, pinnedTop = 0, pinnedBottom = 0, className, ...props }: LearningPathProps) {
  const tone = unit.tone ?? 'brand';
  const list = React.useRef<HTMLOListElement>(null);
  const [open, setOpen] = React.useState<string | null>(null);
  const card = React.useRef<HTMLDivElement>(null);
  const still = !!useReducedMotionConfig();
  React.useEffect(() => {
    if (!open) return;
    const show = () => { if (card.current) showWhole(card.current, 12 + pinnedTop, 12 + pinnedBottom, still); };
    // once it has been placed beside its level (the popper measures it over the first frames)
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(show);
    });
    // and again if what stands over the path grows or shrinks under an open card (a part that arrives late pushed it off)
    let tall = document.body.offsetHeight;
    const grown = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      if (document.body.offsetHeight === tall) return;
      tall = document.body.offsetHeight;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(show);
    });
    grown?.observe(document.body);
    return () => { grown?.disconnect(); cancelAnimationFrame(frame); };
    // as a card opens, not when the page's measures change under an open one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const lessons = items.filter((it) => (it.kind ?? 'lesson') !== 'chest');
  return (
    <div data-slot="learning-path" className={cn('grid gap-6', className)} {...props}>
      {header === 'divider' ? (
        <h2 data-slot="unit-divider" className="flex items-center gap-4 text-body font-extrabold text-muted-foreground">
          <span aria-hidden className="h-0.5 flex-1 rounded-full bg-border" />
          <span className="text-center">{unit.title}</span>
          <span aria-hidden className="h-0.5 flex-1 rounded-full bg-border" />
        </h2>
      ) : (
        <UnitBanner eyebrow={unit.eyebrow} title={unit.title} tone={tone} onGuidebook={onGuidebook} className={bannerClassName} />
      )}
      <div className="relative isolate">
      <ol ref={list} className="grid justify-items-center gap-5 pb-6">
        {items.map((it, i) => {
          const kind = it.kind ?? 'lesson';
          const index = lessons.indexOf(it) + 1;
          return (
            <li key={it.id} data-path-id={it.id} className={cn('grid place-items-center', it.state === 'current' && 'mt-12')} style={{ translate: `${aside(ZIGZAG[i % ZIGZAG.length] ?? 0)} 0` }}>
              <PopoverPrimitive.Root open={open === it.id} onOpenChange={(o) => setOpen(o ? it.id : null)}>
                <PopoverPrimitive.Trigger asChild>
                  <PathNode kind={kind} state={it.state} tone={tone} label={it.title} crown={it.crown} progress={it.progress} justDone={it.justDone}
                    startLabel={kind === 'chest' ? labels.open : labels.start} stateLabels={labels.states} later={it.later ? labels.later?.state ?? labels.states[it.state] : undefined} />
                </PopoverPrimitive.Trigger>
                <PopoverPrimitive.Portal>
                  <PopoverPrimitive.Content
                    ref={card}
                    data-slot="level-card"
                    side="bottom"
                    sideOffset={10}
                    // a unit's first level always opens downwards, whatever room there is (the page glides, showWhole): over
                    // it lies the unit's header, which covered the card's words on a laptop before the page was scrolled
                    collisionPadding={{ top: 12 + pinnedTop, right: 12, bottom: i === 0 ? -9999 : 12 + pinnedBottom, left: 12 }}
                    // over the path, under whatever a page pins over it (a pinned header, a tab bar: z-20 and up): the
                    // card belongs to its level and scrolls away under them with it (D-161; it lay over everything)
                    className="z-10 outline-none data-[state=open]:animate-float-in data-[state=closed]:animate-float-out"
                    onOpenAutoFocus={(e) => {
                      // focus the card itself, not its START key (no focus ring on a key nobody pressed yet)
                      e.preventDefault();
                      if (e.target instanceof HTMLElement) e.target.focus();
                    }}
                    tabIndex={-1}
                    aria-label={it.title}
                  >
                    <BackCloses />
                    <LessonPopover
                      title={it.title}
                      detail={kind === 'chest' ? labels.chestDetail : (it.later && labels.later?.line) || levelText(index, lessons.length)}
                      tone={tone}
                      state={it.state}
                      kind={kind}
                      stars={it.stars}
                      labels={labels}
                      more={it.more && { ...it.more, onPress: () => { setOpen(null); it.more!.onPress(); } }}
                      onStart={() => { setOpen(null); onStart?.(it.id); }}
                    />
                    <PopoverPrimitive.Arrow width={22} height={11} className={it.state === 'locked' ? 'fill-card-edge' : ARROW[it.state === 'perfect' ? 'gold' : tone]} />
                  </PopoverPrimitive.Content>
                </PopoverPrimitive.Portal>
              </PopoverPrimitive.Root>
            </li>
          );
        })}
      </ol>
      {/* after the list in the tree (its ref is set by the time the track measures it), behind it on the screen */}
      {trail && <PathTrail list={list} count={items.length} />}
      </div>
    </div>
  );
}
