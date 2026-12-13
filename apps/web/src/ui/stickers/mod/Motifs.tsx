import { circle, ellipse, Ground, HI, LO, Part, painted, rrect } from '../paint';

/*
 * The sticker motifs of „Mărgelele lui Martinel” (games plan §2.C), in the stickers' soft-3D paint (paint.tsx), each
 * in a 0…100 box: a glass bead, a mărțișor, the knot of the cord, a chick, a seed that sprouts.
 */
const cord = (d: string, w = 5) => (
  <>
    <path d={d} stroke="var(--white)" strokeWidth={w} strokeLinecap="round" fill="none" />
    <path d={d} stroke="var(--apple-500)" strokeWidth={w} strokeDasharray={`${w * 0.9} ${w * 0.9}`} fill="none" />
  </>
);

/** `bead`: a big striped blue bead on a short red-and-white cord. */
export const Bead = painted(() => (
  <g>
    <Ground cy={86} rx={26} ry={4} />
    {cord('M10 50 C 22 46, 30 48, 40 50 M60 50 C 70 52, 80 54, 90 50', 6)}
    <Part d={circle(50, 50, 27)} fill="var(--dir-up)" />
    <path d="M31 36 L 48 25 M27 50 L 58 29 M30 62 L 66 38 M38 71 L 72 49 M51 74 L 74 60" stroke="var(--info-200)" strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
    <path d={ellipse(41, 37, 8, 4.6)} fill={HI} opacity="0.75" transform="rotate(-30 41 37)" />
    <path d={circle(50, 50, 27)} fill="none" stroke="var(--dir-up-edge)" strokeWidth="2" />
  </g>
));

/** `martisor`: a red-and-white bow with its tassels and a small yellow star bead. */
export const Martisor = painted(() => (
  <g>
    <Ground cy={88} rx={24} ry={4} />
    {cord('M47 52 C 42 64, 38 74, 36 84 M53 52 C 58 64, 62 74, 66 84', 5)}
    <Part d="M50 46 C 34 22, 12 28, 16 44 C 12 60, 34 66, 50 46 Z" fill="var(--apple-500)" />
    <Part d="M50 46 C 66 22, 88 28, 84 44 C 88 60, 66 66, 50 46 Z" fill="var(--white)" />
    <path d="M26 38 C 30 34, 36 34, 40 38" stroke={HI} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.6" />
    <path d="M60 38 C 64 34, 70 34, 74 38" stroke="var(--stone-300)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <Part d="M50 33 L 54 42 L 63 43 L 56 49 L 58 58 L 50 53 L 42 58 L 44 49 L 37 43 L 46 42 Z" fill="var(--sun-400)" />
  </g>
));

/** `knot`: the cord's knot, a fat twisted loop with two ends. */
export const Knot = painted(() => (
  <g>
    <Ground cy={86} rx={26} ry={4} />
    <path d="M14 70 C 26 64, 34 58, 40 52 M60 52 C 66 58, 74 64, 86 70" stroke="var(--apple-700)" strokeWidth="11" strokeLinecap="round" fill="none" opacity="0.35" transform="translate(0 2)" />
    {cord('M14 70 C 26 64, 34 58, 40 52 M60 52 C 66 58, 74 64, 86 70', 9)}
    <Part d={ellipse(50, 44, 20, 16)} fill="var(--apple-500)" />
    <path d="M36 36 C 44 46, 56 46, 64 36 M34 48 C 44 58, 58 56, 66 48" stroke="var(--white)" strokeWidth="5.5" strokeLinecap="round" fill="none" />
    <path d={ellipse(42, 36, 5, 3)} fill={HI} opacity="0.6" />
    <path d={`${circle(14, 70, 5)}${circle(86, 70, 5)}`} fill="var(--apple-500)" />
  </g>
));

/** `chick`: a round yellow chick stepping out of its shell. */
export const Chick = painted(() => (
  <g>
    <Ground cy={88} rx={26} ry={4} />
    <Part d="M50 22 C 64 22, 70 34, 68 44 C 80 48, 82 64, 72 72 C 64 80, 36 80, 28 72 C 18 62, 22 48, 34 44 C 30 32, 38 22, 50 22 Z" fill="var(--sun-400)" />
    <path d="M36 60 C 44 54, 54 58, 54 66" stroke="var(--sun-600)" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Part d="M57 36 L 69 40 L 57 45 Z" fill="var(--carrot-500)" />
    <path d={circle(51, 35, 3.4)} fill="var(--ink-900)" />
    <path d={circle(52.2, 33.8, 1.1)} fill="var(--white)" />
    <path d={ellipse(43, 42, 4, 2.6)} fill="var(--blush)" opacity="0.7" />
    <path d={ellipse(40, 31, 5, 3)} fill={HI} opacity="0.6" />
    <Part d="M22 74 L 30 66 L 36 74 L 44 66 L 50 74 L 56 66 L 64 74 L 70 66 L 78 74 C 76 84, 24 84, 22 74 Z" fill="var(--cream-50)" />
    <path d="M28 80 C 40 84, 60 84, 72 80" stroke={LO} strokeWidth="1.6" opacity="0.15" fill="none" />
  </g>
));

/** `seed`: a brown seed in a mound of earth with two new leaves. */
export const Seed = painted(() => (
  <g>
    <Ground cy={88} rx={30} ry={4} />
    <Part d="M14 84 C 24 66, 42 62, 50 62 C 58 62, 76 66, 86 84 Z" fill="var(--earth-500)" />
    <path d="M26 76 l3 -2 M64 74 l4 1 M44 80 l2 -1" stroke="var(--earth-300)" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M50 64 C 50 52, 50 42, 51 34" stroke="var(--grass-700)" strokeWidth="3.6" strokeLinecap="round" fill="none" />
    <Part d="M50 42 C 38 44, 26 38, 24 26 C 38 24, 48 30, 50 42 Z" fill="var(--leaf-500)" />
    <Part d="M51 38 C 58 30, 72 28, 78 34 C 72 46, 58 46, 51 38 Z" fill="var(--leaf-500)" />
    <Part d={rrect(40, 60, 20, 13, 6.5)} fill="var(--wood-600)" />
    <path d="M44 64 C 48 62, 53 62, 56 64" stroke="var(--wood-400)" strokeWidth="2" strokeLinecap="round" fill="none" />
  </g>
));
