import { circle, ellipse, Ground, HI, Part, painted } from '../paint';

/*
 * The sticker motifs of „Cuvintele Ilincăi” (games plan §2.B), in the stickers' soft-3D paint (paint.tsx), each in a
 * 0…100 box: Ilinca the caterpillar, a syllable leaf, a pear, a garden snail and the butterfly wing she grows at the end.
 */
const SEGS: Array<[number, number, number]> = [[22, 66, 11], [38, 63, 13], [56, 60, 14]];

/** `caterpillar`: Ilinca, three green segments with sun-yellow spots, her head raised, antennae up. */
export const Caterpillar = painted(() => (
  <g>
    <Ground cy={82} rx={34} ry={4} />
    {SEGS.map(([x, y, r]) => (
      <g key={x}>
        <path d={`${ellipse(x - 5, y + r - 1, 3.6, 3)}${ellipse(x + 5, y + r - 1, 3.6, 3)}`} fill="var(--grass-700)" />
        <Part d={circle(x, y, r)} fill="var(--grass-400)" />
        <path d={circle(x - 2, y - r * 0.55, 2.2)} fill="var(--sun-400)" />
      </g>
    ))}
    <path d="M70 34 C 68 24, 64 18, 60 16 M80 34 C 82 24, 86 18, 90 16" stroke="var(--grass-700)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <path d={`${circle(60, 15, 3.6)}${circle(90, 15, 3.6)}`} fill="var(--sun-400)" />
    <Part d={circle(76, 44, 17)} fill="var(--grass-300)" />
    <path d={`${ellipse(70, 43, 3, 3.8)}${ellipse(82, 43, 3, 3.8)}`} fill="var(--ink-900)" />
    <path d={`${circle(69, 41.6, 1.1)}${circle(81, 41.6, 1.1)}`} fill="var(--white)" />
    <path d={`${ellipse(65, 51, 4, 2.6)}${ellipse(87, 51, 4, 2.6)}`} fill="var(--sun-400)" opacity="0.85" />
    <path d="M72 52 Q 76 56, 80 52" stroke="var(--ink-900)" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d={ellipse(70, 34, 5, 2.6)} fill={HI} opacity="0.6" />
  </g>
));

/** `leaf`: a syllable leaf with „SI” written on it. */
export const Leaf = painted(() => (
  <g>
    <Ground cy={86} rx={30} ry={4} />
    <Part d="M16 80 C 8 50, 30 18, 86 16 C 88 54, 64 82, 22 84 Z" fill="var(--grass-300)" />
    <path d="M20 80 L 30 70 M78 26 L 86 18" stroke="var(--grass-700)" strokeWidth="3" strokeLinecap="round" />
    <path d="M34 30 C 46 24, 60 22, 72 22" stroke={HI} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.6" />
    <text x="51" y="58" textAnchor="middle" fill="var(--ink-900)" style={{ font: '800 26px/1 var(--font-display)' }}>SI</text>
  </g>
));

/** `pear`: a ripe pear with its stalk and a leaf. */
export const Pear = painted(() => (
  <g>
    <Ground cy={88} rx={22} ry={4} />
    <Part d="M50 18 C 42 18, 40 30, 38 38 C 24 44, 22 68, 36 80 C 42 85, 58 85, 64 80 C 78 68, 76 44, 62 38 C 60 30, 58 18, 50 18 Z" fill="var(--grass-300)" />
    <path d="M50 18 C 50 12, 52 9, 55 7" stroke="var(--wood-800)" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Part d="M53 12 C 60 4, 72 6, 74 11 C 68 17, 58 17, 53 12 Z" fill="var(--leaf-500)" />
    <path d={ellipse(38, 58, 4, 8)} fill={HI} opacity="0.6" />
    <path d={`${circle(58, 66, 1.6)}${circle(46, 72, 1.4)}${circle(62, 54, 1.2)}`} fill="var(--sun-600)" opacity="0.6" />
  </g>
));

/** `snail`: an orange-shelled garden snail with its feelers up. */
export const Snail = painted(() => (
  <g>
    <Ground cy={84} rx={34} ry={4} />
    <Part d="M14 80 C 14 70, 30 68, 46 70 L 74 70 C 82 70, 84 60, 82 50 L 88 76 C 86 82, 80 82, 74 82 L 18 82 C 15 82, 14 81, 14 80 Z" fill="var(--earth-300)" />
    <path d="M80 50 L 78 34 M84 52 L 90 36" stroke="var(--earth-700)" strokeWidth="2.6" strokeLinecap="round" />
    <path d={`${circle(78, 33, 3)}${circle(90, 35, 3)}`} fill="var(--earth-700)" />
    <Part d={circle(46, 50, 24)} fill="var(--carrot-500)" />
    <path d="M46 50 m -9 0 a 9 9 0 1 0 9 -9 a 15 15 0 1 0 15 15" stroke="var(--sun-400)" strokeWidth="3.6" strokeLinecap="round" fill="none" />
    <path d={circle(84, 58, 1.8)} fill="var(--ink-900)" />
    <path d={ellipse(36, 36, 6, 3.4)} fill={HI} opacity="0.6" />
  </g>
));

/** `fluture-wing`: the butterfly wing Ilinca grows at the end, violet with sun-yellow spots. */
export const FlutureWing = painted(() => (
  <g>
    <Ground cy={88} rx={24} ry={4} />
    <Part d="M50 52 C 40 22, 16 10, 12 30 C 10 46, 30 56, 50 56 Z" fill="var(--violet-300)" />
    <Part d="M50 52 C 60 22, 84 10, 88 30 C 90 46, 70 56, 50 56 Z" fill="var(--violet-300)" />
    <Part d="M50 56 C 38 58, 24 70, 32 80 C 40 88, 48 72, 50 60 Z M50 56 C 62 58, 76 70, 68 80 C 60 88, 52 72, 50 60 Z" fill="var(--sun-400)" />
    <path d={`${circle(26, 30, 5)}${circle(74, 30, 5)}`} fill="var(--sun-400)" />
    <Part d={ellipse(50, 58, 4, 16)} fill="var(--night-700)" />
    <path d="M48 44 C 44 34, 40 30, 36 28 M52 44 C 56 34, 60 30, 64 28" stroke="var(--night-700)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
  </g>
));
