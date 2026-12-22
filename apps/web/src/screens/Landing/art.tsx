import type { ReactNode } from 'react';
import { cn } from '@poiana/ui';

/*
 * The landing's drawings (D-127): the toys of the games (a number block, a mărțișor of beads, a carrot, an apple, a
 * stepping stone, a syllable tile, a star), the floating island the cast stands on and a little scene per game card.
 * Plain vector shapes painted with the palette's classes, so light and dark follow the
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
      <path d="M11 17 C 9 20, 9 24, 10 27" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-red-200" />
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

/** One scene per game, by the key its registry entry names (`landing.scene`, games/registry.ts). */
const SCENES: Record<string, ReactNode> = {
  // Snake: the snake turning in rounded right angles on the right, heading for an apple; another apple waits on the left
  sarpele: (
    <>
      <Dots className="fill-green-300/60 dark:fill-night-600" />
      <path d="M274 152 H226 a12 12 0 0 1 -12 -12 V124 a12 12 0 0 1 12 -12 H246" fill="none" strokeWidth="15" strokeLinecap="round" className="stroke-green-300" />
      <g className="fill-green-500"><circle cx="262" cy="152" r="3" /><circle cx="240" cy="152" r="3" /><circle cx="217" cy="143" r="3" /><circle cx="222" cy="116" r="3" /></g>
      <circle cx="247" cy="112" r="10.5" className="fill-green-300" />
      <circle cx="250.4" cy="108" r="2.2" fill="#1C2A36" /><circle cx="250.4" cy="116" r="2.2" fill="#1C2A36" />
      <Tilt x={266} y={52} size={26} deg={12}><Apple x={266} y={52} size={26} /></Tilt>
      <Tilt x={26} y={116} size={34} deg={-10}><Apple x={26} y={116} size={34} /></Tilt>
    </>
  ),
  // the Highway: a stretch of road on the right with the lime car on it, a carrot ahead of it and another on the left
  autostrada: (
    <>
      <Dots className="fill-blue-300/50 dark:fill-night-600" />
      <path d="M204 114h96v52h-96a8 8 0 0 1-8-8v-36a8 8 0 0 1 8-8z" className="fill-[#dbdbdb] dark:fill-night-600" />
      <path d="M262 140h14M288 140h12" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-white dark:stroke-night-400" />
      <g transform="translate(-62 -48) scale(1.25) rotate(-8 236 150)">
        <path d="M222 141.600h7v2.600h-7zM241 141.600h7v2.600h-7zM222 157.800h7v2.600h-7zM241 157.800h7v2.600h-7z" fill="#0C171C" />
        <rect x="216" y="143" width="38" height="16" rx="5.600" className="fill-green-300" />
        <rect x="225" y="145.400" width="18" height="11.200" rx="3.200" fill="#14303F" />
        <rect x="228.600" y="147" width="9" height="8" rx="2.200" className="fill-green-100" />
        <ellipse cx="225" cy="147.600" rx="8" ry="2.200" transform="rotate(15 225 147.600)" fill="#F0D9B8" />
        <ellipse cx="225" cy="154.400" rx="8" ry="2.200" transform="rotate(-15 225 154.400)" fill="#F0D9B8" />
        <circle cx="233.400" cy="151" r="3.600" fill="#F0D9B8" />
      </g>
      <Tilt x={268} y={62} size={26} deg={-30}><Carrot x={268} y={62} size={26} /></Tilt>
      <Tilt x={22} y={112} size={34} deg={-18}><Carrot x={22} y={112} size={34} /></Tilt>
    </>
  ),
  // the Rocket: the lime rocket climbing on the right with both thrusters lit, fireflies ahead of it and one on the left
  racheta: (
    <>
      <Dots className="fill-purple-200/70 dark:fill-night-600" />
      <g transform="translate(246 112) rotate(28) scale(1.9)">
        <path d="M-12.900 12c-.9 5 .9 10.500 3 14 2.100-3.500 3.900-9 3-14zM6.900 12c-.9 5 .9 10.500 3 14 2.100-3.500 3.900-9 3-14z" className="fill-orange-500" />
        <path d="M-11.500 12c-.5 3 .5 6 1.600 8 1.100-2 2.100-5 1.600-8zM8.300 12c-.5 3 .5 6 1.600 8 1.100-2 2.100-5 1.600-8z" className="fill-gold-200" />
        <ellipse cx="-3.400" cy="-18.500" rx="2.500" ry="7.500" transform="rotate(-14 -3.400 -18.500)" fill="#F0D9B8" />
        <ellipse cx="3.400" cy="-18.500" rx="2.500" ry="7.500" transform="rotate(14 3.400 -18.500)" fill="#F0D9B8" />
        <path d="M-12.600 9h5.400v4h-5.400zM7.200 9h5.400v4H7.200z" fill="#0C171C" />
        <rect x="-13.800" y=".600" width="7.800" height="10.200" rx="3" className="fill-green-700 dark:fill-green-500" />
        <rect x="6" y=".600" width="7.800" height="10.200" rx="3" className="fill-green-700 dark:fill-green-500" />
        <path d="M-8.100 9V-4.200C-8.100-12-3.600-16.200 0-16.200S8.100-12 8.100-4.200V9c0 2.400-1.200 3.600-3.600 3.600h-9c-2.400 0-3.600-1.200-3.600-3.600z" className="fill-green-300" />
        <circle cx="0" cy="-3" r="4.900" fill="#14303F" />
        <circle cx="0" cy="-2.100" r="3.100" fill="#F0D9B8" />
      </g>
      {[[262, 44, 8], [38, 126, 12], [96, 38, 6]].map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r={r! * 2} className="fill-gold-200 dark:fill-gold-500/25" />
          <circle cx={x} cy={y} r={r} className="fill-gold-500" />
        </g>
      ))}
    </>
  ),
  // the Hills: the lime car climbing a green hillside on the right with an acorn ahead of it, and another acorn on the left
  dealuri: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      <path d="M176 176c40-10 84-36 124-72v72z" className="fill-green-500 dark:fill-green-700" />
      <g transform="translate(244 124) rotate(-33) scale(2.1)">
        <ellipse cx="-3.400" cy="-9.300" rx="1.300" ry="3.900" transform="rotate(-34 -3.400 -9.300)" fill="#F0D9B8" />
        <ellipse cx="-.800" cy="-9.900" rx="1.300" ry="3.900" transform="rotate(-12 -.800 -9.900)" fill="#F0D9B8" />
        <path d="M-9.300 2V-.600l3.100-.600 1.600-4.500h6.500l3.500 4.500 3.900 1V2z" strokeWidth="2.600" strokeLinejoin="round" className="fill-green-300 stroke-green-300" />
        <path d="M-4.300-2.300l.9-2.600h4.400l2 2.600z" fill="#14303F" stroke="#14303F" strokeWidth=".900" strokeLinejoin="round" />
        <circle cx="-.500" cy="-3.300" r="1.550" fill="#F0D9B8" />
        <circle cx="-6.800" cy="4.800" r="4.100" fill="#0C171C" />
        <circle cx="6.800" cy="4.800" r="4.100" fill="#0C171C" />
        <circle cx="-6.800" cy="4.800" r="1.900" fill="#E9E9E9" />
        <circle cx="6.800" cy="4.800" r="1.900" fill="#E9E9E9" />
      </g>
      {[[268, 46, 2.3, 16], [40, 128, 3, -14]].map(([x, y, k, deg]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
          <path d="M-3.200-.800C-3.200 2.900-1 4.900 0 5.300 1 4.900 3.200 2.900 3.200-.800z" className="fill-orange-500" />
          <path d="M-4.100-.400C-4.100-3.900-1.800-4.900 0-4.900s4.100 1 4.100 4.500c0 .5-.3.700-.8.700h-6.600c-.5 0-.8-.2-.8-.7z" className="fill-orange-700" />
          <rect x="-.500" y="-6.300" width="1" height="2" rx=".400" className="fill-orange-700" />
        </g>
      ))}
    </>
  ),
  // the Jet Car: the lime car from above on the right, Martinel at the wheel, leaning with both thrusters lit, a strawberry ahead of it and one on the left
  bolidul: (
    <>
      <Dots className="fill-red-500/20 dark:fill-night-600" />
      <g transform="translate(246 116) rotate(26) scale(2.1)">
        <path d="M-8.600 9.500c-.9 4 .4 8 2.100 10.500 1.700-2.500 3-6.500 2.100-10.500zM4.400 9.500c-.9 4 .4 8 2.100 10.500 1.700-2.500 3-6.500 2.100-10.500z" className="fill-orange-500" />
        <path d="M-7.500 9.500c-.5 2.400.2 4.600 1 6.100.8-1.500 1.500-3.700 1-6.100zM5.500 9.500c-.5 2.400.2 4.600 1 6.100.8-1.500 1.500-3.700 1-6.100z" className="fill-gold-200" />
        <path d="M-8.400 8.200h3.800v2.600h-3.800zM4.600 8.200h3.800v2.600H4.600z" fill="#0C171C" />
        <rect x="-9.600" y=".600" width="6" height="9" rx="2.400" className="fill-green-700 dark:fill-green-500" />
        <rect x="3.600" y=".600" width="6" height="9" rx="2.400" className="fill-green-700 dark:fill-green-500" />
        <rect x="-6.200" y="-12.500" width="12.400" height="22.500" rx="4.800" className="fill-green-300" />
        <rect x="-4.600" y="-6.800" width="9.200" height="11.600" rx="2.600" fill="#14303F" />
        <circle cx="-2.500" cy="-.800" r="1.500" fill="#AA572A" />
        <circle cx="2.500" cy="-.800" r="1.500" fill="#AA572A" />
        <circle cx="0" cy="-2.200" r="2.900" fill="#C07F41" />
        <ellipse cx="0" cy="-3.900" rx="1.400" ry="1.150" fill="#E5AE7C" />
      </g>
        <g key="266-44" transform="translate(266 44) rotate(14) scale(2.4)">
          <path d="M0 6.2C-3 4.400-5.800 1-5.100-2.200-4.500-4.800-1.300-5 0-3.400 1.300-5 4.500-4.800 5.100-2.200 5.800 1 3 4.400 0 6.200Z" className="fill-red-500" />
          <ellipse cx="-2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="0" cy="2.200" rx=".500" ry=".750" className="fill-gold-200" />
          <path d="M-4.200-3.700c1.500-1.500 3-1.500 4.200-.300 1.200-1.200 2.700-1.200 4.200.300-1.500.900-2.900.900-4.200.200-1.300.700-2.700.700-4.200-.200Z" className="fill-green-500" />
        </g>
        <g key="40-128" transform="translate(40 128) rotate(-12) scale(3)">
          <path d="M0 6.2C-3 4.400-5.800 1-5.100-2.200-4.500-4.800-1.300-5 0-3.400 1.300-5 4.500-4.800 5.100-2.200 5.800 1 3 4.400 0 6.200Z" className="fill-red-500" />
          <ellipse cx="-2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="2.200" cy="-.400" rx=".500" ry=".750" className="fill-gold-200" />
          <ellipse cx="0" cy="2.200" rx=".500" ry=".750" className="fill-gold-200" />
          <path d="M-4.200-3.700c1.500-1.500 3-1.500 4.200-.300 1.200-1.200 2.700-1.200 4.200.300-1.500.900-2.900.900-4.200.200-1.300.700-2.700.700-4.200-.200Z" className="fill-green-500" />
        </g>
    </>
  ),
  // the Little Cloud: a tree on the right with its bough above it and the way between them, and raindrops in the sky
  norisor: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      <rect x="252" y="0" width="9" height="34" rx="3" className="fill-orange-700" />
      <circle cx="256" cy="40" r="17" className="fill-green-500 dark:fill-green-700" />
      <rect x="251" y="128" width="10" height="52" rx="3" className="fill-orange-700" />
      <circle cx="256" cy="124" r="21" className="fill-green-500 dark:fill-green-700" />
      <circle cx="249" cy="116" r="8" className="fill-green-300 dark:fill-green-500" />
      <g transform="translate(214 84) rotate(10) scale(2.2)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" className="fill-blue-100 dark:fill-blue-300" />
      </g>
      <g transform="translate(42 120) rotate(-12) scale(2.8)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" className="fill-blue-100 dark:fill-blue-300" />
      </g>
      <g transform="translate(92 40) rotate(8) scale(1.8)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
        <ellipse cx="-1.700" cy="1.700" rx=".850" ry="1.500" transform="rotate(22 -1.700 1.700)" className="fill-blue-100 dark:fill-blue-300" />
      </g>
    </>
  ),
  // Pairs (D-163): on the right a card face down with the flower every back wears and one turned up with a carrot, in a
  // found pair's gold; on the left its partner, the same carrot
  perechile: (
    <>
      <Dots className="fill-pink-500/20 dark:fill-night-600" />
      <g transform="translate(230 118) rotate(-10)">
        <rect x="-21" y="-25" width="42" height="54" rx="9" className="fill-green-700" />
        <rect x="-21" y="-29" width="42" height="54" rx="9" className="fill-green-500" />
        <g className="fill-green-300"><circle cx="0" cy="-11" r="6.500" /><circle cx="8" cy="-2" r="6.500" /><circle cx="0" cy="7" r="6.500" /><circle cx="-8" cy="-2" r="6.500" /></g>
        <circle cx="0" cy="-2" r="5" className="fill-green-100" />
      </g>
      {[[264, 66, 12, 0.92], [44, 112, -12, 1.15]].map(([x, y, deg, k]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
          <rect x="-21" y="-25" width="42" height="54" rx="9" className="fill-gold-600" />
          <rect x="-21" y="-29" width="42" height="54" rx="9" className="fill-gold-500" />
          <rect x="-16.500" y="-24.500" width="33" height="45" rx="6" className="fill-white dark:fill-night-700" />
          <g transform="rotate(28)">
            <ellipse cx="-3.500" cy="-14" rx="2.400" ry="5.500" transform="rotate(-28 -3.500 -14)" className="fill-green-500" />
            <ellipse cx="3.500" cy="-14" rx="2.400" ry="5.500" transform="rotate(28 3.500 -14)" className="fill-green-500" />
            <path d="M-8-7C-8-12 8-12 8-7C8 1 2.500 11 0 16C-2.500 11-8 1-8-7Z" className="fill-orange-500" />
          </g>
        </g>
      ))}
    </>
  ),
  // the Dash (D-165): the path running away behind the host, a log to jump on the left, a low bough in leaf on the
  // right to slide under, and carrots
  goana: (
    <>
      <Dots className="fill-green-500/20 dark:fill-night-600" />
      <path d="M139 98h22l46 78H93z" className="fill-orange-300/45 dark:fill-night-700" />
      <g transform="translate(50 142) rotate(-6)">
        <rect x="-36" y="-12" width="62" height="24" rx="12" className="fill-orange-700" />
        <circle cx="26" cy="0" r="12" className="fill-orange-500" />
        <circle cx="26" cy="0" r="5.500" className="fill-orange-300" />
      </g>
      <rect x="262" y="40" width="9" height="136" rx="3" className="fill-orange-700" />
      <rect x="212" y="42" width="58" height="8" rx="4" className="fill-orange-700" />
      <circle cx="222" cy="55" r="12" className="fill-green-500 dark:fill-green-700" />
      <circle cx="245" cy="57" r="14" className="fill-green-500 dark:fill-green-700" />
      <circle cx="235" cy="49" r="7" className="fill-green-300 dark:fill-green-500" />
      {[[246, 124, 1.9, -24], [84, 52, 1.5, 18]].map(([x, y, k, deg]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${deg}) scale(${k})`}>
          <path d="M-3-7.400c.3-2.400 1-3.600 1.600-3.600.5 0 1 .8 1.400 2 .4-1.200.9-2 1.400-2 .6 0 1.300 1.200 1.600 3.600z" className="fill-green-500" />
          <path d="M-4.300-6c2.800-1.700 5.800-1.700 8.600 0C3.600.2 2 5.200.8 8.600c-.3.900-1.300.900-1.600 0C-2 5.200-3.600.2-4.300-6z" className="fill-orange-500" />
        </g>
      ))}
    </>
  ),
  // Patches (D-164): on the right a corner of Ilinca's plot, its top bed full and in bloom; a patch of seedlings on its
  // way to it above, and another on the left
  peticele: (
    <>
      <Dots className="fill-orange-300/40 dark:fill-night-600" />
      <rect x="206" y="98" width="100" height="86" rx="14" className="fill-orange-600/60 dark:fill-night-900" />
      <rect x="206" y="94" width="100" height="86" rx="14" className="fill-orange-300/70 dark:fill-night-700" />
      {[[0, 0, 'green'], [1, 0, 'green'], [2, 0, 'green'], [0, 1, 'blue'], [2, 1, 'pink'], [0, 2, 'blue'], [1, 2, 'blue']].map(([cx, cy, tone]) => (
        <g key={`${cx}-${cy}`} transform={`translate(${214 + Number(cx) * 28} ${102 + Number(cy) * 28})`}>
          <rect width="25" height="25" rx="6" className={tone === 'green' ? 'fill-green-700' : tone === 'blue' ? 'fill-blue-700' : 'fill-pink-600'} />
          <rect width="25" height="20" rx="6" className={tone === 'green' ? 'fill-green-500' : tone === 'blue' ? 'fill-blue-500' : 'fill-pink-500'} />
        </g>
      ))}
      <rect x="242" y="130" width="25" height="25" rx="6" className="fill-orange-600/30 dark:fill-night-800" />
      <Flower x={254.500} y={110} r={5} petal="fill-white" />
      <g transform="translate(262 46) rotate(-12)">
        {[[0, 0], [22, 0]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <rect width="20" height="20" rx="5" className="fill-orange-700" />
            <rect width="20" height="16" rx="5" className="fill-orange-500" />
          </g>
        ))}
      </g>
      <g transform="translate(22 104) rotate(10)">
        {[[0, 0], [0, 25], [25, 25]].map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
            <rect width="23" height="23" rx="6" className="fill-purple-700" />
            <rect width="23" height="18.500" rx="6" className="fill-purple-500" />
          </g>
        ))}
      </g>
    </>
  ),
  // the Baskets (D-166): on the right a straw basket with a carrot, a strawberry and a raindrop standing up out of it;
  // on the left a water lily on its pad, Oac's favourite, waiting for its basket
  cosurile: (
    <>
      <Dots className="fill-purple-300/40 dark:fill-night-600" />
      <g transform="translate(232 70) rotate(-16)">
        <path d="M0 0c4-8 9-12 15-13M0 0c0-8 2-12 6-15" fill="none" strokeWidth="5" strokeLinecap="round" className="stroke-green-500" />
        <path d="M0 52C-6 40-14 24-12 14-11 6-6 2 0 2S11 6 12 14C14 24 6 40 0 52Z" className="fill-orange-500" />
      </g>
      <g transform="translate(258 78) scale(1.6)">
        <path d="M0 15C-7 11-12 4-11-3-10-8-5-9 0-6 5-9 10-8 11-3 12 4 7 11 0 15Z" className="fill-red-500" />
        <path d="M-7-7c3-3 5-3 7-1 2-2 4-2 7 1-3 1-5 1-7 0-2 1-4 1-7 0Z" className="fill-green-500" />
      </g>
      <g transform="translate(284 92) rotate(14) scale(2.3)">
        <path d="M0-6.300C1.600-2.800 4.700-.600 4.700 1.900a4.700 4.700 0 0 1-9.400 0C-4.700-.600-1.600-2.800 0-6.300Z" className="fill-blue-500" />
      </g>
      <path d="M210 114h96l-8 52a10 10 0 0 1-10 8h-60a10 10 0 0 1-10-8z" className="fill-orange-600/60 dark:fill-night-900" />
      <path d="M210 110h96l-8 52a10 10 0 0 1-10 8h-60a10 10 0 0 1-10-8z" className="fill-orange-300 dark:fill-night-700" />
      <rect x="216" y="128" width="84" height="6" rx="3" className="fill-orange-500/50 dark:fill-night-600" />
      <rect x="220" y="146" width="76" height="6" rx="3" className="fill-orange-500/50 dark:fill-night-600" />
      <rect x="204" y="106" width="108" height="12" rx="6" className="fill-orange-500 dark:fill-orange-700" />
      <g transform="translate(46 132) scale(1.15)">
        <ellipse cx="0" cy="14" rx="30" ry="9" className="fill-green-500 dark:fill-green-700" />
        <path d="M-26-4C-12-4-2 4 0 13-14 15-24 7-26-4ZM26-4C12-4 2 4 0 13 14 15 24 7 26-4Z" className="fill-purple-600" />
        <path d="M-15-17C-4-13 2 0 0 13-11 9-17-4-15-17ZM15-17C4-13-2 0 0 13 11 9 17-4 15-17Z" className="fill-purple-500" />
        <path d="M0-24C8-12 8 4 0 13-8 4-8-12 0-24Z" className="fill-purple-200" />
      </g>
    </>
  ),
  // the Wall (D-184): on the right three rows of toy blocks with one knocked out; on the left the plank with
  // the ball on its way up
  zidul: (
    <>
      <Dots className="fill-blue-300/40 dark:fill-night-600" />
      {[[204, 34, 'fill-red-500', 'fill-red-700'], [240, 34, 'fill-gold-500', 'fill-gold-600'], [276, 34, 'fill-blue-500', 'fill-blue-700'], [204, 56, 'fill-green-500', 'fill-green-700'], [276, 56, 'fill-purple-500', 'fill-purple-700'], [222, 78, 'fill-orange-500', 'fill-orange-700'], [258, 78, 'fill-red-500', 'fill-red-700']].map(([x, y, face, edge]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={(y as number) + 4} width="32" height="16" rx="5" className={edge as string} />
          <rect x={x} y={y} width="32" height="16" rx="5" className={face as string} />
        </g>
      ))}
      <path d="M52 132 86 84" fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray="0.1 11" className="stroke-blue-300 dark:stroke-night-600" />
      <circle cx="92" cy="76" r="9" className="fill-white dark:fill-night-100" />
      <rect x="14" y="146" width="74" height="14" rx="7" className="fill-orange-700" />
      <rect x="14" y="141" width="74" height="14" rx="7" className="fill-orange-500" />
    </>
  ),
};

/** The scenes there are, for the registry's test: every game's `landing.scene` must be one of them. */
export const SCENE_IDS: readonly string[] = Object.keys(SCENES);

/** A game card's backdrop: its toys around the middle, where the host stands. */
export function GameScene({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 300 176" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" focusable="false">
      {SCENES[id] ?? null}
    </svg>
  );
}
