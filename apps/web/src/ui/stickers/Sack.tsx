import { circle, ellipse, Ground, HI, Part, painted } from './paint';

/**
 * Sticker motif `sack`: the balance game's sack with an unknown number, drawn as what it holds (R3 art: a lone „?” on
 * a blob read as a loot bag). A burlap sack tied with a rope bow, apples peeking out of its mouth, and the „?” on a
 * stitched patch: how many apples are inside?
 */
export const Sack = painted(() => (
  <g>
    <Ground cy={88} rx={29} ry={4.5} />
    <Part d={circle(40, 27, 9.5)} fill="var(--apple-500)" />
    <Part d={circle(59, 25, 9.5)} fill="var(--apple-500)" />
    <path d="M40 18 C 40 15, 41 13, 43 12 M59 16 C 59 12, 60 10, 62 9" stroke="var(--wood-600)" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    <Part d="M60 12 C 65 7, 71 9, 72 11 C 68 14, 64 15, 60 12 Z" fill="var(--leaf-500)" />
    <path d={`${ellipse(36.5, 23.5, 2.4, 3.2)}${ellipse(55.5, 21.5, 2.4, 3.2)}`} fill={HI} opacity="0.6" />
    <Part d="M36 42 C 22 50, 16 66, 21 77 C 25 86, 38 89, 50 89 C 62 89, 75 86, 79 77 C 84 66, 78 50, 64 42 Z" fill="var(--wood-400)" />
    <Part d="M31 33 Q 34 24, 41 30 Q 45 22, 50 30 Q 56 22, 60 30 Q 67 24, 69 33 L 63 42 H 37 Z" fill="var(--wood-400)" />
    <path d="M41 30 L 43 38 M50 30 V 38 M60 30 L 58 38" stroke="var(--wood-600)" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
    <path d="M26 62 C 26 55, 29 50, 33 47" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.45" />
    <path d="M35 40 Q 50 45, 65 40" stroke="var(--wood-800)" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M37 41 C 33 46, 32 51, 29 54 M38 42 C 37 47, 38 51, 36 56" stroke="var(--wood-800)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
    <path d={circle(37, 41.5, 3.2)} fill="var(--wood-800)" />
    <path d="M27 58 Q 30 66, 28 74 M73 58 Q 70 66, 72 74" stroke="var(--wood-600)" strokeWidth="1.4" strokeDasharray="2 3" strokeLinecap="round" fill="none" opacity="0.7" />
    <rect x="38" y="52" width="24" height="26" rx="5" fill="var(--cream-100)" />
    <rect x="40.5" y="54.5" width="19" height="21" rx="3.5" fill="none" stroke="var(--earth-500)" strokeWidth="1.2" strokeDasharray="2.4 2" />
    <text x="50" y="73" textAnchor="middle" fontSize="21" fontWeight="800" fill="var(--violet-600)" fontFamily="var(--font-display)">?</text>
  </g>
));
