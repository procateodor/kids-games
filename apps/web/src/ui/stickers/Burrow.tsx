import { circle, ellipse, Ground, HI, Part, painted } from './paint';

/**
 * Sticker motif `burrow`: Țup's burrow, an earth mound capped with grass, and Țup at home: his long ears and two eyes
 * peeping out of the dark doorway.
 */
export const Burrow = painted(() => (
  <g>
    <Ground cy={84} rx={38} ry={4.5} />
    <Part d="M12 83 C 13 55, 31 33, 50 33 C 69 33, 87 55, 88 83 Z" fill="var(--earth-500)" />
    <Part d="M18 60 C 23 43, 36 33, 50 33 C 64 33, 77 43, 82 60 C 78 56, 74 59, 70 55 C 64 59, 58 55, 52 58 C 46 54, 40 58, 34 54 C 28 58, 22 55, 18 60 Z" fill="var(--grass-500)" />
    <path d="M30 42 C 36 37, 43 35, 50 35" stroke={HI} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5" />
    <Part d="M32 83 C 32 67, 40 59, 50 59 C 60 59, 68 67, 68 83 Z" fill="var(--earth-700)" />
    <path d="M37 83 C 37 71, 43 64, 50 64 C 57 64, 63 71, 63 83 Z" fill="var(--ink-900)" opacity="0.55" />
    <Part d="M45 68 C 40 56, 39 43, 43 37 C 48 42, 50 55, 49.5 68 Z" fill="var(--fur-100)" />
    <path d="M45.4 63 C 43 55, 42.6 47, 44 42.5 C 46.4 47, 47.4 55, 47.4 63 Z" fill="var(--ear-pink)" />
    <Part d="M51 68 C 53 56, 57 45, 63 41 C 65 47, 60 58, 55 68 Z" fill="var(--fur-100)" />
    <path d="M52.8 63 C 54.4 56, 57.4 49, 61 45.6 C 61.6 50, 58.4 57, 54.8 63 Z" fill="var(--ear-pink)" />
    <path d={`${circle(44.5, 73, 3.4)}${circle(55.5, 73, 3.4)}`} fill="var(--white)" />
    <path d={`${circle(45.2, 73.6, 1.8)}${circle(56.2, 73.6, 1.8)}`} fill="var(--ink-900)" />
    <path d={ellipse(25, 78, 4.4, 3)} fill="var(--stone-300)" />
    <path d={ellipse(76, 79, 3.4, 2.4)} fill="var(--stone-300)" />
    <path d="M15 83 H 85" stroke="var(--grass-500)" strokeWidth="5" strokeLinecap="round" />
    <path d="M19 82 l-2 -7 M22 82 l1 -8 M25 82 l3 -6 M75 82 l-2 -6 M78 82 l1 -8 M81 82 l3 -6" stroke="var(--grass-700)" strokeWidth="2.2" strokeLinecap="round" />
  </g>
));
