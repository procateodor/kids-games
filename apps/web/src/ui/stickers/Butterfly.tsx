import { circle, ellipse, Ground, Part, painted } from './paint';

const UP = 'M48 46 C 40 25, 21 17, 13 26 C 7 34, 13 50, 30 52 C 38 53, 44 51, 48 48 Z';
const LOW = 'M48 52 C 40 54, 25 58, 23 70 C 22 80, 34 85, 42 77 C 46 71, 48 61, 49 54 Z';
const mirror = 'translate(100 0) scale(-1 1)';

/** Sticker motif `butterfly`: violet fore wings with white spots, sun hind wings, a round body and curled antennae. */
export const Butterfly = painted(() => (
  <g>
    <Ground cy={90} rx={18} ry={3.4} />
    <g transform="rotate(-8 50 52)">
      {[undefined, mirror].map((t, i) => (
        <g key={i} transform={t}>
          <Part d={UP} fill="var(--violet-500)" />
          <path d="M45 45 C 38 32, 28 27, 21 31 C 18 38, 25 46, 36 47.5 Z" fill="var(--violet-300)" opacity="0.55" />
          <Part d={LOW} fill="var(--sun-400)" />
          <path d={`${circle(23, 34, 4.4)}${circle(33, 27, 2.4)}`} fill="var(--white)" />
          <path d={circle(34, 70, 4.2)} fill="var(--carrot-500)" />
        </g>
      ))}
      <path d="M48 28 C 45 19, 40 14, 34 13 M52 28 C 55 19, 60 14, 66 13" stroke="var(--ink-700)" strokeWidth="2.6" strokeLinecap="round" fill="none" />
      <path d={`${circle(34, 13, 2.8)}${circle(66, 13, 2.8)}`} fill="var(--ink-700)" />
      <Part d={ellipse(50, 54, 4.8, 21)} fill="var(--ink-700)" />
      <Part d={circle(50, 31, 6)} fill="var(--ink-700)" />
      <path d={`${circle(47.6, 30.4, 1.3)}${circle(52.4, 30.4, 1.3)}`} fill="var(--white)" />
    </g>
  </g>
));
