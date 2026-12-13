import { Ground, HI, Part, painted } from './paint';

/** Sticker motif `carrot` (doc 03 §10): a plump carrot, leaning, with three leaves, its rings and a shine. */
export const Carrot = painted(() => (
  <g>
    <Ground cx={44} cy={89} rx={22} ry={4} />
    <g transform="rotate(24 50 52)">
      <Part d="M49 34 C 44 26, 36 16, 36 7 C 44 9, 50 19, 52 31 Z" fill="var(--leaf-500)" />
      <Part d="M53 33 C 60 23, 70 16, 78 18 C 76 27, 66 33, 55 35 Z" fill="var(--leaf-500)" />
      <Part d="M49 33 C 46 22, 48 11, 55 3 C 60 12, 58 23, 54 33 Z" fill="var(--grass-500)" />
      <Part d="M34 38 C 34 28, 66 28, 66 38 C 66 52, 57 74, 53 87 C 51.5 92, 48.5 92, 47 87 C 43 74, 34 52, 34 38 Z" fill="var(--carrot-500)" />
      <path d="M43 31.5 C 46 34, 54 34, 57 31.5" stroke="var(--grass-700)" strokeWidth="3" strokeLinecap="round" fill="none" />
      <g stroke="var(--carrot-700)" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.6">
        <path d="M36.5 47 q5 2 9 0" /><path d="M54 56 q5.5 1.6 9.5 -0.8" /><path d="M41 66 q4 1.4 7.5 0" /><path d="M51.5 76 q3.5 1 6 -0.6" />
      </g>
      <path d="M40.5 40 C 40.5 50, 43 61, 46 71" stroke={HI} strokeWidth="3.6" strokeLinecap="round" fill="none" opacity="0.55" />
    </g>
  </g>
));
