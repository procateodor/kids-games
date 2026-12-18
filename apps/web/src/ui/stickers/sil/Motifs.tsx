import { circle, ellipse, Ground, HI, Part, painted, rrect } from '../paint';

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

/*
 * The motifs added with the longer path (D-120): the cocoon Ilinca rests in before her wings, the pencil and the
 * storybook of a child who reads, two clapping hands (one clap per syllable) and a school slate with a word on it.
 */

/** `cocoon`: a silky cocoon hanging from a twig, a leaf beside it. */
export const Cocoon = painted(() => (
  <g>
    <Ground cy={90} rx={18} ry={3.6} />
    <path d="M12 18 C 34 14, 66 14, 90 20" stroke="var(--wood-600)" strokeWidth="5" strokeLinecap="round" fill="none" />
    <Part d="M66 18 C 76 6, 90 8, 92 14 C 84 20, 74 22, 66 18 Z" fill="var(--leaf-500)" />
    <path d="M50 17 V 26" stroke="var(--stone-500)" strokeWidth="1.8" strokeLinecap="round" />
    <Part d="M50 24 C 36 26, 30 44, 32 60 C 34 76, 42 86, 50 86 C 58 86, 66 76, 68 60 C 70 44, 64 26, 50 24 Z" fill="var(--cream-100)" />
    <path d="M36 42 C 44 46, 56 46, 64 40 M33 56 C 42 62, 58 62, 67 54 M36 70 C 44 76, 56 76, 64 70" stroke="var(--sun-300)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d={ellipse(42, 38, 4, 7)} fill={HI} opacity="0.6" />
  </g>
));

/** `pencil`: a sun-yellow pencil with a pink eraser, writing a little line. */
export const Pencil = painted(() => (
  <g>
    <Ground cy={88} rx={30} ry={4} />
    <g transform="rotate(-38 50 50)">
      <Part d="M22 40 H 70 V 60 H 22 Z" fill="var(--sun-400)" />
      <path d="M22 47 H 70 M22 53 H 70" stroke="var(--sun-600)" strokeWidth="1.6" />
      <Part d="M70 40 L 90 50 L 70 60 Z" fill="var(--wood-400)" />
      <path d="M84 47 L 90 50 L 84 53 Z" fill="var(--ink-900)" />
      <Part d="M14 40 H 22 V 60 H 14 Z" fill="var(--stone-300)" />
      <Part d="M4 42 C 4 40, 6 40, 8 40 H 14 V 60 H 8 C 6 60, 4 60, 4 58 Z" fill="var(--ear-pink)" />
      <path d="M28 43 H 60" stroke={HI} strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
    </g>
    <path d="M70 84 C 76 80, 82 86, 88 82" stroke="var(--ink-700)" strokeWidth="2" strokeLinecap="round" fill="none" />
  </g>
));

/** `storybook`: an open book, a violet cover, syllables on its pages. */
export const Storybook = painted(() => (
  <g>
    <Ground cy={84} rx={36} ry={4} />
    <Part d="M8 30 L 50 36 L 92 30 V 78 L 50 84 L 8 78 Z" fill="var(--violet-500)" />
    <Part d="M12 26 C 26 22, 40 24, 50 32 V 78 C 40 70, 26 68, 12 72 Z" fill="var(--cream-50)" />
    <Part d="M88 26 C 74 22, 60 24, 50 32 V 78 C 60 70, 74 68, 88 72 Z" fill="var(--cream-50)" />
    <text x="30" y="54" textAnchor="middle" fill="var(--ink-900)" style={{ font: '800 14px/1 var(--font-display)' }}>LU</text>
    <text x="70" y="54" textAnchor="middle" fill="var(--ink-900)" style={{ font: '800 14px/1 var(--font-display)' }}>NA</text>
    <path d="M20 62 H 40 M60 62 H 80" stroke="var(--stone-300)" strokeWidth="2" strokeLinecap="round" />
  </g>
));

/** `clap-hands`: two hands meeting in a clap, with motion marks. */
export const ClapHands = painted(() => (
  <g>
    <Ground cy={88} rx={24} ry={4} />
    <Part d="M44 84 C 30 78, 24 60, 28 44 L 34 22 C 36 16, 43 17, 43 24 L 41 40 L 48 20 C 50 14, 57 16, 56 22 L 50 46 C 48 60, 50 74, 54 84 Z" fill="var(--earth-300)" />
    <Part d="M56 84 C 70 78, 76 60, 72 44 L 66 22 C 64 16, 57 17, 57 24 L 59 40 L 52 20 C 50 14, 43 16, 44 22 L 50 46 C 52 60, 50 74, 46 84 Z" fill="var(--muzzle-200)" />
    <path d="M14 26 L 22 32 M10 46 H 19 M86 26 L 78 32 M90 46 H 81" stroke="var(--sun-600)" strokeWidth="3.4" strokeLinecap="round" />
    <path d={ellipse(36, 34, 3, 6)} fill={HI} opacity="0.5" />
  </g>
));

/** `slate`: a child's school slate in a wooden frame, a word chalked on it. */
export const Slate = painted(() => (
  <g>
    <Ground cy={88} rx={34} ry={4} />
    <Part d={rrect(10, 18, 80, 64, 8)} fill="var(--wood-400)" />
    <Part d={rrect(18, 26, 64, 48, 4)} fill="var(--night-700)" />
    <text x="50" y="56" textAnchor="middle" fill="var(--white)" style={{ font: '800 17px/1 var(--font-display)' }}>LA-LEA</text>
    <path d="M24 66 H 44" stroke="var(--white)" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
    <path d="M30 30 L 46 30" stroke={HI} strokeWidth="2.4" strokeLinecap="round" opacity="0.4" />
  </g>
));
