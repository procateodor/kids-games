import { ellipse, Ground, HI, Part, painted } from './paint';

/** Sticker motif `apple`: the orchard apple, round and shiny, with its stem and a veined leaf. */
export const Apple = painted(() => (
  <g>
    <Ground cy={87} rx={28} ry={4.5} />
    <Part d="M50 32 C 42 25, 20 26, 19 50 C 18 72, 34 88, 44 86 C 47 85.4, 53 85.4, 56 86 C 66 88, 82 72, 81 50 C 80 26, 58 25, 50 32 Z" fill="var(--apple-500)" />
    <path d="M42 32.6 C 46 35, 54 35, 58 32.6" stroke="var(--apple-700)" strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.55" />
    <path d={ellipse(33, 47, 5.5, 9.5)} fill={HI} opacity="0.55" transform="rotate(18 33 47)" />
    <path d={ellipse(38, 35.5, 2.4, 2)} fill={HI} opacity="0.7" />
    <path d="M50 33 C 50 25, 51 20, 55 15" stroke="var(--wood-600)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    <Part d="M54 23 C 60 12, 74 12, 78 17 C 72 26, 62 28, 54 23 Z" fill="var(--leaf-500)" />
    <path d="M56 22 C 63 19, 69 18, 75 17.4" stroke="var(--grass-700)" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.7" />
  </g>
));
