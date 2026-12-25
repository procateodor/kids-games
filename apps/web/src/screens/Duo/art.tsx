import type { CSSProperties, SVGProps } from 'react';
import { INK, LeafPart, LilyPart, WHITE_LILY, c } from './lily';
import type { Side } from './match';

/*
 * What „În doi” draws, in the friends' own manner: flat shapes in three tones, rounded, what stands behind one tone
 * darker, no outline. Objects keep their colours in every theme; the water and its banks follow it (duo.css).
 */

/* ---------- the pond's own things: parts, for a drawing that places them ---------- */

export const BlanketPart = () => (
  <g>
    <path d="M-62 4 L-40 -20 L46 -20 L66 4 L58 10 L-54 10 Z" fill={c('red-700')} />
    <path d="M-62 4 L-40 -20 L46 -20 L66 4 Z" fill={c('red-500')} />
    <path d="M-47.5 -12 L53 -12 L59.5 -4 L-54.700 -4 Z M-28 -20 L-14 -20 L-24 4 L-42 4 Z M4 -20 L18 -20 L20 4 L4 4 Z M32 -20 L46 -20 L66 4 L46 4 Z" fill="#ffffff" opacity=".38" />
  </g>
);
export const BasketPart = () => (
  <g>
    <path d="M-17 -16 C-17 -40 17 -40 17 -16" fill="none" stroke={c('gold-700')} strokeWidth="5" strokeLinecap="round" />
    <circle cx="-8" cy="-19" r="8" fill={c('red-500')} /><circle cx="6" cy="-20" r="8.500" fill={c('green-500')} /><circle cx="14" cy="-17" r="6" fill={c('purple-500')} />
    <path d="M-24 -16 H24 L19 8 C18.500 11 16 12 14 12 H-14 C-16 12 -18.500 11 -19 8 Z" fill={c('gold-700')} />
    <path d="M-26 -18 H26 C28 -18 28 -9 26 -9 H-26 C-28 -9 -28 -18 -26 -18 Z" fill={c('bronze-600')} />
    <path d="M-20 -4 H20 M-18 3 H18" stroke={c('bronze-600')} strokeWidth="3" strokeLinecap="round" />
  </g>
);
export const TreePart = ({ tint = 0 }: { tint?: 0 | 1 }) => (
  <g>
    <path d="M-5 2 L-4 -26 H4 L5 2 Z" fill={c('gold-700')} />
    <circle cx="0" cy="-46" r="27" fill={tint ? c('green-700') : c('green-600')} />
    <circle cx="-6" cy="-51" r="19" fill={tint ? c('green-600') : c('green-500')} />
    <circle cx="8" cy="-36" r="3.600" fill={c('red-500')} /><circle cx="-13" cy="-42" r="3.600" fill={c('red-500')} /><circle cx="3" cy="-58" r="3.600" fill={c('red-500')} />
  </g>
);
export const BushPart = () => (
  <g>
    <path d="M-26 2 C-32 -10 -20 -18 -13 -14 C-10 -25 10 -25 13 -14 C21 -18 32 -9 26 2 Z" fill={c('green-600')} />
    <path d="M-15 2 C-20 -7 -11 -12 -6 -9 C-3 -16 9 -15 10 -8 C15 -10 20 -4 16 2 Z" fill={c('green-500')} />
  </g>
);
export const ReedsPart = () => (
  <g strokeLinecap="round" fill="none">
    <path d="M-10 4 C-11 -14 -14 -26 -19 -36 M0 4 C0 -18 0 -34 3 -50 M10 4 C11 -12 15 -22 21 -30" stroke={c('green-700')} strokeWidth="3.400" />
    <path d="M-19 -36 L-22 -46 M3 -50 L4.500 -62 M21 -30 L25 -39" stroke={c('gold-700')} strokeWidth="7" />
  </g>
);
/** A duck that swims to the right; her young ones are the same, smaller and yellow. */
export const DuckPart = ({ young = false }: { young?: boolean }) => (
  <g>
    <path d="M-20 -2 C-24 -8 -27 -12 -28 -16 C-20 -15 -12 -12 -8 -10 H4 C2 -22 8 -29 16 -29 C24 -29 29 -23 28 -16 C27.500 -12 25 -9 23 -6 C22 2 14 8 2 8 C-9 8 -17 4 -20 -2 Z" fill={young ? c('yellow-500') : '#ffffff'} />
    <path d="M-12 -4 C-7 -8 3 -8 7 -4 C4 3 -8 3 -12 -4 Z" fill={young ? c('yellow-600') : c('grey-100')} />
    <path d="M27 -20 L37 -17.500 C38 -17 38 -15 37 -14.500 L26.500 -13 Z" fill={c('orange-500')} />
    <circle cx="20" cy="-20" r="2.300" fill={c('grey-900')} />
  </g>
);
export const FlowerPart = ({ tint }: { tint: string }) => (
  <g>
    <path d="M0 8 V-2" stroke={c('green-700')} strokeWidth="2.400" strokeLinecap="round" />
    {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-4.600" rx="2.800" ry="3.800" transform={`translate(0 -4) rotate(${a})`} fill={tint} />)}
    <circle cy="-4" r="2.500" fill={c('gold-500')} />
  </g>
);

/** Little flags on a string from one place to another, hanging a little. */
export function BuntingPart({ from: [x1, y1], to: [x2, y2], sag }: { from: readonly [number, number]; to: readonly [number, number]; sag: number }) {
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 22));
  const at = (t: number): [number, number] => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)];
  const tints = ['red-500', 'gold-500', 'blue-500', 'green-500', 'purple-500', 'orange-500'];
  return (
    <g>
      <path d={`M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}`} fill="none" stroke={c('grey-300')} strokeWidth="2" />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = at((i + 0.5) / n);
        return <path key={i} d={`M${(x - 7).toFixed(1)} ${y.toFixed(1)} h14 l-7 13 Z`} fill={c(tints[i % tints.length]!)} stroke={c(tints[i % tints.length]!)} strokeWidth="2" strokeLinejoin="round" />;
      })}
    </g>
  );
}

/** A crown of the pond's own flowers, for the rig's head: about 52 wide, its middle at 0, 0. */
export const CrownPart = () => (
  <g>
    <path d="M-25 1 C-14 9 14 9 25 1" fill="none" stroke={c('green-600')} strokeWidth="5" strokeLinecap="round" />
    {([[-23, -0.5, 0.17, 'pink-500'], [-12.500, 4, 0.2, 'gold-500'], [12.500, 4, 0.2, 'purple-500'], [23, -0.5, 0.17, 'blue-300']] as const).map(([x, y, s, tint]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-22 * s} rx={15 * s} ry={20 * s} transform={`rotate(${a})`} fill={c(tint)} />)}
        <circle r={13 * s} fill={tint === 'gold-500' ? c('orange-500') : c('gold-500')} />
      </g>
    ))}
    <g transform="translate(0 5.500) scale(.4)"><LilyPart {...WHITE_LILY} /></g>
  </g>
);

export const ButterflyPart = ({ flutter = true }: { flutter?: boolean }) => (
  <g>
    {([-1, 1] as const).map((side) => (
      <g key={side} style={{ transformOrigin: '0 0', animation: flutter ? 'duo-flutter .3s ease-in-out infinite alternate' : undefined }}>
        <path d={`M0 0 C${side * 6} -20 ${side * 28} -22 ${side * 25} -7 C${side * 24} 0 ${side * 9} 3 0 0 Z`} fill={c('purple-500')} />
        <path d={`M0 1 C${side * 9} 3 ${side * 21} 8 ${side * 16} 15 C${side * 11} 20 ${side * 2} 10 0 1 Z`} fill={c('pink-500')} />
        <circle cx={side * 17} cy="-9.500" r="3.400" fill={c('gold-500')} />
      </g>
    ))}
    <path d="M0 -7 V11" stroke={c('purple-700')} strokeWidth="4.400" strokeLinecap="round" />
    <path d="M0 -8 C-1 -13 -4 -15 -6 -16 M0 -8 C1 -13 4 -15 6 -16" fill="none" stroke={c('purple-700')} strokeWidth="1.800" strokeLinecap="round" />
  </g>
);

/* ---------- small pictures, whole ---------- */

type Picture = SVGProps<SVGSVGElement>;
const Svg = ({ viewBox, children, ...props }: Picture) => <svg aria-hidden focusable="false" viewBox={viewBox} {...props}>{children}</svg>;

/** One of a turn's five lilies: open, or still a bud. */
export function LilyIcon({ open, side, ...props }: Picture & { open: boolean; side: Side | null }) {
  const ink = side ? INK[side] : WHITE_LILY;
  return (
    <Svg viewBox="-34 -36 68 48" {...props}>
      {open ? <LilyPart {...ink} /> : (
        <g className="fill-disabled stroke-disabled">
          <path d="M0 4 C-15 -4 -12 -20 0 -29 C12 -20 15 -4 0 4 Z" strokeWidth="3" strokeLinejoin="round" />
          <path d="M-15 1 C-12 8 12 8 15 1 C9 -3 5 -4 0 -9 C-5 -4 -9 -3 -15 1 Z" className="fill-border-strong stroke-border-strong" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
    </Svg>
  );
}

/** How fast: a snail, a hare that runs, a bolt. */
export const SnailSign = (props: Picture) => (
  <Svg viewBox="0 0 48 48" {...props}>
    <path d="M5 37 C5 33 9 32 13 32 H33 C36 32 37 30 37 27 V20 C37 15 43 15 43 20 V31 C43 37 39 40 33 40 H8 C6 40 5 39 5 37 Z" fill={c('fur-300')} />
    <path d="M37.500 17 L35 9 M42 17 L44 9" stroke={c('fur-500')} strokeWidth="2.600" strokeLinecap="round" />
    <circle cx="35" cy="8.500" r="2.200" fill={c('grey-900')} /><circle cx="44" cy="8.500" r="2.200" fill={c('grey-900')} />
    <circle cx="20" cy="23" r="14" fill={c('orange-600')} /><circle cx="20" cy="22" r="13" fill={c('orange-500')} />
    <path d="M20 22 C20 19 24 19 24.500 22.500 C25 27.500 16 28 15 22 C14 14 26 12.500 29 19" fill="none" stroke={c('orange-50')} strokeWidth="3" strokeLinecap="round" />
  </Svg>
);
export const HareSign = (props: Picture) => (
  <Svg viewBox="0 0 48 48" {...props}>
    <path d="M29 17 C20 13 13 9 9 5 C7 3 10 1 13 2.500 C20 5.500 28 10 33 15 Z" fill={c('fur-500')} />
    <path d="M31 16 C24 10 20 5 18 1 C17.500 -1 20.500 -1 22 .5 C28 5 33 10 36 14 Z" fill={c('fur-300')} />
    <path d="M10 24 C15 17 24 17 28 19 C30 14 37 13 41 17 C45 21 45 26 40 27 C37 28 35 28 33 27.500 C32 31 34 34 40 36 C43 37 42 40 39 40 C32 40 28 36 26 33 C20 34 17 35 13 39 C10 42 5 42 5 39 C5 36 9 36 11 33 C8 31 8 27 10 24 Z" fill={c('fur-300')} />
    <circle cx="8.500" cy="25" r="4" fill={c('fur-100')} /><circle cx="37.500" cy="19.500" r="2" fill={c('grey-900')} />
  </Svg>
);
export const BoltSign = (props: Picture) => (
  <Svg viewBox="0 0 48 48" {...props}>
    <path d="M28 5 L11 27 H21 L18 45 L37 21 H26 L31 7 C31.500 5 29.500 3.500 28 5 Z" fill={c('gold-600')} stroke={c('gold-600')} strokeWidth="3" strokeLinejoin="round" />
    <path d="M28 3 L11 25 H21 L18 42 L37 19 H26 L31 5 C31.500 3 29.500 1.500 28 3 Z" fill={c('gold-500')} stroke={c('gold-500')} strokeWidth="3" strokeLinejoin="round" />
  </Svg>
);

/** The way the two play, for its key: a bridge both lay, or two lanes. */
export const BridgeSign = (props: Picture) => (
  <Svg viewBox="0 0 120 56" {...props}>
    {[[14, 42, 0], [38, 33, 1], [62, 38, 0], [86, 29, 1]].map(([x, y, right]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(.3)`}>
        <LeafPart /><g transform="translate(0 -8) scale(1.150)"><LilyPart {...INK[right ? 'right' : 'left']} /></g>
      </g>
    ))}
    <g transform="translate(105 27) scale(.42)"><BasketPart /></g>
  </Svg>
);
export const LanesSign = (props: Picture) => (
  <Svg viewBox="0 0 120 56" {...props}>
    {(['left', 'right'] as const).map((side, row) => [0, 1, 2].slice(0, row ? 2 : 3).map((i) => (
      <g key={`${side}${i}`} transform={`translate(${14 + i * 27} ${20 + row * 26}) scale(.3)`}>
        <LeafPart /><g transform="translate(0 -8) scale(1.150)"><LilyPart {...INK[side]} /></g>
      </g>
    )))}
    <g transform="translate(68 46) scale(.3)"><LeafPart /></g>
    <g transform="translate(102 28) scale(.78)"><CrownPart /></g>
  </Svg>
);

/** Two hands that clap, for the one who waits. */
export const ClapSign = (props: Picture) => (
  <Svg viewBox="0 0 24 24" {...props}>
    <path d="M12.500 2.500 v2.500 M17 3.500 l-1.200 2.200 M8 3.500 l1.200 2.200" stroke={c('gold-500')} strokeWidth="2" strokeLinecap="round" />
    <path d="M4 14.500 C4 11 7 8 10 8 C11.500 8 12 9.500 11 10.500 L9.500 12 H18 C20 12 20.500 14 19.500 15 C20.500 16 20 17.500 19 18 C19 20 17.500 21 15.500 21 H10 C6.500 21 4 18.500 4 14.500 Z" fill={c('fur-300')} stroke={c('fur-500')} strokeWidth="1.400" strokeLinejoin="round" />
  </Svg>
);

/** A slow movement that goes on by itself (duo.css); reduced motion stops it, as every animation of a page. */
export const drift = (name: string, seconds: number, delay = 0): CSSProperties => ({ animation: `${name} ${seconds}s ease-in-out ${delay}s infinite` });

/** The lilies of a turn in a row, `n` of `of` opened: each stands as a bud until its flower comes, one after the other. */
export function LilyRow({ n, of, side, still }: { n: number; of: number; side: Side; still: boolean }) {
  return (
    <span aria-hidden className="flex w-full max-w-[20rem] items-center justify-center">
      {Array.from({ length: of }, (_, i) => {
        const wait = 120 + i * 85;
        return (
          <span key={i} className="grid w-1/5 min-w-0 *:col-start-1 *:row-start-1 *:w-full">
            {(i >= n || !still) && <LilyIcon open={false} side={side} style={i < n ? { animation: `duo-fade .1s ${wait}ms reverse forwards` } : undefined} />}
            {i < n && <LilyIcon open side={side} className={still ? undefined : 'animate-pop'} style={{ animationDelay: `${wait}ms` }} />}
          </span>
        );
      })}
    </span>
  );
}
