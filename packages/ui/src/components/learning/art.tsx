import * as React from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';
import { INSTANT } from './tones';

/*
 * The learning components' small art (D-125): flat two-tone stat icons, the treasure chest and the achievement badge,
 * drawn in SVG from palette fills. Art keeps its colours in both themes (it is an object, not a surface); each piece has
 * a darker rim so it holds up on the night surfaces too.
 */

type IconProps = React.SVGProps<SVGSVGElement> & { title?: string };
/**
 * A sign's viewBox, cut round what it paints (left, top, right, bottom on the 24 × 24 grid, the lip and the rounding
 * stroke included): the larger side fills nine tenths of the box and the drawing stands in its middle, so signs in a row
 * are of one size and on one line. As they fell on the grid they filled 79 to 93 % of it (D-268; signs.test.tsx measures them).
 */
export function signBox(left: number, top: number, right: number, bottom: number): string {
  const side = Math.max(right - left, bottom - top) / 0.9;
  return [(left + right - side) / 2, (top + bottom - side) / 2, side, side].map((n) => +n.toFixed(2)).join(' ');
}
function Svg({ title, className, children, ...props }: IconProps) {
  return (
    <svg aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} className={cn('size-6 shrink-0 overflow-visible', className)} {...props}>
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

/*
 * Every small icon is one sticker (D-128, icons v2; flatter and rounder in D-131), drawn on the same 24 × 24 grid in
 * the same recipe so they read as one family, and as the cast's family: three flat tones. The shape in a darker shade
 * nudged down (its lip, so it stands off the page), the face in its colour with its corners rounded by a stroke of the
 * same colour, then one or two lighter accents in the icon's own hue. No white gloss, no gradients, no outlines. A
 * white border goes round the whole sticker only where a parent asks for it (a key, a coloured band).
 */
/** The rounding stroke on the face and the lip: every corner comes out as a 1 px radius on the 24 px grid. */
const SOFT = 2;
/*
 * Three knobs, as CSS variables, so a parent decides and the runbook's tuning panel can try values live:
 * --sticker-border (the white border's stroke; 0, no border, unless a parent turns it on with `STICKER_BORDER`),
 * --sticker-lip (how far the darker lip sits below, 1) and --sticker-gloss (the light accents' opacity: 1, solid).
 * The owner chose: no border in most places; a border where the icon sits on a key or a coloured band (the stat
 * counters, the counters' cards, the chips after a game), 4.2 wide.
 */
const BORDER_STYLE: React.CSSProperties = { strokeWidth: 'calc(var(--sticker-border, 0) * 1px)', opacity: 'min(var(--sticker-border, 0), 1)' };
/** Turns the white border on for the stickers inside (a class for their parent). */
export const STICKER_BORDER = '[--sticker-border:4.2]';
const LIP_STYLE: React.CSSProperties = { transform: 'translateY(calc(var(--sticker-lip, 1) * 1px))' };
/** The class for a sticker's small light accent, so `--sticker-gloss` can soften or hide it. */
export const GLOSS = '[opacity:var(--sticker-gloss,1)]';

export interface StickerProps {
  /** The silhouette, a path on the 24 × 24 grid. */
  d: string;
  /** The lip's fill and stroke classes, e.g. `fill-orange-700 stroke-orange-700`. */
  edge: string;
  /** The face's fill and stroke classes. */
  face: string;
  /** Moves the whole sticker (border, lip and face), e.g. `translate(0 4)`. */
  transform?: string;
  /** Draw its own white border (default). Off for pieces that join others under one `StickerBorder`. */
  border?: boolean;
  /** The facet and the highlight, drawn over the face. */
  children?: React.ReactNode;
}

/** One sticker: border, lip, face and its details. Compose several in one `<svg viewBox="0 0 24 24">`. */
export function Sticker({ d, edge, face, transform, border = true, children }: StickerProps) {
  return (
    <g transform={transform}>
      {border && <StickerBorder d={[d]} />}
      <path d={d} style={LIP_STYLE} className={edge} strokeWidth={SOFT} strokeLinejoin="round" />
      <path d={d} className={face} strokeWidth={SOFT} strokeLinejoin="round" />
      {children}
    </g>
  );
}

/** One white border round several pieces that join (a trophy's cup, stem and base): draw it first, then the pieces with `border={false}`. */
export function StickerBorder({ d }: { d: string[] }) {
  return (
    <g fill="#fff" stroke="#fff" style={BORDER_STYLE} strokeLinejoin="round" strokeLinecap="round">
      {d.map((p) => <path key={p} d={p} />)}
      {d.map((p) => <path key={`${p}-lip`} d={p} style={LIP_STYLE} />)}
    </g>
  );
}

/** A circle as a path, for stickers that are round. */
export const circlePath = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const FLAME = 'M12.6 2.2c3.6 2.6 7.2 6.4 7.2 11 0 4.4-3.4 7.4-7.8 7.4S4.2 17.6 4.2 13.6c0-2.6 1.3-4.6 2.9-5.9.4 1.6 1.2 2.6 2.3 3-.2-3.4.9-6.3 3.2-8.5Z';
const GEM = 'M7 3.6h10l4.4 5.5L12 20.4 2.6 9.1Z';
const HEART = 'M12 20.4c-.4 0-9-5-9-11.2C3 6 5.3 3.6 8.2 3.6c1.7 0 3 .9 3.8 2.2.8-1.3 2.1-2.2 3.8-2.2 2.9 0 5.2 2.4 5.2 5.6 0 6.2-8.6 11.2-9 11.2Z';
/** A ribbon bookmark with a notched tail (its corners rounded by the sticker's stroke). */
const BOOKMARK = 'M6.6 2.6h10.8c.9 0 1.6.7 1.6 1.6v16.2c0 .8-.9 1.2-1.5.7L12 16.9l-5.5 4.2c-.6.5-1.5.1-1.5-.7V4.2c0-.9.7-1.6 1.6-1.6Z';
const BOLT = 'M14.2 2.2 5 13.2h5.8l-1.6 8.4L19 10.4h-6Z';
const STAR = 'M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2-4.6-4.4 6.3-.9Z';

/** A flame: the streak (days played). An orange drop with a yellow heart and one lighter lick. */
export function FlameIcon(props: IconProps) {
  return (
    <Svg viewBox={signBox(3.2, 1.2, 20.8, 22.6)} {...props}>
      <Sticker d={FLAME} edge="fill-orange-700 stroke-orange-700" face="fill-orange-500 stroke-orange-500">
        <path className="fill-yellow-300" d="M12.2 20.4c-2.3 0-4-1.5-4-3.6 0-2.2 1.9-3.4 3.2-5.2 1.6 1.8 4.6 3 4.6 5.4 0 2-1.7 3.4-3.8 3.4Z" />
        <ellipse className={cn("fill-orange-300", GLOSS)} cx="7.3" cy="13.4" rx="1.05" ry="1.9" transform="rotate(18 7.3 13.4)" />
      </Sticker>
    </Svg>
  );
}
/** A cut gem: the currency. A light crown over a blue body with one deeper facet. */
export function GemIcon(props: IconProps) {
  return (
    <Svg viewBox={signBox(1.6, 2.6, 22.4, 22.4)} {...props}>
      <Sticker d={GEM} edge="fill-blue-800 stroke-blue-800" face="fill-blue-500 stroke-blue-500">
        <path className="fill-blue-300" d="M7 3.6h10l4.4 5.5H2.6Z" />
        <path className="fill-blue-600" d="M8.2 9.1h7.6L12 20.4Z" />
        <path className={cn("fill-blue-100 stroke-blue-100", GLOSS)} strokeWidth="0.8" strokeLinejoin="round" d="M8.3 5h2.3L9.4 7.4H6.8Z" />
      </Sticker>
    </Svg>
  );
}
/**
 * A bookmark: a game kept among the child's favourites (D-168). Purple, the one colour the counters leave free (red is
 * the hearts, gold the stars and XP, blue the gems, orange the streak), with a small star on it; a parent shows it grey
 * (`grayscale`) when the game is not one of them. Not a heart: hearts are the shields that keep a level going.
 */
export function BookmarkIcon(props: IconProps) {
  return (
    <Svg viewBox={signBox(4, 1.6, 20, 23.32)} {...props}>
      <Sticker d={BOOKMARK} edge="fill-purple-700 stroke-purple-700" face="fill-purple-500 stroke-purple-500">
        <path className="fill-purple-100 stroke-purple-100" strokeWidth="0.8" strokeLinejoin="round" d="M12 5.6l1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z" />
      </Sticker>
    </Svg>
  );
}
/** A heart: a shield (a bonus that protects, never a life that ends play). */
export function HeartIcon(props: IconProps) {
  return (
    <Svg viewBox={signBox(2, 2.6, 22, 22.4)} {...props}>
      <Sticker d={HEART} edge="fill-red-700 stroke-red-700" face="fill-red-500 stroke-red-500">
        <ellipse className={cn("fill-red-200", GLOSS)} cx="7.7" cy="8" rx="1.5" ry="2.3" transform="rotate(38 7.7 8)" />
      </Sticker>
    </Svg>
  );
}
/** A bolt: experience points. */
export function BoltIcon(props: IconProps) {
  return (
    <Svg viewBox={signBox(4, 1.2, 20, 23.6)} {...props}>
      <Sticker d={BOLT} edge="fill-gold-700 stroke-gold-700" face="fill-gold-500 stroke-gold-500">
        <path className="fill-yellow-300" d="M12.9 4.8 7.6 11.4h3.4Z" />
      </Sticker>
    </Svg>
  );
}
/** A rounded star: stars earned. `empty` draws the slot of a star not earned yet (flat grey, no border). */
export function StarIcon({ empty = false, ...props }: IconProps & { empty?: boolean }) {
  return (
    <Svg viewBox={signBox(1.8, 1.7, 22.2, 22.1)} {...props}>
      {empty ? (
        <path className="fill-track stroke-track" strokeWidth="2.2" strokeLinejoin="round" d={STAR} />
      ) : (
        <g>
          <g fill="#fff" stroke="#fff" style={{ strokeWidth: 'calc(var(--sticker-border, 0) * 1.19px)', opacity: 'min(var(--sticker-border, 0), 1)' }} strokeLinejoin="round">
            <path d={STAR} />
            <path d={STAR} style={LIP_STYLE} />
          </g>
          <path d={STAR} style={LIP_STYLE} className="fill-gold-700 stroke-gold-700" strokeWidth="2.2" strokeLinejoin="round" />
          <path d={STAR} className="fill-gold-500 stroke-gold-500" strokeWidth="2.2" strokeLinejoin="round" />
          <path className="fill-yellow-300" d="M12 5.4l1.6 3.4-3.1.5Z" />
        </g>
      )}
    </Svg>
  );
}

/* ---------- the chest ---------- */

export type ChestState = 'closed' | 'ready' | 'opening' | 'open';

const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const d = i % 2 ? 24 : 32;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d - 6, s: i % 2 ? 0.8 : 1.15 };
});
const SPARK = 'M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2Z';

export interface ChestArtProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref'> {
  state?: ChestState;
  /** Width and height in px. */
  size?: number;
  /** Greyed out: a chest further along the path. */
  muted?: boolean;
  /**
   * Draw the box tight round the chest (no room kept for its rays), for an icon beside other things, as at the end of
   * a bar: `size` is then its width. Rays and an open lid still show, outside the box.
   */
  fit?: boolean;
}

/** The chest's flat colours (product owner: more colourful): warm orange wood, a lighter lid, the lip below, gold bands, a blue lock with its own lip. */
const CHEST = { wood: '#E5873C', lid: '#F4A45A', edge: '#B5602A', strap: '#FFC800', lock: '#1CB0F6', lockEdge: '#1590CC', key: '#0B3B5C', inside: '#5E3414', under: '#C46E2E', gold: '#FFC800', goldEdge: '#E0A600' };
const CHEST_LID = 'M8 32V23a11 11 0 0 1 11-11h26a11 11 0 0 1 11 11v9Z';
/** The chest's white border, in its 64-unit box: the stat icons' border knob scaled to the chest's grid. */
const CHEST_BORDER: React.CSSProperties = { strokeWidth: 'calc(var(--sticker-border, 0) * 1.3px)', opacity: 'min(var(--sticker-border, 0), 1)' };

/**
 * The games' own sign: a small game controller in the chest's and the shields' flat recipe (a darker lip, a lighter band
 * above, a cross and two buttons), so the signs of the tabs are one set. Its box is cut to its ink: `size` is its width.
 */
export function GamepadArt({ size = 64, className, ...props }: React.SVGAttributes<SVGSVGElement> & { size?: number }) {
  const body = 'M13.500 3h21C41 3 44.500 9 46 19c1.200 8-1 12.500-5.200 12.500-3.800 0-5.800-3.200-8.300-7h-17c-2.500 3.800-4.500 7-8.300 7C3 31.500.8 27 2 19 3.500 9 7 3 13.500 3Z';
  return (
    <svg viewBox="1.500 2.800 45 32.200" width={size} height={Math.round((size * 32.2) / 45)} aria-hidden data-slot="gamepad-art" className={cn('shrink-0 overflow-visible', className)} {...props}>
      <path d={body} transform="translate(0 3.500)" fill="var(--color-green-700)" />
      <path d={body} fill="var(--color-green-500)" />
      <path d="M13.500 6.200h21" fill="none" stroke="var(--color-green-300)" strokeWidth={2.600} strokeLinecap="round" />
      <path d="M14.500 11.500v9M10 16h9" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" />
      <circle cx="30.500" cy="18.800" r="3" fill="var(--color-gold-500)" /><circle cx="36.300" cy="13.400" r="3" fill="var(--color-gold-500)" />
    </svg>
  );
}

/**
 * The treasure chest, in the icons' sticker recipe (D-128 icons v2): a white border round it, the body with a darker
 * lip, a lighter lid, gold bands, a blue lock with its lip and keyhole, one highlight. It stands still (product owner: no
 * halo, no wiggle). Open, the lid tips straight back (its darker underside showing) over a heap of gold; `opening` lifts
 * it there with a bounce in a burst of sparkles.
 */
export function ChestArt({ state = 'closed', size = 64, muted = false, fit = false, className, ...props }: ChestArtProps) {
  const reduce = useReducedMotionConfig();
  const lifted = state === 'open' || state === 'opening';
  // open, the lid tips straight back (seen from the front it is shorter, its darker underside towards us): no crooked lid
  const lid = lifted ? { y: -11, scaleY: 0.7 } : { y: 0, scaleY: 1 };
  const lidTransition = reduce ? INSTANT : state === 'opening'
    ? { duration: 0.7, times: [0, 0.35, 0.7, 1], ease: 'easeOut' as const }
    : { type: 'spring' as const, stiffness: 300, damping: 18 };
  const lidAnimate = state === 'opening' && !reduce ? { y: [0, -17, -9, -11], scaleY: [1, 0.86, 0.68, 0.7] } : lid;
  // the lid and its border move together; the border is drawn first so it never cuts across the body
  const lidMotion = { initial: false as const, animate: lidAnimate, transition: lidTransition, style: { originX: '50%', originY: '100%' } };
  return (
    <svg
      viewBox={fit ? '7 11 50 47' : '-4 -6 72 72'}
      width={size}
      height={fit ? Math.round((size * 47) / 50) : size}
      aria-hidden
      className={cn('shrink-0 overflow-visible', muted && 'opacity-60 grayscale', className)}
      {...props}
    >
      <g>
        {/* the white border round body and lid, behind everything */}
        <g fill="#fff" stroke="#fff" strokeLinejoin="round" style={CHEST_BORDER}>
          <rect x="8" y="32" width="48" height="25" rx="5" />
          <motion.g {...lidMotion}><path d={CHEST_LID} /></motion.g>
        </g>
        {lifted && (
          <>
            {/* the open box: its dark inside, heaped with gold and a sparkle */}
            <rect x="10" y="25" width="44" height="9" rx="3" fill={CHEST.inside} />
            <ellipse cx="32" cy="31" rx="19" ry="5.4" fill={CHEST.goldEdge} />
            <ellipse cx="32" cy="29.6" rx="17.4" ry="4.6" fill={CHEST.gold} />
            <circle cx="25" cy="28.4" r="1.4" fill="#fff" opacity={0.8} />
            <circle cx="37.5" cy="27.8" r="1" fill="#fff" opacity={0.8} />
          </>
        )}
        <rect x="8" y="35" width="48" height="22" rx="5" fill={CHEST.edge} />
        <rect x="8" y="32" width="48" height="22" rx="5" fill={CHEST.wood} />
        <rect x="15" y="32" width="5" height="22" fill={CHEST.strap} />
        <rect x="44" y="32" width="5" height="22" fill={CHEST.strap} />
        <rect x="8" y="32" width="48" height="3" fill={CHEST.edge} opacity={0.5} />
        {/* the lid, hinged at its back-left corner */}
        <motion.g {...lidMotion}>
          {lifted ? (
            // tipped back: the lid's darker underside, a lighter rim round it
            <>
              <path d={CHEST_LID} fill={CHEST.lid} />
              <path d="M12 32v-8.6a8 8 0 0 1 8-8h24a8 8 0 0 1 8 8V32Z" fill={CHEST.under} />
            </>
          ) : (
            <>
              <path d={CHEST_LID} fill={CHEST.lid} />
              <path d="M15 12.9V32h5V12h-1.2c-1.4 0-2.7.3-3.8.9ZM44 12v20h5V12.9a9 9 0 0 0-3.8-.9Z" fill={CHEST.strap} />
              <rect x="23" y="15.5" width="15" height="3.4" rx="1.7" fill="#fff" fillOpacity={0.7} className={GLOSS} />
            </>
          )}
          {!lifted && (
            <>
              <rect x="27" y="27.5" width="10" height="12" rx="3" fill={CHEST.lockEdge} />
              <rect x="27" y="26" width="10" height="12" rx="3" fill={CHEST.lock} />
              <circle cx="32" cy="30.6" r="1.7" fill={CHEST.key} />
              <rect x="31.2" y="31" width="1.6" height="4" rx="0.8" fill={CHEST.key} />
            </>
          )}
        </motion.g>
      </g>
      {state === 'opening' && !reduce && (
        <g transform="translate(32 30)">
          {SPARKS.map((s, i) => (
            <motion.path
              key={i}
              d={SPARK}
              className={i % 3 === 0 ? 'fill-white' : 'fill-yellow-300'}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
              animate={{ x: s.x, y: s.y, scale: [0, s.s * 1.3, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 0.85, delay: 0.12, ease: 'easeOut' }}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

/* ---------- the achievement badge ---------- */

export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'legendary';

function hex(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = ((60 * i - 90) * Math.PI) / 180;
    return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ') + 'Z';
}
const HEX_RIM = hex(32, 32, 27);
const HEX_FACE = hex(32, 30.5, 20.5);
const HEX_SHINE = 'M32 10 L49.75 20.25 L32 30.5 L14.25 20.25 Z';

const TIER_PAINT: Record<BadgeTier | 'locked', { rim: string; face: string; icon: string; ribbon: string }> = {
  bronze: { rim: 'fill-bronze-600 stroke-bronze-600', face: 'fill-bronze-500 stroke-bronze-500', icon: 'text-gold-800', ribbon: 'bg-bronze-500 text-night-950' },
  silver: { rim: 'fill-silver-600 stroke-silver-600', face: 'fill-silver-500 stroke-silver-500', icon: 'text-night-600', ribbon: 'bg-silver-500 text-night-950' },
  gold: { rim: 'fill-gold-600 stroke-gold-600', face: 'fill-gold-500 stroke-gold-500', icon: 'text-gold-800', ribbon: 'bg-gold-500 text-night-950' },
  legendary: { rim: 'fill-purple-700 stroke-purple-700', face: 'fill-purple-500 stroke-purple-500', icon: 'text-white', ribbon: 'bg-purple-500 text-night-950' },
  locked: { rim: 'fill-border-strong stroke-border-strong', face: 'fill-disabled stroke-disabled', icon: 'text-muted-foreground', ribbon: 'bg-disabled text-muted-foreground' },
};

export interface BadgeArtProps extends React.HTMLAttributes<HTMLDivElement> {
  tier?: BadgeTier;
  locked?: boolean;
  /** The emblem in the middle (a lucide icon). */
  icon?: React.ReactNode;
  /** A small level ribbon under the badge ("NIV 2"). */
  ribbon?: React.ReactNode;
  /** Size in px. */
  size?: number;
}

/** An achievement badge: a rounded hexagon in its tier's metal (bronze, silver, gold, legendary purple), grey when locked. */
export function BadgeArt({ tier = 'gold', locked = false, icon, ribbon, size = 64, className, style, ...props }: BadgeArtProps) {
  const paint = TIER_PAINT[locked ? 'locked' : tier];
  return (
    <div data-slot="badge-art" className={cn('relative inline-grid shrink-0 place-items-center', className)} style={{ width: size, height: size, ...style }} {...props}>
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <path d={HEX_RIM} className={paint.rim} strokeWidth="7" strokeLinejoin="round" />
        <path d={HEX_FACE} className={paint.face} strokeWidth="5" strokeLinejoin="round" />
        {!locked && <path d={HEX_SHINE} className="fill-white/25" />}
        {!locked && tier === 'legendary' && (
          <g className="fill-gold-200">
            <path d={SPARK} transform="translate(56 8) scale(.9)" />
            <path d={SPARK} transform="translate(7 52) scale(.7)" />
          </g>
        )}
      </svg>
      <span className={cn('relative -mt-1 grid place-items-center [&_svg]:size-[42%] [&_svg]:stroke-[2.75]', paint.icon)} style={{ width: size, height: size }}>
        {icon}
      </span>
      {ribbon != null && (
        <span className={cn('absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-1.5 py-px text-[0.6875rem] font-black uppercase leading-tight tracking-[0.04em]', paint.ribbon)}>
          {ribbon}
        </span>
      )}
    </div>
  );
}
