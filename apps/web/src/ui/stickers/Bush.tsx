import { circle, Ground, HI, Part, painted } from './paint';

/** Sticker motif `bush`: three leafy lobes over a shaded skirt, red berries with a shine. */
export const Bush = painted(() => (
  <g>
    <Ground cy={82} rx={38} ry={4.5} />
    <Part d={circle(30, 60, 20)} fill="var(--grass-500)" />
    <Part d={circle(70, 60, 20)} fill="var(--grass-500)" />
    <Part d={circle(50, 44, 25)} fill="var(--grass-400)" />
    <Part d="M14 66 C 16 78, 30 82, 50 82 C 70 82, 84 78, 86 66 C 74 72, 26 72, 14 66 Z" fill="var(--grass-700)" />
    <g fill="var(--grass-300)" opacity="0.85">
      <path d="M38 33 q5 -5 10 0 q-5 4 -10 0Z" /><path d="M54 30 q4 -4 8 0 q-4 3 -8 0Z" /><path d="M20 56 q4 -4 8 0 q-4 3 -8 0Z" /><path d="M71 52 q4 -4 8 0 q-4 3 -8 0Z" />
    </g>
    <path d="M33 33 C 37 26, 44 22, 51 22" stroke={HI} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5" />
    <Part d={circle(40, 50, 5)} fill="var(--apple-500)" />
    <Part d={circle(61, 57, 5)} fill="var(--apple-500)" />
    <Part d={circle(50, 66, 4.4)} fill="var(--apple-500)" />
    <path d={`${circle(38.6, 48.4, 1.5)}${circle(59.6, 55.4, 1.5)}${circle(48.8, 64.6, 1.3)}`} fill="var(--white)" opacity="0.9" />
  </g>
));
