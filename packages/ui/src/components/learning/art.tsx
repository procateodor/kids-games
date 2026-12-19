import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/cn';
import { INSTANT } from './tones';

/*
 * The learning components' small art (D-125): flat two-tone stat icons, the treasure chest and the achievement badge,
 * drawn in SVG from palette fills. Art keeps its colours in both themes (it is an object, not a surface); each piece has
 * a darker rim so it holds up on the night surfaces too.
 */

/**
 * A band of light that crosses a shape now and then, clipped to it (`clip`, a path in the parent SVG's units): the shine
 * on badges and emblems. Nothing when motion is reduced. `delay` staggers badges shown side by side.
 */
export function Sheen({ clip, width, height, delay = 0 }: { clip: string; width: number; height: number; delay?: number }) {
  const reduce = useReducedMotion();
  const id = `sheen-${React.useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  if (reduce) return null;
  return (
    <>
      <defs><clipPath id={id}><path d={clip} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <g transform="skewX(-20)">
          <motion.rect
            y={-height * 0.2} width={width * 0.24} height={height * 1.4} fill="#fff" opacity={0.5}
            initial={{ x: -width * 0.6 }}
            animate={{ x: width * 1.4 }}
            transition={{ duration: 0.9, ease: 'easeInOut', repeat: Infinity, repeatDelay: 2.8, delay: 0.6 + delay }}
          />
        </g>
      </g>
    </>
  );
}

type IconProps = React.SVGProps<SVGSVGElement> & { title?: string };
function Svg({ title, className, children, ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} className={cn('size-6 shrink-0 overflow-visible', className)} {...props}>
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

/*
 * The stat icons are small stickers in one recipe: a white border round the whole sticker (so it reads on any
 * background, a dark page or a coloured band), a darker edge under the shape (it stands off the page), the face, a
 * lighter facet, and a white gloss streak.
 */
const EDGE = 'translate(0 1.3)';

/** The sticker's white border: the shape and its edge, drawn wider in white behind them. */
function Border({ d }: { d: string }) {
  return (
    <g fill="#fff" stroke="#fff" strokeWidth={3.4} strokeLinejoin="round" strokeLinecap="round">
      <path d={d} />
      <path d={d} transform={EDGE} />
    </g>
  );
}
const FLAME = 'M12.2 1.8c.4 3.6 4.9 5.6 5.9 9.8 1 4.3-1.8 9.9-6.1 9.9-4.1 0-6.9-3.6-6.1-8 .4-2.1 1.6-3.2 2.4-4 .2 1.7 1 2.8 2 3.2-.6-4.2.7-8.1 1.9-10.9z';
const GEM = 'M6.6 3.2h10.8l4.1 5.8L12 20.6 2.5 9z';
const HEART = 'M12 20.6s-9-5.4-9-11.6C3 5.8 5.5 3.6 8.3 3.6c1.6 0 2.9.8 3.7 2 .8-1.2 2.1-2 3.7-2 2.8 0 5.3 2.2 5.3 5.4 0 6.2-9 11.6-9 11.6z';
const BOLT = 'M13.8 1.8 4.6 13h6.1l-1.3 8.2 9.4-11.4h-6.2z';

/** A flame: the streak (days played). */
export function FlameIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <Border d={FLAME} />
      <path className="fill-orange-700" d={FLAME} transform={EDGE} />
      <path className="fill-orange-500" d={FLAME} />
      <path className="fill-yellow-300" d="M12 21.2c-2.1 0-3.5-1.5-3.3-3.7.2-1.9 1.7-2.8 2.4-4.2 1 1.6 3.8 2.7 4 4.8.2 1.8-1 3.1-3.1 3.1z" />
      <path className="fill-white/70" d="M8.2 12.4c.3-1.2 1-2 1.6-2.6.1.8.1 1.6-.3 2.4-.4.6-1.2.8-1.3.2z" />
    </Svg>
  );
}
/** A faceted gem: the currency. */
export function GemIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <Border d={GEM} />
      <path className="fill-blue-800" d={GEM} transform={EDGE} />
      <path className="fill-blue-500" d={GEM} />
      <path className="fill-blue-300" d="M6.6 3.2h10.8l4.1 5.8H2.5z" />
      <path className="fill-blue-600" d="M8.4 9h7.2L12 20.6z" />
      <path className="fill-white/70" d="M7.3 4.5h3.2L8.7 7.8H5z" />
    </Svg>
  );
}
/** A heart: a shield (a bonus that protects, never a life that ends play). */
export function HeartIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <Border d={HEART} />
      <path className="fill-red-700" d={HEART} transform={EDGE} />
      <path className="fill-red-500" d={HEART} />
      <path className="fill-pink-500" d="M12 20.6s-9-5.4-9-11.6c0-.6.1-1.1.2-1.6 1.6 5.6 8.8 10 8.8 10s7.2-4.4 8.8-10c.1.5.2 1 .2 1.6 0 6.2-9 11.6-9 11.6z" />
      <ellipse className="fill-white/70" cx="7.6" cy="8" rx="1.4" ry="2.1" transform="rotate(38 7.6 8)" />
    </Svg>
  );
}
/** A bolt: experience points. */
export function BoltIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <Border d={BOLT} />
      <path className="fill-gold-700" d={BOLT} transform={EDGE} />
      <path className="fill-gold-500" d={BOLT} />
      <path className="fill-yellow-300" d="M12.6 4.2 7.4 10.8h3.2z" />
    </Svg>
  );
}
/** A rounded star: stars earned. `empty` draws the slot of a star not earned yet. */
export function StarIcon({ empty = false, ...props }: IconProps & { empty?: boolean }) {
  return (
    <Svg {...props}>
      {!empty && <path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2-4.6-4.4 6.3-.9z" fill="#fff" stroke="#fff" strokeWidth={5.4} strokeLinejoin="round" />}
      <path
        className={empty ? 'fill-track stroke-track' : 'fill-gold-500 stroke-gold-500'}
        strokeWidth="2.2"
        strokeLinejoin="round"
        d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2-4.6-4.4 6.3-.9z"
      />
      {!empty && <path className="fill-yellow-300" d="M12 5.4l1.6 3.4-3.1.5z" />}
    </Svg>
  );
}

/* ---------- the chest ---------- */

export type ChestState = 'closed' | 'ready' | 'opening' | 'open';

const RAYS = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2;
  const r = 34;
  const p = (d: number) => `${(32 + Math.cos(a + d) * r).toFixed(1)} ${(34 + Math.sin(a + d) * r).toFixed(1)}`;
  return `M32 34 L${p(-0.15)} L${p(0.15)}Z`;
});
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

/** The chest's flat colours. */
const CHEST = { wood: '#C9803F', edge: '#A1602A', strap: '#F2C886', lock: '#FFC800', inside: '#5E3414' };

/** The treasure chest: flat wood with tan straps and a gold lock; `ready` wiggles in a slow halo, `opening` bounces the lid in a burst of sparkles. */
export function ChestArt({ state = 'closed', size = 64, muted = false, fit = false, className, ...props }: ChestArtProps) {
  const reduce = useReducedMotion();
  const lifted = state === 'open' || state === 'opening';
  const lid = lifted ? { y: -9, rotate: -14 } : { y: 0, rotate: 0 };
  const lidTransition = reduce ? INSTANT : state === 'opening'
    ? { duration: 0.7, times: [0, 0.35, 0.7, 1], ease: 'easeOut' as const }
    : { type: 'spring' as const, stiffness: 300, damping: 18 };
  const lidAnimate = state === 'opening' && !reduce ? { y: [0, -17, -6, -9], rotate: [0, -24, -9, -14] } : lid;
  return (
    <svg
      viewBox={fit ? '7 11 50 47' : '-4 -6 72 72'}
      width={size}
      height={fit ? Math.round((size * 47) / 50) : size}
      aria-hidden
      className={cn('shrink-0 overflow-visible', muted && 'opacity-60 grayscale', className)}
      {...props}
    >
      {(state === 'ready' || state === 'open') && !muted && (
        <motion.g
          initial={{ opacity: 0, scale: 0.6 }}
          animate={reduce ? { opacity: 0.55, scale: 1 } : { opacity: 0.55, scale: 1, rotate: 360 }}
          transition={reduce ? INSTANT : { opacity: { duration: 0.3 }, scale: { duration: 0.3 }, rotate: { duration: 14, ease: 'linear', repeat: Infinity } }}
          style={{ originX: '50%', originY: '50%' }}
        >
          {/* in dark mode pale rays at half opacity turn olive on the night surface: brighter gold, lit with screen */}
          {RAYS.map((d) => <path key={d} d={d} className="fill-gold-200 dark:fill-gold-500 dark:mix-blend-screen" />)}
        </motion.g>
      )}
      <motion.g
        animate={state === 'ready' && !reduce ? { rotate: [0, -7, 7, -5, 5, 0] } : { rotate: 0 }}
        transition={state === 'ready' && !reduce ? { duration: 0.9, repeat: Infinity, repeatDelay: 1.3, ease: 'easeInOut' } : { duration: 0.2 }}
        style={{ originX: '50%', originY: '100%' }}
      >
        {/* flat and clean (D-128): wood with a darker lip below, two tan straps, a gold lock, one band of light */}
        {lifted && <rect x="10" y="26" width="44" height="8" rx="3" fill={CHEST.inside} />}
        <rect x="8" y="35" width="48" height="22" rx="5" fill={CHEST.edge} />
        <rect x="8" y="32" width="48" height="22" rx="5" fill={CHEST.wood} />
        <rect x="15" y="32" width="5" height="22" fill={CHEST.strap} />
        <rect x="44" y="32" width="5" height="22" fill={CHEST.strap} />
        <rect x="8" y="32" width="48" height="3" fill={CHEST.edge} opacity={0.5} />
        {/* the lid, hinged at its back-left corner */}
        <motion.g initial={false} animate={lidAnimate} transition={lidTransition} style={{ originX: '0%', originY: '100%' }}>
          <path d="M8 32V23a11 11 0 0 1 11-11h26a11 11 0 0 1 11 11v9Z" fill={CHEST.wood} />
          <path d="M15 12.9V32h5V12h-1.2c-1.4 0-2.7.3-3.8.9ZM44 12v20h5V12.9a9 9 0 0 0-3.8-.9Z" fill={CHEST.strap} />
          <path d="M13 22a7 7 0 0 1 7-6h24a7 7 0 0 1 4 1.3" fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={3} strokeLinecap="round" />
          {!lifted && (
            <>
              <rect x="27" y="26" width="10" height="12" rx="3" fill={CHEST.lock} />
              <circle cx="32" cy="30.6" r="1.7" fill={CHEST.edge} />
              <rect x="31.2" y="31" width="1.6" height="4" rx="0.8" fill={CHEST.edge} />
            </>
          )}
        </motion.g>
      </motion.g>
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
        {!locked && <Sheen clip={HEX_FACE} width={64} height={64} />}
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
