import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@poiana/ui';
import { THINGS, type ThingName } from '../engine/types';

/**
 * The game's pictures (original art, D-202), drawn in code and flat as the cast and the icons are: the meadow's
 * things to count, each in three colours; a number's dots (as on a die up to six, in a box of ten past that); the
 * basket and the hand that points. A thing's own colours are fixed, like the cast's: they are things of the world,
 * not parts of the page, and read on the light card and the dark one alike.
 */

/** A thing's colours: its body, the darker lip under it, and a second colour of its own. */
type Paint = readonly [body: string, lip: string, more: string];

const PAINT: Record<ThingName, readonly [Paint, Paint, Paint]> = {
  apple: [['#FF4B4B', '#C11F1F', '#58CC02'], ['#8EDB3B', '#4F9A0E', '#3C8500'], ['#FFC800', '#CD7900', '#58CC02']],
  acorn: [['#E0A458', '#A8702F', '#8A5A2B'], ['#F2B84B', '#B8791A', '#7A4A1E'], ['#C9B458', '#8C7B25', '#6B5320']],
  ladybird: [['#FF4B4B', '#C11F1F', '#2B2B33'], ['#FF9600', '#C26400', '#2B2B33'], ['#FFC800', '#CD7900', '#2B2B33']],
  mushroom: [['#FF4B4B', '#C11F1F', '#FFF3D6'], ['#CE82FF', '#8A4FB3', '#FFF3D6'], ['#FF9600', '#C26400', '#FFF3D6']],
  duckling: [['#FFD43B', '#D69E00', '#FF9600'], ['#FFF3D6', '#D9C28E', '#FF9600'], ['#FFB25C', '#CC7A1F', '#E8590C']],
  leaf: [['#58CC02', '#3C8500', '#2F6B00'], ['#FF9600', '#C26400', '#8F4A00'], ['#E8590C', '#A63E05', '#7A2D03']],
  pebble: [['#B7C0CC', '#7E8896', '#DCE2EA'], ['#9CC7E8', '#5C8FB8', '#CFE6F7'], ['#E3C9A1', '#B0946A', '#F3E4CB']],
  flower: [['#FF6FB5', '#C9408A', '#FFC800'], ['#CE82FF', '#8A4FB3', '#FFC800'], ['#63C9F9', '#1482B8', '#FFC800']],
};

/** Each thing as a few flat shapes in a 48 × 48 box: the lip first (the same outline, a little lower), then the body. */
const SHAPES: Record<ThingName, (p: Paint) => ReactNode> = {
  apple: ([body, lip, more]) => (
    <>
      <path d="M24 16c-9-6-19 0-17 12 1.6 9 8 15 13 15 1.6 0 2.6-.8 4-.8s2.4.8 4 .8c5 0 11.4-6 13-15 2-12-8-18-17-12Z" fill={lip} transform="translate(0 2)" />
      <path d="M24 16c-9-6-19 0-17 12 1.6 9 8 15 13 15 1.6 0 2.6-.8 4-.8s2.4.8 4 .8c5 0 11.4-6 13-15 2-12-8-18-17-12Z" fill={body} />
      <path d="M24 17c0-5 1.5-8 4-10" stroke="#7A4A1E" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M28 11c4-5 10-5 12-3-2 5-8 7-12 3Z" fill={more} />
    </>
  ),
  acorn: ([body, lip, more]) => (
    <>
      <path d="M10 22h28c0 12-6 21-14 23-8-2-14-11-14-23Z" fill={lip} transform="translate(0 2)" />
      <path d="M10 22h28c0 12-6 21-14 23-8-2-14-11-14-23Z" fill={body} />
      <path d="M6 23c0-9 8-14 18-14s18 5 18 14c0 2-1.5 3-3 3H9c-1.5 0-3-1-3-3Z" fill={more} />
      <rect x="22" y="3" width="4" height="8" rx="2" fill={more} />
    </>
  ),
  ladybird: ([body, lip, more]) => (
    <>
      <circle cx="24" cy="15" r="9" fill={more} />
      <ellipse cx="24" cy="29" rx="17" ry="15" fill={lip} />
      <ellipse cx="24" cy="27" rx="17" ry="15" fill={body} />
      <rect x="22.8" y="12" width="2.4" height="30" fill={more} />
      <g fill={more}>
        <circle cx="15" cy="23" r="3.4" /><circle cx="33" cy="23" r="3.4" /><circle cx="14" cy="33" r="3" /><circle cx="34" cy="33" r="3" />
      </g>
      <g fill="#FFFFFF"><circle cx="20.5" cy="11.5" r="2" /><circle cx="27.5" cy="11.5" r="2" /></g>
    </>
  ),
  mushroom: ([body, lip, more]) => (
    <>
      <path d="M17 26h14l2 15a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4Z" fill="#E6D3A8" />
      <path d="M17 24h14l2 15a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4Z" fill={more} />
      <path d="M4 26C4 14 13 5 24 5s20 9 20 21c0 2-1.5 3-3 3H7c-1.5 0-3-1-3-3Z" fill={lip} transform="translate(0 2)" />
      <path d="M4 26C4 14 13 5 24 5s20 9 20 21c0 2-1.5 3-3 3H7c-1.5 0-3-1-3-3Z" fill={body} />
      <g fill="#FFFFFF"><circle cx="15" cy="18" r="3.6" /><circle cx="27" cy="12" r="3" /><circle cx="34" cy="21" r="3.3" /></g>
    </>
  ),
  duckling: ([body, lip, more]) => (
    <>
      <ellipse cx="22" cy="33" rx="16" ry="12" fill={lip} />
      <ellipse cx="22" cy="31" rx="16" ry="12" fill={body} />
      <circle cx="31" cy="16" r="10" fill={body} />
      <path d="M39 14l8 3.5-8 3.5Z" fill={more} />
      <circle cx="33" cy="13.5" r="2" fill="#2B2B33" />
      <path d="M10 30c4-4 12-4 15 1-4 4-11 4-15-1Z" fill={lip} />
    </>
  ),
  leaf: ([body, lip, more]) => (
    <>
      <path d="M8 40C6 20 18 6 42 6c0 24-14 36-34 34Z" fill={lip} transform="translate(0 2)" />
      <path d="M8 40C6 20 18 6 42 6c0 24-14 36-34 34Z" fill={body} />
      <path d="M6 44C14 32 24 22 36 12" stroke={more} strokeWidth="3" strokeLinecap="round" fill="none" />
    </>
  ),
  pebble: ([body, lip, more]) => (
    <>
      <path d="M6 30c0-11 8-19 19-19s18 7 18 17-9 14-20 14S6 39 6 30Z" fill={lip} transform="translate(0 2.5)" />
      <path d="M6 30c0-11 8-19 19-19s18 7 18 17-9 14-20 14S6 39 6 30Z" fill={body} />
      <path d="M14 26c1-6 6-9 12-9" stroke={more} strokeWidth="3.6" strokeLinecap="round" fill="none" />
    </>
  ),
  flower: ([body, lip, more]) => (
    <>
      <g fill={lip} transform="translate(0 2)">
        <circle cx="24" cy="10" r="8.5" /><circle cx="37" cy="20" r="8.5" /><circle cx="32" cy="35" r="8.5" /><circle cx="16" cy="35" r="8.5" /><circle cx="11" cy="20" r="8.5" />
      </g>
      <g fill={body}>
        <circle cx="24" cy="10" r="8.5" /><circle cx="37" cy="20" r="8.5" /><circle cx="32" cy="35" r="8.5" /><circle cx="16" cy="35" r="8.5" /><circle cx="11" cy="20" r="8.5" /><circle cx="24" cy="24" r="9" />
      </g>
      <circle cx="24" cy="24" r="7" fill={more} />
    </>
  ),
};

/** How much of its box a thing fills, by its size (0 small, 1 as it is, 2 large). */
const SCALE = ['62%', '82%', '100%'] as const;

/** One thing of the meadow. It fills its parent's box by its size; the parent says where it stands. */
export function ThingArt({ what, tint = 0, size = 1, className }: { what: number; tint?: number; size?: number; className?: string }) {
  const name = THINGS[what % THINGS.length]!;
  const paint = PAINT[name][tint % 3]!;
  return (
    <svg viewBox="0 0 48 48" aria-hidden data-art={name} style={{ width: SCALE[size] ?? SCALE[1], height: SCALE[size] ?? SCALE[1] }} className={cn('pointer-events-none block', className)}>
      {SHAPES[name](paint)}
    </svg>
  );
}

/* ---------------- a number's dots ---------------- */

/** A die's faces up to six: which of the nine places hold a dot (reading order). */
const DIE: readonly (readonly number[])[] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

/**
 * A number as dots. Up to six they lie as on a die; past that (or wherever `boxed` asks, so that cards shown side by
 * side speak one language) in a box of ten, its empty places shown, the upper row filling first; past ten, a full
 * box and a second one.
 */
export function Dots({ n, boxed = false, className }: { n: number; boxed?: boolean; className?: string }) {
  if (n <= 6 && !boxed) {
    return (
      <svg viewBox="0 0 30 30" aria-hidden data-dots="die" className={cn('pointer-events-none block', className)}>
        {DIE[n]!.map((at) => <circle key={at} cx={5.5 + (at % 3) * 9.5} cy={5.5 + Math.floor(at / 3) * 9.5} r="3.7" fill="currentColor" />)}
      </svg>
    );
  }
  // past ten: a full box and a second one under it (one over the other they stay large on a narrow card)
  const boxes = n > 10 ? 2 : 1;
  return (
    <svg viewBox={`0 0 46 ${boxes * 23 - 3}`} aria-hidden data-dots="box" className={cn('pointer-events-none block', className)}>
      {Array.from({ length: boxes * 10 }, (_, i) => {
        const k = i % 10;
        const cx = 5 + (k % 5) * 9;
        const cy = Math.floor(i / 10) * 23 + 5 + Math.floor(k / 5) * 9.5;
        return i < n
          ? <circle key={i} cx={cx} cy={cy} r="3.6" fill="currentColor" />
          : <circle key={i} cx={cx} cy={cy} r="2.8" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" />;
      })}
    </svg>
  );
}

/** Whether a set of cards shows its dots in boxes of ten: as soon as one of them is past six. */
export const boxedDots = (cards: readonly number[]): boolean => cards.some((c) => c > 6);

/**
 * A number card's face: the digit together with its dots, always both, so a child who does not know the digit yet
 * matches by the dots; the dots are as large as the digit, for they are half of what the card says. `ghost` leaves
 * the digit out (a hint at a missing number). Everything is sized from the face's own font size, so one class makes
 * it smaller: on a phone held sideways (where the dots lie beside the digit on the low cards) and on a small phone
 * upright. `stack` keeps the digit over the dots at full size (a tall card); `small` is a note beside something.
 */
export function NumberFace({ n, boxed, ghost = false, small = false, stack = false, className }: { n: number; boxed: boolean; ghost?: boolean; small?: boolean; stack?: boolean; className?: string }) {
  const box = boxed || n > 6;
  return (
    <span data-face={n} className={cn('pointer-events-none flex items-center justify-center leading-none',
      small ? 'gap-[0.4em] text-[9px] lg:text-[11px]' : cn('flex-col gap-[0.375em] text-[16px] lg:text-[20px]', !stack && 'short:flex-row short:gap-[0.6em] short:text-[13px] [@media(max-height:640px)_and_(orientation:portrait)]:text-[12px]'), className)}>
      <span aria-hidden className={cn('font-heading text-[2.25em] font-black tabular-nums', ghost && 'invisible')}>{n}</span>
      <Dots n={n} boxed={boxed} className={cn('max-w-full shrink', n > 10 ? 'h-[3.5em]' : box ? 'h-[1.75em]' : 'size-[2.75em]')} />
    </span>
  );
}

/* ---------------- the basket, the hand, the arrow ---------------- */

/** A wicker basket, seen from the side; its things are laid over its mouth by the board. */
export function BasketArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 84" preserveAspectRatio="none" aria-hidden className={cn('pointer-events-none block', className)}>
      <path d="M6 30h108l-9 44a8 8 0 0 1-8 6.5H23a8 8 0 0 1-8-6.5Z" fill="#A8702F" />
      <path d="M6 26h108l-9 44a8 8 0 0 1-8 6.5H23a8 8 0 0 1-8-6.5Z" fill="#D9A066" />
      <path d="M11 42h98M14 56h92M17 69h86" stroke="#A8702F" strokeWidth="3" fill="none" />
      <rect x="1" y="18" width="118" height="14" rx="7" fill="#A8702F" />
      <rect x="1" y="15" width="118" height="14" rx="7" fill="#E9BE8A" />
    </svg>
  );
}

/** The hand that points at what to touch next (a yellow glove on its darker lip: it reads on the light card and the dark one). */
export function Hand({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" aria-hidden data-hand className={cn('pointer-events-none block', className)}>
      <path d="M14 5a4 4 0 0 1 8 0v15l10 2.5c3 .8 5 3.5 4.6 6.6l-1.3 9.6A8 8 0 0 1 27.4 46H17a8 8 0 0 1-6.6-3.5L4 33c-1.5-2.2-.8-5 1.4-6.2 1.7-.9 3.8-.6 5.1.8L14 31Z" fill="#CD7900" transform="translate(0 2)" />
      <path d="M14 5a4 4 0 0 1 8 0v15l10 2.5c3 .8 5 3.5 4.6 6.6l-1.3 9.6A8 8 0 0 1 27.4 46H17a8 8 0 0 1-6.6-3.5L4 33c-1.5-2.2-.8-5 1.4-6.2 1.7-.9 3.8-.6 5.1.8L14 31Z" fill="#FFC800" />
    </svg>
  );
}

/** A thing comes (the arrow points to the others) or goes (it points away). */
export function Arrow({ away, className, style }: { away: boolean; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 24" aria-hidden style={style} className={cn('pointer-events-none block', away ? '' : '-scale-x-100', className)}>
      <path d="M4 12h24M22 4l10 8-10 8" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
