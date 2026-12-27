import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Character, cn, type CharacterId } from '@poiana/ui';
import { ThingArt } from './art';

/**
 * What makes the table of How Many? a place and not a sheet of paper (D-202): the cloth the things lie on, the yard
 * with the line the number cards hang from, and the small movements that answer a touch. Nothing here can be counted,
 * nothing here can be touched, and nothing moves by itself while a child is counting: a thing moves because it was
 * counted, put somewhere or brought back. Under reduced motion everything simply is where it ends up.
 */

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** Each chapter's own colour: its cloth's checks and hem (the app's tokens, thinned on the card's own colour, so they follow the theme). */
const INKS = ['green', 'orange', 'blue', 'pink', 'gold', 'purple', 'brand', 'red'] as const;
const thin = (color: string, share: number): string => `color-mix(in srgb, ${color} ${share}%, var(--color-card))`;
const inkOf = (unit: number): string => `var(--color-${INKS[(unit - 1) % INKS.length]!}-500)`;

/** The cloth the things lie on: large pale checks, lightest in the middle where the things are, in a deeper checked band with a stitched hem, in the chapter's colour. */
export function Cloth({ unit, className, style }: { unit: number; className?: string; style?: CSSProperties }) {
  const ink = inkOf(unit);
  const checks = (share: number) => { const c = `color-mix(in srgb, ${ink} ${share}%, transparent)`; return `linear-gradient(90deg, ${c} 50%, transparent 0), linear-gradient(${c} 50%, transparent 0)`; };
  return (
    <span aria-hidden data-cloth className={cn('absolute inset-0 block overflow-hidden rounded-3xl slab-border bg-card', className)}
      style={{ backgroundImage: checks(38), backgroundSize: '14px 14px', ...style }}>
      <span className="absolute inset-[7px] block rounded-[1.15rem] bg-card" style={{ backgroundImage: `radial-gradient(ellipse at 50% 46%, color-mix(in srgb, var(--color-card) 88%, transparent) 25%, transparent 78%), ${checks(13)}`, backgroundSize: '100% 100%, 46px 46px, 46px 46px', backgroundPosition: 'center' }}>
        <span className="absolute inset-[5px] block rounded-[0.95rem] border-2 border-dashed" style={{ borderColor: thin(ink, 46) }} />
      </span>
    </span>
  );
}

/** Where the line hangs: from post to post (each `POST` from the side of a box `w` wide), its ends at `top`, `sag` lower in the middle. */
export interface Line { w: number; top: number; sag: number }
export const POST = 12;
/** How high the line is at `x`. */
export const lineAt = (l: Line, x: number): number => { const u = (x - POST) / (l.w - 2 * POST); return l.top + 4 * l.sag * u * (1 - u); };

/** The yard: a pale sky over two hills, two posts, and the line between them. */
export function Yard({ line, h }: { line: Line; h: number }) {
  const { w, top, sag } = line;
  const wood = '#B98046';
  const post = (x: number) => (
    <g>
      <rect x={x - 5} y={top - 14} width="10" height={h - top - h * 0.1 + 14} rx="4" fill="#8E5E2F" />
      <rect x={x - 5} y={top - 14} width="7" height={h - top - h * 0.1 + 14} rx="3.5" fill={wood} />
      <rect x={x - 11} y={top - 6} width="22" height="8" rx="4" fill={wood} />
    </g>
  );
  return (
    <span aria-hidden data-yard className="absolute inset-0 block overflow-hidden rounded-3xl slab-border bg-card">
      <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="block">
        <rect width={w} height={h} style={{ fill: thin('var(--color-blue-500)', 14) }} />
        <circle cx={w * 0.82} cy={h * 0.13} r={Math.min(w, h) * 0.075} style={{ fill: thin('var(--color-gold-500)', 42) }} />
        <path d={`M0 ${h * 0.8}Q${w * 0.28} ${h * 0.62} ${w * 0.6} ${h * 0.77}T${w} ${h * 0.72}V${h}H0Z`} style={{ fill: thin('var(--color-green-500)', 20) }} />
        <path d={`M0 ${h * 0.86}Q${w * 0.5} ${h * 0.76} ${w} ${h * 0.87}V${h}H0Z`} style={{ fill: thin('var(--color-green-500)', 34) }} />
        {post(POST)}
        {post(w - POST)}
        <path d={`M${POST} ${top}Q${w / 2} ${top + 2 * sag} ${w - POST} ${top}`} fill="none" stroke="#8E5E2F" strokeWidth="2.5" />
      </svg>
    </span>
  );
}

/** A wooden peg that holds a card on the line. */
export function Peg() {
  return (
    <svg viewBox="0 0 12 22" aria-hidden className="pointer-events-none absolute -top-[11px] left-1/2 z-10 h-[22px] w-3 -translate-x-1/2">
      <rect x="1" y="0" width="10" height="22" rx="3" fill="#A8702F" />
      <rect x="1" y="0" width="7" height="21" rx="3" fill="#E9BE8A" />
      <rect x="0" y="9" width="12" height="3" rx="1.5" fill="#8E5E2F" />
    </svg>
  );
}

/** A thing that has weight: when `n` rises it jumps, gives as it lands, and settles; its shadow stays on the cloth under it. */
export function Hop({ n, still, delay = 0, shade = true, children }: { n: number; still: boolean; delay?: number; shade?: boolean; children: ReactNode }) {
  const art = useRef<HTMLSpanElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const was = useRef(n);
  useLayoutEffect(() => {
    const up = n > was.current;
    was.current = n;
    const el = art.current;
    if (!up || still || !el || typeof el.animate !== 'function') return;
    const o = { duration: 460, delay, easing: 'ease-out' };
    el.animate([
      { transform: 'scale(1.1, 0.86)', offset: 0.12 }, { transform: 'translateY(-24%) scale(0.95, 1.07)', offset: 0.4, easing: 'ease-in' },
      { transform: 'scale(1.09, 0.9)', offset: 0.72 }, { transform: 'translateY(-4%) scale(0.99, 1.02)', offset: 0.88 }, { transform: 'none' },
    ], o);
    shadow.current?.animate([{ transform: 'none' }, { transform: 'scale(0.66)', opacity: 0.5, offset: 0.4 }, { transform: 'none', offset: 0.72 }, { transform: 'none' }], o);
  }, [n, still, delay]);
  return (
    <span className="pointer-events-none absolute inset-0 block">
      {shade && <span ref={shadow} className="absolute bottom-[6%] left-1/2 block h-[11%] w-[58%] -translate-x-1/2 rounded-[50%] bg-black/12 dark:bg-black/35" />}
      <span ref={art} className="absolute inset-0 grid origin-[50%_90%] place-items-center">{children}</span>
    </span>
  );
}

/** Six little stars from under a thing as it is counted: `fire` is the moment they fly. */
export function Sparks({ fire, still, reach }: { fire: number; still: boolean; reach: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!fire || still || !ref.current) return;
    [...ref.current.children].forEach((el, i) => {
      if (typeof el.animate !== 'function') return;
      const a = ((i + 0.5) / 6) * Math.PI * 2 + fire;
      const at = (k: number, scale: number) => `translate(${(Math.cos(a) * reach * k - 6).toFixed(0)}px, ${(Math.sin(a) * reach * k - 6).toFixed(0)}px) scale(${scale})`;
      el.animate([{ transform: at(0.45, 0.3), opacity: 1 }, { transform: at(1, 1), opacity: 1, offset: 0.55 }, { transform: at(1.2, 0.1), opacity: 0 }], { duration: 520, easing: EASE });
    });
  }, [fire, still, reach]);
  return (
    <span ref={ref} aria-hidden data-sparks className="pointer-events-none absolute top-1/2 left-1/2 z-20">
      {Array.from({ length: 6 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className="absolute top-0 left-0 size-3 opacity-0">
          <path d="M12 1.5c1.6 6.6 3.9 8.9 10.5 10.5-6.6 1.6-8.9 3.9-10.5 10.5C10.4 15.9 8.1 13.6 1.5 12 8.1 10.4 10.4 8.1 12 1.5Z" fill={i % 2 ? 'var(--color-gold-500)' : 'var(--color-green-500)'} />
        </svg>
      ))}
    </span>
  );
}

/** Where something is on the table: its middle and its size, in the table's own pixels. */
export interface At { x: number; y: number; size: number }
/** A thing on its way over the table: it leaves one place and falls into another. */
export interface Flight { id: number; what: number; tint: number | undefined; from: At; to: At; /** How it hung in the hand it was let go from (radians). */ lean: number }
/** How long a flight takes: longer the farther it goes. */
export const flightMs = (f: Pick<Flight, 'from' | 'to'>): number => Math.round(Math.max(200, Math.min(420, 170 + Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y) * 0.55)));

/** The thing on its way: up in a small arc and down with its weight. It takes itself away when it is there. */
export function Flyer({ f, onEnd }: { f: Flight; onEnd(id: number): void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') { onEnd(f.id); return undefined; }
    const dx = f.to.x - f.from.x;
    const dy = f.to.y - f.from.y;
    const high = Math.max(18, Math.hypot(dx, dy) * 0.16) + Math.max(0, -dy) * 0.12;
    const k = f.to.size / f.from.size;
    const steps = 10;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const u = i / steps;
      return { transform: `translate(${(dx * u).toFixed(1)}px, ${(dy * u - 4 * high * u * (1 - u)).toFixed(1)}px) rotate(${(f.lean * (1 - u)).toFixed(3)}rad) scale(${(1 + (k - 1) * u).toFixed(3)})` };
    });
    const way = el.animate(frames, { duration: flightMs(f), easing: 'linear', fill: 'forwards' });
    way.onfinish = () => onEnd(f.id);
    return () => { way.onfinish = null; way.cancel(); };
    // (one flight, flown once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.id]);
  return (
    <span ref={ref} aria-hidden data-flight className="pointer-events-none absolute z-30 grid place-items-center" style={{ left: f.from.x - f.from.size / 2, top: f.from.y - f.from.size / 2, width: f.from.size, height: f.from.size }}>
      <ThingArt what={f.what} tint={f.tint} size={2} />
    </span>
  );
}

const PAPER = ['green', 'gold', 'blue', 'pink', 'orange', 'purple'] as const;

/** The level is done: the friend who asked jumps up in the middle of the table, large, and paper rains on them. */
export function Feast({ who, size, still, rest = false }: { who: CharacterId; size: number; still: boolean; rest?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const friend = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (still || !ref.current || typeof ref.current.animate !== 'function') return;
    const h = ref.current.clientHeight;
    friend.current?.animate([
      { transform: 'translateY(120%) scale(0.8)' }, { transform: 'translateY(-9%) scale(0.97, 1.05)', offset: 0.55 }, { transform: 'scale(1.07, 0.92)', offset: 0.75 }, { transform: 'translateY(-3%)', offset: 0.88 }, { transform: 'none' },
    ], { duration: 620, delay: 240, easing: 'ease-out', fill: 'backwards' });
    ref.current.querySelectorAll('[data-paper]').forEach((el, i) => {
      const drift = ((i * 37) % 60) - 30;
      el.animate([{ transform: 'translateY(-24px) rotate(0deg)' }, { transform: `translate(${drift}px, ${h + 24}px) rotate(${(i % 2 ? 1 : -1) * (300 + (i * 53) % 240)}deg)` }],
        { duration: 1300 + ((i * 71) % 700), delay: 120 + ((i * 47) % 420), easing: 'cubic-bezier(0.3, 0.1, 0.7, 0.9)', fill: 'both' });
    });
  }, [still]);
  return (
    <span ref={ref} aria-hidden data-feast className="pointer-events-none absolute inset-0 z-30 block overflow-hidden rounded-3xl">
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} data-paper className={cn('absolute block rounded-[2px]', still && 'opacity-80')}
          style={{ left: `${3 + ((i * 41) % 94)}%`, top: still ? `${4 + ((i * 29) % 30)}%` : 0, width: 8 + (i % 3) * 2, height: 11, background: `var(--color-${PAPER[i % PAPER.length]!}-500)` }} />
      ))}
      <span ref={friend} className="absolute inset-x-0 bottom-[7%] grid origin-bottom place-items-center">
        <Character who={who} pose="celebrate" size={size} motion={!still && !rest} shadow />
      </span>
    </span>
  );
}
