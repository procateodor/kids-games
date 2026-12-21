import type { ReactNode } from 'react';

/*
 * The Baskets (D-166): the seven treats, drawn here (original art, flat shapes, no outlines). Each is one friend's
 * favourite, and each differs from the others in shape as well as in colour, so colour is never the only way to tell
 * two apart: a long orange carrot, a squat brown pot of honey, a pointed green leaf, a purple water lily on its pad,
 * a red strawberry, a blue raindrop, a round yellow sunflower. All on a 64 × 64 box; the colours are the same in the
 * light and the night theme, like the friends' own.
 */

const C = {
  orange: '#FF9600', orangeDark: '#E07800',
  green: '#58CC02', greenDark: '#478700', pad: '#58A700',
  pot: '#B8652F', potDark: '#90461F', honey: '#FFC800', honeyLight: '#FBE56D',
  purple: '#CE82FF', purpleDark: '#A568CC', purpleLight: '#E6BFFF',
  red: '#FF4B4B', redDark: '#EA2B2B', seed: '#FFE08A',
  blue: '#1CB0F6', blueDark: '#1899D6', glint: '#C2EBFD',
  yellow: '#FFC800', yellowDark: '#F5A400', core: '#90461F', coreLight: '#B8652F',
  cloth: '#FFDFE0', clothBand: '#FFB2B2', clothCross: '#FF7A7A', ink: '#C11F1F',
} as const;

const Carrot = (
  <>
    <path d="M32 19C30 11 26 7 20 5M32 19C32 10 34 6 38 3M32 19C36 13 41 10 47 10" fill="none" stroke={C.green} strokeWidth="6" strokeLinecap="round" />
    <path d="M32 61C27 52 16 36 18 27C19.500 20 25 17 32 17C39 17 44.500 20 46 27C48 36 37 52 32 61Z" fill={C.orange} />
    <path d="M23 29h8M34 37h7M27 45h6" fill="none" stroke={C.orangeDark} strokeWidth="3.200" strokeLinecap="round" />
  </>
);

const Honey = (
  <>
    <rect x="11" y="22" width="42" height="38" rx="17" fill={C.pot} />
    <path d="M14 27h36v6a3.500 3.500 0 0 1-7 0v-1a3 3 0 0 0-6 0v9a3.500 3.500 0 0 1-7 0v-8a3 3 0 0 0-6 0v3a3.500 3.500 0 0 1-7 0v-4a3 3 0 0 0-3-3z" fill={C.honey} />
    <rect x="9" y="14" width="46" height="13" rx="6.500" fill={C.potDark} />
    <rect x="15" y="17.500" width="18" height="4" rx="2" fill={C.pot} />
  </>
);

const Leaf = (
  <>
    <path d="M9 53C6 29 24 8 55 9C57 37 39 58 9 53Z" fill={C.green} />
    <path d="M12 51C25 38 39 24 52 12" fill="none" stroke={C.greenDark} strokeWidth="3.600" strokeLinecap="round" />
    <path d="M24 39l-2-11M35 28l-2-10M29 34l11 1M40 23l9 1" fill="none" stroke={C.greenDark} strokeWidth="2.800" strokeLinecap="round" />
  </>
);

const Lily = (
  <>
    <ellipse cx="32" cy="50" rx="27" ry="9.500" fill={C.pad} />
    <path d="M5 30C18 30 29 38 32 49C19 51 8 43 5 30Z" fill={C.purpleDark} />
    <path d="M59 30C46 30 35 38 32 49C45 51 56 43 59 30Z" fill={C.purpleDark} />
    <path d="M15 16C26 20 33 33 32 49C21 45 14 31 15 16Z" fill={C.purple} />
    <path d="M49 16C38 20 31 33 32 49C43 45 50 31 49 16Z" fill={C.purple} />
    <path d="M32 9C40 21 40 39 32 49C24 39 24 21 32 9Z" fill={C.purpleLight} />
  </>
);

const Berry = (
  <>
    <path d="M32 60C19 52 9 39 11 27C12.500 19 22 16 32 20C42 16 51.500 19 53 27C55 39 45 52 32 60Z" fill={C.red} />
    <g fill={C.seed}>
      <ellipse cx="22" cy="31" rx="1.800" ry="2.600" /><ellipse cx="32" cy="29" rx="1.800" ry="2.600" /><ellipse cx="42" cy="31" rx="1.800" ry="2.600" />
      <ellipse cx="27" cy="40" rx="1.800" ry="2.600" /><ellipse cx="37" cy="40" rx="1.800" ry="2.600" /><ellipse cx="32" cy="50" rx="1.800" ry="2.600" />
    </g>
    <path d="M32 21C27 12 17 13 13 18C20 17 24 20 26 25C28 20 30 20 32 24C34 20 36 20 38 25C40 20 44 17 51 18C47 13 37 12 32 21Z" fill={C.green} />
    <path d="M32 19V9" fill="none" stroke={C.greenDark} strokeWidth="4.400" strokeLinecap="round" />
  </>
);

const Drop = (
  <>
    <path d="M32 4C40 19 53 30 53 42A21 21 0 0 1 11 42C11 30 24 19 32 4Z" fill={C.blue} />
    <ellipse cx="23" cy="43" rx="4" ry="7.500" transform="rotate(20 23 43)" fill={C.glint} />
  </>
);

const PETALS = Array.from({ length: 12 }, (_, i) => i * 30);
const Sunflower = (
  <>
    {PETALS.map((a) => <ellipse key={a} cx="32" cy="11.500" rx="6.200" ry="10" transform={`rotate(${a} 32 32)`} fill={a % 60 ? C.yellowDark : C.yellow} />)}
    <circle cx="32" cy="32" r="13.500" fill={C.core} />
    <g fill={C.coreLight}>
      <circle cx="28" cy="28" r="2.200" /><circle cx="36" cy="28" r="2.200" /><circle cx="32" cy="34" r="2.200" /><circle cx="26" cy="36" r="2.200" /><circle cx="38" cy="36" r="2.200" />
    </g>
  </>
);

/** The drawings in the order of the engine's kinds (engine/types.ts: carrot, honey, leaf, lily, berry, drop, sunflower). */
const ART: readonly ReactNode[] = [Carrot, Honey, Leaf, Lily, Berry, Drop, Sunflower];
/** Each kind's own colour, for the rim of a basket that is done. */
export const KIND_COLOR: readonly string[] = [C.orange, C.pot, C.green, C.purple, C.red, C.blue, C.yellow];

/** A treat's drawing by itself, on its 64 × 64 box, to be placed inside another picture (the game's icon). */
export const treatArt = (kind: number): ReactNode => ART[kind];

/** One treat, filling its box. Decoration: the basket's key says in words what it holds. */
export function Treat({ kind, className }: { kind: number; className?: string }) {
  return <svg viewBox="0 0 64 64" aria-hidden focusable="false" className={className}>{ART[kind]}</svg>;
}

/** A thing still under the cloth: a checked napkin with a question mark, the same whatever it hides. */
export function Wrapped({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden focusable="false" className={className}>
      <rect x="5" y="7" width="54" height="54" rx="14" fill={C.cloth} />
      <path d="M21 7h8v54h-8zM35 7h8v54h-8z" fill={C.clothBand} />
      <path d="M5 23h54v8H5zM5 37h54v8H5z" fill={C.clothBand} />
      <path d="M21 23h8v8h-8zM35 23h8v8h-8zM21 37h8v8h-8zM35 37h8v8h-8z" fill={C.clothCross} />
      <circle cx="32" cy="34" r="13" fill="#FFFFFF" />
      <path d="M27.500 30.500C27.500 25 36.500 25 36.500 30.500C36.500 33.500 32 33.500 32 37.500" fill="none" stroke={C.ink} strokeWidth="3.600" strokeLinecap="round" />
      <circle cx="32" cy="43" r="2.200" fill={C.ink} />
    </svg>
  );
}
