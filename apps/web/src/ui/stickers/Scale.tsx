import { circle, ellipse, Ground, HI, Part, painted, rrect } from './paint';

const PAN = 'M7 57 H33 C 32 66, 26 71, 20 71 C 14 71, 8 66, 7 57 Z';
const APPLE = 'M20 45.5 C 16.5 43, 11 44.5, 11 51 C 11 56.5, 15.5 59, 18 58.5 C 19.4 58.2, 20.6 58.2, 22 58.5 C 24.5 59, 29 56.5, 29 51 C 29 44.5, 23.5 43, 20 45.5 Z';

/** Sticker motif `scale`: Martinel's balance, level, with an apple in each pan: both sides weigh the same. */
export const Scale = painted(() => (
  <g>
    <Ground cy={86} rx={26} ry={4.5} />
    <Part d={rrect(45.5, 32, 9, 48, 3.5)} fill="var(--wood-600)" />
    <Part d="M29 86 C 29 79, 37 76, 50 76 C 63 76, 71 79, 71 86 Z" fill="var(--wood-800)" />
    <path d="M19 37 L10 57 M21 37 L30 57 M79 37 L70 57 M81 37 L90 57" stroke="var(--ink-500)" strokeWidth="1.8" strokeLinecap="round" />
    {[0, 60].map((x) => (
      <g key={x} transform={`translate(${x} 0)`}>
        <Part d={APPLE} fill="var(--apple-500)" />
        <path d="M20 46 C 20 43, 21 41.5, 22.5 40" stroke="var(--wood-600)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        <path d={ellipse(15.5, 49.5, 1.7, 2.8)} fill={HI} opacity="0.7" />
        <Part d={PAN} fill="var(--stone-500)" />
        <path d={ellipse(20, 57, 13, 2)} fill="var(--stone-300)" />
      </g>
    ))}
    <Part d={rrect(11, 29, 78, 9, 4.5)} fill="var(--wood-400)" />
    <path d="M16 31.6 H45" stroke={HI} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    <Part d={circle(50, 33.5, 7)} fill="var(--sun-400)" />
    <path d={circle(50, 33.5, 2.2)} fill="var(--sun-600)" />
  </g>
));
