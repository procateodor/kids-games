import { ellipse, Ground, HI, Part, painted } from './paint';

/** Sticker motif `rock`: a big round boulder with moss on top, a crack and a pebble beside it. */
export const Rock = painted(() => (
  <g>
    <Ground cy={81} rx={40} ry={4.5} />
    <Part d="M13 76 C 9 58, 19 37, 42 31 C 63 26, 85 38, 88 58 C 90 72, 82 80, 66 80 H 27 C 19 80, 14 79, 13 76 Z" fill="var(--stone-500)" />
    <path d="M23 50 C 27 40, 39 34, 51 34 C 63 34, 73 39, 78 47 C 66 43, 40 43, 23 50 Z" fill="var(--stone-300)" opacity="0.7" />
    <Part d="M27 40 C 31 32, 44 27, 54 30 C 51 34, 45 33, 41 37 C 37 35, 32 38, 27 40 Z" fill="var(--grass-400)" />
    <path d="M60 50 l5 7 l-4.5 6 l4 7" stroke="var(--stone-700)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <path d="M24 58 C 24 52, 27 47, 31 44" stroke={HI} strokeWidth="3.4" strokeLinecap="round" fill="none" opacity="0.5" />
    <Part d={ellipse(81, 78.5, 7, 5)} fill="var(--stone-500)" />
    <Part d={ellipse(19, 80, 4.2, 3)} fill="var(--stone-300)" />
  </g>
));
