import { circle, ellipse, Ground, HI, Part, painted, rrect } from '../paint';

/* The six motifs added to „Drumul lui Țup” with its second fifteen levels (D-120), soft-3D like the others (paint.tsx). */

/** `garden-hedgehog`: the hedgehog of the garden path, a brown dome of spines, a pale snout and a black nose. */
export const GardenHedgehog = painted(() => (
  <g>
    <Ground cy={84} rx={36} ry={4} />
    <Part d="M14 74 C 10 50, 26 28, 50 28 C 70 28, 84 42, 86 60 C 86 70, 82 76, 74 78 L 22 78 C 17 78, 14 77, 14 74 Z" fill="var(--earth-500)" />
    <path d="M24 44 L 20 34 M34 34 L 32 23 M46 30 L 46 19 M58 30 L 61 20 M69 36 L 74 27 M20 58 L 11 54 M78 48 L 86 42"
      stroke="var(--earth-700)" strokeWidth="4" strokeLinecap="round" />
    <Part d="M58 78 C 58 62, 70 54, 82 56 C 92 58, 96 66, 92 72 C 88 78, 74 80, 58 78 Z" fill="var(--fur-300)" />
    <Part d={circle(94, 68, 4.2)} fill="var(--ink-900)" />
    <path d={circle(78, 63, 3)} fill="var(--ink-900)" />
    <path d={circle(79, 62, 1)} fill="var(--white)" />
    <path d="M30 80 v4 M44 80 v4 M64 80 v4" stroke="var(--earth-700)" strokeWidth="5" strokeLinecap="round" />
    <path d="M24 52 C 26 42, 34 35, 44 33" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.45" />
  </g>
));

/** `gate-key`: the old garden key, a round bow with a hole and two teeth, on a ribbon. */
export const GateKey = painted(() => (
  <g>
    <Ground cy={86} rx={34} ry={4} />
    <path d="M30 22 C 22 30, 22 40, 28 46" stroke="var(--apple-500)" strokeWidth="5" strokeLinecap="round" fill="none" />
    <Part d={`${circle(32, 40, 18)}${circle(32, 40, 7)}`} fill="var(--sun-400)" />
    <Part d={rrect(46, 36, 42, 9, 4)} fill="var(--sun-400)" />
    <Part d="M72 44 h7 v14 h-7 Z M82 44 h6 v10 h-6 Z" fill="var(--sun-600)" />
    <path d="M20 34 C 22 28, 27 25, 32 24" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.6" />
  </g>
));

/** `garden-gate`: a small wooden garden gate between two posts, standing open. */
export const GardenGate = painted(() => (
  <g>
    <Ground cy={88} rx={40} ry={4} />
    <Part d={rrect(12, 26, 12, 60, 4)} fill="var(--earth-700)" />
    <Part d={rrect(76, 26, 12, 60, 4)} fill="var(--earth-700)" />
    <Part d="M26 36 L 52 30 V 82 L 26 80 Z" fill="var(--earth-300)" />
    <path d="M30 46 L 49 42 M30 60 L 49 58 M30 72 L 49 72" stroke="var(--earth-500)" strokeWidth="3" strokeLinecap="round" />
    <Part d={circle(18, 22, 7)} fill="var(--earth-500)" />
    <Part d={circle(82, 22, 7)} fill="var(--earth-500)" />
    <path d="M56 86 C 62 74, 70 74, 74 86" stroke="var(--grass-500)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M28 40 L 46 36" stroke={HI} strokeWidth="2.6" strokeLinecap="round" opacity="0.55" />
  </g>
));

/** `rain-boots`: a pair of yellow rubber boots, ready for the puddles. */
export const RainBoots = painted(() => (
  <g>
    <Ground cy={88} rx={40} ry={4} />
    <Part d={ellipse(50, 84, 38, 4)} fill="var(--water-400)" line={false} />
    <Part d="M18 20 H38 V62 C 38 66, 42 68, 48 70 C 52 72, 52 82, 46 82 H18 Z" fill="var(--sun-400)" />
    <Part d="M54 26 H74 V64 C 74 68, 78 70, 84 72 C 88 74, 88 84, 82 84 H54 Z" fill="var(--sun-600)" />
    <path d="M18 26 H38 M54 32 H74" stroke="var(--white)" strokeWidth="3" opacity="0.7" />
    <path d="M22 30 C 22 40, 22 50, 24 58" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.55" />
  </g>
));

/** `oak-acorn`: an acorn in its scaly cap, with a little leaf. */
export const OakAcorn = painted(() => (
  <g>
    <Ground cy={88} rx={26} ry={4} />
    <Part d="M28 46 C 28 70, 40 84, 50 86 C 60 84, 72 70, 72 46 Z" fill="var(--earth-300)" />
    <Part d="M22 46 C 22 30, 34 24, 50 24 C 66 24, 78 30, 78 46 C 64 52, 36 52, 22 46 Z" fill="var(--earth-700)" />
    <path d="M32 36 l6 6 M44 30 l6 6 M56 30 l6 6 M66 36 l5 5" stroke="var(--earth-500)" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M50 24 C 50 16, 54 12, 58 10" stroke="var(--earth-700)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <Part d="M58 12 C 68 4, 82 8, 84 16 C 74 20, 64 18, 58 12 Z" fill="var(--leaf-500)" />
    <path d="M36 56 C 36 66, 40 74, 46 78" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.55" />
  </g>
));

/** `four-leaf-clover`: a lucky clover of four heart-shaped leaves on a curved stem. */
export const FourLeafClover = painted(() => (
  <g>
    <Ground cy={90} rx={24} ry={3.5} />
    <path d="M50 52 C 52 66, 58 76, 66 88" stroke="var(--grass-700)" strokeWidth="5" strokeLinecap="round" fill="none" />
    {[0, 90, 180, 270].map((a) => (
      <g key={a} transform={`rotate(${a} 50 46)`}>
        <Part d="M50 46 C 40 40, 32 30, 36 22 C 40 16, 48 18, 50 24 C 52 18, 60 16, 64 22 C 68 30, 60 40, 50 46 Z" fill="var(--grass-500)" />
      </g>
    ))}
    <path d={circle(50, 46, 4)} fill="var(--grass-300)" />
    <path d="M38 26 C 40 22, 44 21, 47 23" stroke={HI} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.6" />
  </g>
));
