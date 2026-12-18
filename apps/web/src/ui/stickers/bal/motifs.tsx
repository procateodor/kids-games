import { circle, ellipse, Ground, HI, Part, painted, rrect } from '../paint';

/* Five more motifs of „Balanța lui Martinel” (D-120), soft-3D like the other motifs (paint.tsx): the giant pumpkin,
   the apple basket, Martinel's honey pot, a brass weight and a plum branch, for the stretches past the first fifteen
   levels. */

/** `giant-pumpkin`: the fair's giant pumpkin, ribbed and round, with a curly stem and a leaf. */
export const GiantPumpkin = painted(() => (
  <g>
    <Ground cy={86} rx={38} ry={4.5} />
    <Part d="M50 30 C 22 26, 8 46, 9 62 C 10 80, 28 88, 50 87 C 72 88, 90 80, 91 62 C 92 46, 78 26, 50 30 Z" fill="var(--carrot-700)" />
    <Part d="M50 30 C 34 29, 24 46, 25 62 C 26 78, 36 87, 50 87 C 64 87, 74 78, 75 62 C 76 46, 66 29, 50 30 Z" fill="var(--carrot-500)" line={false} />
    <Part d="M50 30 C 44 31, 40 46, 41 62 C 42 78, 46 87, 50 87 C 54 87, 58 78, 59 62 C 60 46, 56 31, 50 30 Z" fill="var(--carrot-500)" line={false} />
    <path d="M41 62 C 42 78, 46 87, 50 87 M59 62 C 58 78, 54 87, 50 87 M25 62 C 26 78, 36 87, 50 87 M75 62 C 74 78, 64 87, 50 87" stroke="var(--carrot-700)" strokeWidth="1.6" fill="none" />
    <path d="M49 31 C 48 23, 50 17, 56 14" stroke="var(--wood-800)" strokeWidth="5" strokeLinecap="round" fill="none" />
    <path d="M56 15 C 63 11, 68 17, 63 21" stroke="var(--leaf-500)" strokeWidth="2" strokeLinecap="round" fill="none" />
    <Part d="M38 29 C 31 18, 42 14, 47 22 C 45 27, 42 29, 38 29 Z" fill="var(--leaf-500)" />
    <path d="M20 50 C 22 42, 28 37, 35 35" stroke={HI} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
  </g>
));

/** `apple-basket`: a wicker basket brimming with red apples. */
export const AppleBasket = painted(() => (
  <g>
    <Ground cy={88} rx={36} ry={4.5} />
    <path d="M22 50 C 22 24, 78 24, 78 50" stroke="var(--wood-600)" strokeWidth="5" strokeLinecap="round" fill="none" />
    {[[34, 46], [50, 42], [66, 46], [42, 52], [58, 52]].map(([x, y]) => (
      <g key={`${x}-${y}`}>
        <Part d={circle(x!, y!, 9)} fill="var(--apple-500)" />
        <path d={ellipse(x! - 3, y! - 3, 2, 3)} fill={HI} opacity="0.6" />
      </g>
    ))}
    <Part d="M14 54 H86 L78 84 C 77 87, 74 88, 71 88 H29 C 26 88, 23 87, 22 84 Z" fill="var(--wood-400)" />
    <path d="M18 64 H82 M20 74 H80" stroke="var(--wood-600)" strokeWidth="2" opacity="0.7" />
    <path d="M30 56 L 32 86 M42 56 L 43 87 M58 56 L 57 87 M70 56 L 68 86" stroke="var(--wood-600)" strokeWidth="1.6" opacity="0.5" />
    <Part d={rrect(11, 50, 78, 8, 4)} fill="var(--wood-600)" />
  </g>
));

/** `honey-pot`: Martinel's honey pot, a round clay jar with a dripping lid of honey and a wooden dipper. */
export const HoneyPot = painted(() => (
  <g>
    <Ground cy={88} rx={30} ry={4.5} />
    <path d="M62 30 L 76 10" stroke="var(--wood-600)" strokeWidth="4" strokeLinecap="round" />
    <Part d={rrect(71, 5, 10, 8, 4)} fill="var(--wood-400)" />
    <Part d="M30 36 C 18 44, 16 64, 22 76 C 27 85, 38 88, 50 88 C 62 88, 73 85, 78 76 C 84 64, 82 44, 70 36 Z" fill="var(--earth-500)" />
    <Part d={rrect(26, 28, 48, 11, 5.5)} fill="var(--earth-700)" />
    <Part d="M27 34 C 27 30, 73 30, 73 34 C 73 38, 68 39, 66 44 C 64 48, 61 46, 61 41 C 60 38, 50 39, 48 41 C 47 48, 42 50, 41 44 C 40 39, 30 40, 29 38 Z" fill="var(--sun-400)" />
    <Part d={rrect(36, 56, 28, 18, 6)} fill="var(--cream-100)" line={false} />
    <path d="M44 66 C 44 62, 48 61, 50 64 C 52 61, 56 62, 56 66 C 56 69, 52 71, 50 72 C 48 71, 44 69, 44 66 Z" fill="var(--apple-500)" />
    <path d="M24 56 C 25 48, 29 43, 34 40" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.45" />
  </g>
));

/** `brass-weight`: a shiny brass scale weight with a ring on top, as the old orchard scales used. */
export const BrassWeight = painted(() => (
  <g>
    <Ground cy={88} rx={32} ry={4.5} />
    <path d={`${circle(50, 22, 9)}`} fill="none" stroke="var(--sun-600)" strokeWidth="5" />
    <Part d={rrect(43, 28, 14, 10, 3)} fill="var(--sun-600)" />
    <Part d="M34 38 H66 C 70 38, 72 40, 73 44 L 82 80 C 83 85, 80 88, 75 88 H25 C 20 88, 17 85, 18 80 L 27 44 C 28 40, 30 38, 34 38 Z" fill="var(--sun-400)" />
    <path d="M24 78 H76" stroke="var(--sun-600)" strokeWidth="2.4" opacity="0.7" />
    <path d="M44 52 V68 M44 60 L 54 52 M47 58 L 55 68" stroke="var(--wood-800)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M30 70 C 31 58, 33 49, 36 44" stroke={HI} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.6" />
  </g>
));

/** `plum-branch`: two dusky plums hanging from a leafy twig. */
export const PlumBranch = painted(() => (
  <g>
    <Ground cy={88} rx={30} ry={4} />
    <path d="M12 22 C 30 16, 56 14, 88 20" stroke="var(--wood-600)" strokeWidth="5" strokeLinecap="round" fill="none" />
    <Part d="M54 18 C 64 4, 80 6, 84 12 C 76 20, 64 22, 54 18 Z" fill="var(--leaf-500)" />
    <Part d="M24 20 C 16 8, 6 12, 6 18 C 12 24, 20 24, 24 20 Z" fill="var(--grass-500)" />
    <path d="M36 20 L 34 34 M62 18 L 64 40" stroke="var(--wood-800)" strokeWidth="2.4" strokeLinecap="round" />
    <Part d="M34 34 C 22 34, 16 46, 18 58 C 20 70, 28 76, 36 76 C 46 76, 52 66, 50 54 C 49 42, 44 34, 34 34 Z" fill="var(--violet-600)" />
    <Part d="M64 40 C 52 40, 46 52, 48 64 C 50 78, 58 86, 66 86 C 76 86, 84 76, 82 62 C 80 50, 74 40, 64 40 Z" fill="var(--violet-500)" />
    <path d="M34 36 C 30 48, 31 64, 36 75 M64 42 C 60 56, 61 72, 66 85" stroke="var(--violet-700)" strokeWidth="1.6" fill="none" opacity="0.6" />
    <path d={`${ellipse(26, 46, 2.4, 4.6)}${ellipse(57, 52, 2.6, 5)}`} fill={HI} opacity="0.55" />
  </g>
));
