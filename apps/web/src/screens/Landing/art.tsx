import type { ReactNode } from 'react';
import { cn } from '@poiana/ui';

/*
 * The landing's drawings (D-127): the toys of the games (a number block, a mărțișor of beads, a carrot, an apple, a
 * stepping stone, a syllable tile, a leaf, a star), the floating island the cast stands on, a little scene per game
 * card and the footer's meadow. Plain vector shapes painted with the palette's classes, so light and dark follow the
 * theme; all of it is decoration (aria-hidden where it is placed).
 */

/** A toy's own box: a class for HTML use, or a place and size when it sits inside another drawing. */
type Svg = { className?: string; x?: number; y?: number; size?: number };
const box = ({ x, y, size }: Svg) => (size === undefined ? {} : { x, y, width: size, height: size });

export function NumberBlock({ n = 3, className, ...at }: Svg & { n?: number }) {
  return (
    <svg viewBox="0 0 48 48" className={className} focusable="false" {...box(at)}>
      <rect x="4" y="8" width="40" height="38" rx="9" className="fill-blue-600" />
      <rect x="4" y="4" width="40" height="38" rx="9" className="fill-blue-500" />
      <rect x="9" y="8" width="14" height="5" rx="2.5" className="fill-white/35" />
      <text x="24" y="33" textAnchor="middle" className="fill-white font-heading text-[24px] font-black">{n}</text>
    </svg>
  );
}

/** A mărțișor: red and white beads on a thread. */
export function Beads({ className, ...at }: Svg) {
  const beads = [[8, 22], [19, 14], [31, 10], [43, 10], [55, 14], [66, 22]] as const;
  return (
    <svg viewBox="0 0 74 34" className={className} focusable="false" {...box(at)}>
      <path d="M2 26 C 20 4, 54 4, 72 26" fill="none" strokeWidth="1.6" className="stroke-grey-400" />
      {beads.map(([x, y], i) => (
        <g key={x}>
          <circle cx={x} cy={y} r="6.2" className={i % 2 ? 'fill-white stroke-grey-200' : 'fill-red-500 stroke-red-600'} strokeWidth="1.2" />
          <circle cx={x - 2} cy={y - 2} r="1.6" className="fill-white/70" />
        </g>
      ))}
    </svg>
  );
}

export function Carrot({ className, ...at }: Svg) {
  return (
    <svg viewBox="0 0 40 56" className={className} focusable="false" {...box(at)}>
      <path d="M20 14 C 30 14, 33 22, 30 30 L 21 54 C 20.4 55.5, 19.6 55.5, 19 54 L 10 30 C 7 22, 10 14, 20 14Z" className="fill-orange-500" />
      <path d="M13 26 h6 M15 34 h5 M17 42 h4" strokeWidth="1.8" strokeLinecap="round" className="stroke-orange-600" />
      <path d="M20 15 C 18 8, 14 4, 9 3 M20 15 C 21 7, 24 3, 28 1 M20 15 C 23 10, 28 8, 33 8" fill="none" strokeWidth="3.4" strokeLinecap="round" className="stroke-green-500" />
    </svg>
  );
}

export function Apple({ className, ...at }: Svg) {
  return (
    <svg viewBox="0 0 44 46" className={className} focusable="false" {...box(at)}>
      <path d="M22 12 C 12 4, 2 12, 4 25 C 6 38, 15 46, 22 42 C 29 46, 38 38, 40 25 C 42 12, 32 4, 22 12Z" className="fill-red-500" />
      <path d="M11 17 C 9 20, 9 24, 10 27" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-white/45" />
      <path d="M22 12 C 22 7, 24 4, 26 2" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-bronze-600" />
      <path d="M24 8 C 28 2, 36 2, 38 5 C 34 9, 28 10, 24 8Z" className="fill-green-500" />
    </svg>
  );
}

/** A stepping stone from Țup's stream, with its number. */
export function Stone({ n = 5, className, ...at }: Svg & { n?: number }) {
  return (
    <svg viewBox="0 0 56 40" className={className} focusable="false" {...box(at)}>
      <ellipse cx="28" cy="24" rx="26" ry="14" className="fill-grey-400 dark:fill-night-400" />
      <ellipse cx="28" cy="20" rx="26" ry="14" className="fill-grey-200 dark:fill-night-200" />
      <ellipse cx="20" cy="14" rx="8" ry="3" className="fill-white/50" />
      <text x="28" y="26" textAnchor="middle" className="fill-grey-700 font-heading text-[16px] font-black dark:fill-night-800">{n}</text>
    </svg>
  );
}

/** A syllable tile from Ilinca's words: Romanian syllables in any interface language (lang marks them so). */
export function Syllable({ text = 'MA', className, ...at }: Svg & { text?: string }) {
  return (
    <svg viewBox="0 0 56 44" lang="ro" className={className} focusable="false" {...box(at)}>
      <rect x="3" y="7" width="50" height="35" rx="9" className="fill-purple-600" />
      <rect x="3" y="3" width="50" height="35" rx="9" className="fill-purple-500" />
      <text x="28" y="28" textAnchor="middle" className="fill-white font-heading text-[17px] font-black tracking-wide">{text}</text>
    </svg>
  );
}

export function LeafToy({ className, ...at }: Svg) {
  return (
    <svg viewBox="0 0 44 44" className={className} focusable="false" {...box(at)}>
      <path d="M6 38 C 4 18, 18 4, 40 4 C 40 26, 26 40, 6 38Z" className="fill-green-400" />
      <path d="M8 36 C 16 26, 24 18, 34 10" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-green-600" />
    </svg>
  );
}

export function StarToy({ className, ...at }: Svg) {
  return (
    <svg viewBox="0 0 44 44" className={className} focusable="false" {...box(at)}>
      <path d="M22 3 L27.5 15.5 L41 16.6 L30.8 25.6 L34 39 L22 31.8 L10 39 L13.2 25.6 L3 16.6 L16.5 15.5Z" strokeLinejoin="round" strokeWidth="2.5" className="fill-gold-500 stroke-gold-600" />
      <path d="M17 18 L20 12" strokeWidth="2.4" strokeLinecap="round" className="stroke-white/70" />
    </svg>
  );
}

/** A small flower for the grass: five petals round a gold heart. */
export function Flower({ x, y, r = 4, petal }: { x: number; y: number; r?: number; petal: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={Math.cos((a * Math.PI) / 180) * r} cy={Math.sin((a * Math.PI) / 180) * r} r={r * 0.8} className={petal} />
      ))}
      <circle r={r * 0.6} className="fill-gold-500" />
    </g>
  );
}

/** The sky behind the island: a soft cloud of a shape, a rainbow, the sun (the moon at night) with turning rays. */
export function Sky({ still }: { still: boolean }) {
  return (
    <svg viewBox="0 0 400 320" className="absolute inset-0 size-full overflow-visible" focusable="false">
      <path d="M70 52 C 130 6, 268 0, 338 46 C 400 88, 404 200, 352 246 C 300 290, 110 292, 52 244 C -2 200, 8 98, 70 52Z" className="fill-blue-50 dark:fill-night-800" />
      <g fill="none" strokeLinecap="round" strokeWidth="10" className="opacity-55 dark:opacity-30">
        <path d="M70 228 A 130 130 0 0 1 330 228" className="stroke-red-200 dark:stroke-red-700" />
        <path d="M82 228 A 118 118 0 0 1 318 228" className="stroke-gold-200 dark:stroke-gold-700" />
        <path d="M94 228 A 106 106 0 0 1 306 228" className="stroke-green-100 dark:stroke-green-800" />
        <path d="M106 228 A 94 94 0 0 1 294 228" className="stroke-blue-100 dark:stroke-blue-800" />
      </g>
      <g transform="translate(332 66)">
        <g className={cn('origin-center [transform-box:fill-box] dark:hidden', !still && 'animate-turn')}>
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x="-3" y="-42" width="6" height="11" rx="3" transform={`rotate(${i * 30})`} className="fill-gold-500 dark:fill-night-400" />
          ))}
        </g>
        <circle r="24" className="fill-gold-500 dark:fill-night-100" />
        <circle cx="-8" cy="-8" r="7" className="fill-white/40 dark:fill-night-200" />
        {/* at night the moon: a few stars round it instead of the rays */}
        <g className="hidden fill-gold-200 dark:block">
          <circle cx="-40" cy="-18" r="2.4" /><circle cx="-30" cy="26" r="1.8" /><circle cx="30" cy="-34" r="2" /><circle cx="-60" cy="12" r="1.6" />
        </g>
      </g>
      <g className="fill-white dark:fill-night-700">
        <path d="M44 92 a 14 14 0 0 1 24 -10 a 18 18 0 0 1 32 6 a 11 11 0 0 1 2 22 h -56 a 9 9 0 0 1 -2 -18Z" />
        <path d="M250 30 a 10 10 0 0 1 17 -7 a 13 13 0 0 1 23 4 a 8 8 0 0 1 1 16 h -40 a 7 7 0 0 1 -1 -13Z" />
      </g>
    </svg>
  );
}

/** The floating island: a grassy top with flowers, earth and roots underneath. */
export function Island() {
  return (
    <svg viewBox="0 0 400 320" className="absolute inset-0 size-full overflow-visible" focusable="false">
      <ellipse cx="200" cy="318" rx="110" ry="6" className="fill-black/6 dark:fill-black/30" />
      <path d="M62 250 C 86 290, 150 312, 200 314 C 250 312, 314 290, 338 250 Z" className="fill-bronze-500" />
      <path d="M92 266 C 140 280, 260 280, 308 266 M128 290 C 170 298, 230 298, 272 290" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-bronze-600" />
      <path d="M150 304 q -2 12 4 18 M236 306 q 4 10 -2 16 M196 312 q 0 8 4 12" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-bronze-600" />
      <circle cx="116" cy="276" r="5" className="fill-grey-300 dark:fill-night-400" />
      <circle cx="280" cy="284" r="4" className="fill-grey-300 dark:fill-night-400" />
      <path d="M40 238 C 40 214, 110 202, 200 202 C 290 202, 360 214, 360 238 C 360 252, 330 258, 300 258 L 100 258 C 70 258, 40 252, 40 238Z" className="fill-green-400 dark:fill-green-700" />
      <path d="M50 230 C 66 212, 130 206, 200 206 C 270 206, 334 212, 350 230 C 326 220, 268 216, 200 216 C 132 216, 74 220, 50 230Z" className="fill-green-300 dark:fill-green-600" />
      <path d="M58 250 q 6 -10 10 0 q 6 -12 11 0 M318 248 q 6 -10 10 0 q 6 -12 11 0" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-green-600 dark:stroke-green-800" />
      <Flower x={70} y={236} petal="fill-pink-500" />
      <Flower x={96} y={248} r={3.4} petal="fill-white" />
      <Flower x={318} y={238} petal="fill-pink-500" />
      <Flower x={340} y={248} r={3.4} petal="fill-gold-200" />
    </svg>
  );
}

/* ---------- a little scene per game card (viewBox 300 × 176, the character stands in the middle) ---------- */

function Dots({ className }: Svg) {
  return (
    <g className={className}>
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={12 + (i % 10) * 31 + (Math.floor(i / 10) % 2) * 15} cy={14 + Math.floor(i / 10) * 26} r="2.4" />)}
    </g>
  );
}

/** Turns a toy about its own centre. */
const Tilt = ({ x, y, size, deg, children }: { x: number; y: number; size: number; deg: number; children: ReactNode }) => (
  <g transform={`rotate(${deg} ${x + size / 2} ${y + size / 2})`}>{children}</g>
);

const SCENES: Record<string, ReactNode> = {
  // Țup's path: grid tiles leading to the carrot, arrows on them
  'drumul-lui-tup': (
    <>
      <Dots className="fill-green-300/60 dark:fill-night-600" />
      {[[16, 126], [52, 126], [52, 90], [214, 126], [250, 126], [250, 90]].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="32" height="32" rx="8" strokeWidth="2" className="fill-white/70 stroke-green-300 dark:fill-night-700 dark:stroke-night-600" />
      ))}
      <path d="M24 142 h16 l-5 -5 m5 5 l-5 5 M68 134 v-16 l-5 5 m5 -5 l5 5 M222 142 h16 l-5 -5 m5 5 l-5 5" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-green-600" />
      <Tilt x={252} y={84} size={30} deg={16}><Carrot x={252} y={84} size={30} /></Tilt>
    </>
  ),
  // Martinel's scale: a beam with an apple and a number block, more blocks waiting
  'balanta-lui-martinel': (
    <>
      <Dots className="fill-blue-300/50 dark:fill-night-600" />
      <g className="fill-bronze-500"><rect x="245" y="96" width="6" height="56" rx="3" /><rect x="228" y="148" width="40" height="9" rx="4.5" /></g>
      <g transform="rotate(-9 248 96)">
        <rect x="212" y="93" width="72" height="6" rx="3" className="fill-bronze-600" />
        <path d="M216 99 l-7 16 h24 l-7 -16 M280 99 l-7 16 h24 l-7 -16" fill="none" strokeWidth="1.6" className="stroke-grey-400 dark:stroke-night-400" />
        <path d="M207 115 h28 a 14 6 0 0 1 -28 0Z M271 115 h28 a 14 6 0 0 1 -28 0Z" className="fill-gold-500" />
        <Apple x={210} y={92} size={22} />
        <NumberBlock n={2} x={274} y={93} size={22} />
      </g>
      <Tilt x={18} y={110} size={34} deg={-8}><NumberBlock n={3} x={18} y={110} size={34} /></Tilt>
      <NumberBlock n={5} x={52} y={130} size={26} />
    </>
  ),
  // Țup's stepping stones over the stream, one missing
  'pietrele-lui-tup': (
    <>
      <path d="M-10 136 C 60 120, 120 150, 180 134 C 230 122, 270 144, 310 132 V180 H-10Z" className="fill-blue-300/70 dark:fill-blue-800/60" />
      <path d="M22 158 q 10 -6 20 0 M226 162 q 10 -6 20 0 M262 152 q 8 -5 16 0" fill="none" strokeWidth="2.4" strokeLinecap="round" className="stroke-white/80 dark:stroke-blue-300/50" />
      <Stone n={1} x={10} y={122} size={38} />
      <Stone n={2} x={52} y={134} size={38} />
      <Stone n={4} x={212} y={132} size={38} />
      <Stone n={5} x={254} y={120} size={38} />
      <circle cx="268" cy="34" r="15" className="fill-gold-200 dark:fill-night-600" />
    </>
  ),
  // Martinel's beads: a mărțișor thread across the top, a few loose beads
  'margelele-lui-martinel': (
    <>
      <Dots className="fill-purple-200/70 dark:fill-night-600" />
      <Beads x={44} y={4} size={80} />
      <Beads x={206} y={10} size={84} />
      {[[36, 146, 'fill-red-500 stroke-red-600'], [58, 154, 'fill-white stroke-grey-200'], [244, 150, 'fill-red-500 stroke-red-600'], [266, 140, 'fill-white stroke-grey-200']].map(([x, y, c]) => (
        <circle key={`${x}`} cx={x} cy={y} r="7.5" strokeWidth="1.5" className={c as string} />
      ))}
    </>
  ),
  // Ilinca's words: syllable tiles and claps
  'cuvintele-ilincai': (
    <>
      <Dots className="fill-red-200/70 dark:fill-night-600" />
      <Tilt x={58} y={34} size={44} deg={-8}><Syllable text="MĂ" x={58} y={34} size={44} /></Tilt>
      <Tilt x={20} y={106} size={40} deg={6}><Syllable text="RU" x={20} y={106} size={40} /></Tilt>
      <Tilt x={236} y={52} size={44} deg={7}><Syllable text="PO" x={236} y={52} size={44} /></Tilt>
      <Tilt x={226} y={112} size={40} deg={-5}><Syllable text="IA" x={226} y={112} size={40} /></Tilt>
      <path d="M112 46 l 7 -7 M116 58 l 10 -2 M106 34 l 2 -9 M222 42 l -7 -7 M216 52 l -10 -2" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-red-500" />
    </>
  ),
  // Ilinca's garden: leaves to eat in order, flowers
  'gradina-ilincai': (
    <>
      <Dots className="fill-gold-500/30 dark:fill-night-600" />
      <Tilt x={14} y={104} size={38} deg={-14}><LeafToy x={14} y={104} size={38} /></Tilt>
      <Tilt x={58} y={128} size={30} deg={10}><LeafToy x={58} y={128} size={30} /></Tilt>
      <Tilt x={240} y={100} size={38} deg={12}><LeafToy x={240} y={100} size={38} /></Tilt>
      <Tilt x={210} y={132} size={28} deg={-10}><LeafToy x={210} y={132} size={28} /></Tilt>
      <Flower x={40} y={44} r={6} petal="fill-pink-500" />
      <Flower x={262} y={40} r={6} petal="fill-white" />
      <Flower x={92} y={70} r={4} petal="fill-white" />
    </>
  ),
};

/** A game card's backdrop: its toys around the middle, where the host stands. */
export function GameScene({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 300 176" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" focusable="false">
      {SCENES[id] ?? null}
    </svg>
  );
}
