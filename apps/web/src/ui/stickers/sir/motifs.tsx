import { circle, ellipse, Ground, HI, Part, painted } from '../paint';

/* The five motifs of „Pietrele lui Țup” (games plan §2.A, „Stickers”), soft-3D like the other motifs (paint.tsx). */

const RIPPLE = 'var(--water-400)';

/** `stone`: a flat stepping stone in the brook, with moss, three counting dots and rings in the water. */
export const Stone = painted(() => (
  <g>
    <Ground cy={84} rx={40} ry={4} />
    <path d={ellipse(50, 72, 44, 13)} fill={RIPPLE} opacity="0.55" />
    <path d={ellipse(50, 72, 44, 13)} stroke={HI} strokeWidth="2" fill="none" opacity="0.7" />
    <path d={ellipse(50, 73, 34, 8.5)} stroke={HI} strokeWidth="1.6" fill="none" opacity="0.5" />
    <Part d="M14 66 C 13 50, 31 38, 51 38 C 71 38, 88 49, 86 64 C 85 73, 71 78, 50 78 C 29 78, 15 74, 14 66 Z" fill="var(--stone-500)" />
    <path d="M22 55 C 28 46, 40 42, 52 42 C 65 42, 76 46, 80 53 C 66 49, 38 49, 22 55 Z" fill="var(--stone-300)" opacity="0.75" />
    <Part d="M58 40 C 64 36, 74 37, 79 43 C 74 44, 70 42, 66 45 C 63 42, 61 42, 58 40 Z" fill="var(--grass-400)" />
    <path d={`${circle(38, 59, 4)}${circle(50, 62, 4)}${circle(62, 59, 4)}`} fill="var(--ink-700)" />
    <path d="M21 64 C 22 57, 26 52, 31 49" stroke={HI} strokeWidth="3.2" strokeLinecap="round" fill="none" opacity="0.5" />
  </g>
));

/** `frog`: a round green frog smiling on a lily pad. */
export const Frog = painted(() => (
  <g>
    <Ground cy={88} rx={38} ry={4} />
    <Part d="M10 76 C 10 64, 30 58, 50 58 C 70 58, 90 64, 90 76 C 90 86, 70 90, 50 90 C 30 90, 10 86, 10 76 Z M50 74 L 64 60 L 72 62 Z" fill="var(--leaf-500)" />
    <Part d="M24 74 C 22 56, 34 40, 50 40 C 66 40, 78 56, 76 74 C 70 80, 30 80, 24 74 Z" fill="var(--grass-400)" />
    <path d="M32 72 C 36 64, 64 64, 68 72 C 60 76, 40 76, 32 72 Z" fill="var(--sun-100)" opacity="0.8" />
    <Part d={circle(36, 38, 10)} fill="var(--grass-400)" />
    <Part d={circle(64, 38, 10)} fill="var(--grass-400)" />
    <path d={`${circle(36, 37, 6.4)}${circle(64, 37, 6.4)}`} fill="var(--white)" />
    <path d={`${circle(37.5, 37.5, 3.6)}${circle(62.5, 37.5, 3.6)}`} fill="var(--ink-900)" />
    <path d={`${circle(38.6, 36.2, 1.2)}${circle(63.6, 36.2, 1.2)}`} fill="var(--white)" />
    <path d="M38 56 C 44 62, 56 62, 62 56" stroke="var(--ink-700)" strokeWidth="2.8" strokeLinecap="round" fill="none" />
    <path d={`${circle(31, 54, 3.4)}${circle(69, 54, 3.4)}`} fill="var(--carrot-500)" opacity="0.35" />
    <Part d="M26 78 C 22 80, 18 84, 22 86 C 28 86, 32 82, 32 78 Z M74 78 C 78 80, 82 84, 78 86 C 72 86, 68 82, 68 78 Z" fill="var(--grass-500)" />
  </g>
));

const PETAL = 'M50 62 C 44 52, 44 36, 50 26 C 56 36, 56 52, 50 62 Z';

/** `water-lily`: a lily pad with a pink-violet water lily and a sun-yellow heart. */
export const WaterLily = painted(() => (
  <g>
    <Ground cy={86} rx={40} ry={4} />
    <Part d="M8 72 C 8 60, 28 54, 50 54 C 72 54, 92 60, 92 72 C 92 82, 72 88, 50 88 C 28 88, 8 82, 8 72 Z M50 71 L 26 58 L 34 56 Z" fill="var(--leaf-500)" />
    <path d="M50 72 L 76 62 M50 72 L 80 76 M50 72 L 60 86 M50 72 L 22 78" stroke="var(--grass-700)" strokeWidth="1.6" opacity="0.4" />
    {[-64, -32, 32, 64].map((r) => <g key={r} transform={`rotate(${r} 50 62)`}><Part d={PETAL} fill="var(--violet-300)" /></g>)}
    {[-16, 16].map((r) => <g key={r} transform={`rotate(${r} 50 62)`}><Part d={PETAL} fill="var(--white)" /></g>)}
    <Part d={PETAL} fill="var(--violet-100)" />
    <Part d={ellipse(50, 60, 7, 5)} fill="var(--sun-400)" />
  </g>
));

const WING = 'M50 40 C 40 30, 20 26, 10 32 C 8 38, 24 42, 50 42 Z';

/** `dragonfly`: a blue dragonfly with four see-through wings and big eyes. */
export const Dragonfly = painted(() => (
  <g>
    <Ground cy={90} rx={16} ry={3.2} />
    <g transform="rotate(-18 50 50)">
      {[undefined, 'translate(100 0) scale(-1 1)'].map((t, i) => (
        <g key={i} transform={t}>
          <path d={WING} fill="var(--sky-100)" opacity="0.85" stroke="var(--water-600)" strokeWidth="1.4" />
          <path d={WING} transform="translate(0 10) rotate(14 50 42)" fill="var(--sky-100)" opacity="0.85" stroke="var(--water-600)" strokeWidth="1.4" />
          <path d="M44 38 C 34 34, 24 33, 16 34" stroke={HI} strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.8" />
        </g>
      ))}
      <Part d="M47 44 C 47 60, 48 78, 50 92 C 52 78, 53 60, 53 44 Z" fill="var(--water-600)" />
      <Part d={ellipse(50, 42, 6.5, 9)} fill="var(--water-600)" />
      <Part d={`${circle(44.5, 29, 6)}`} fill="var(--violet-500)" />
      <Part d={`${circle(55.5, 29, 6)}`} fill="var(--violet-500)" />
      <path d={`${circle(43, 27.5, 1.8)}${circle(54, 27.5, 1.8)}`} fill="var(--white)" />
      <path d="M48.5 52 h3 M48.6 60 h2.8 M48.8 68 h2.4 M49 76 h2" stroke="var(--sky-100)" strokeWidth="1.6" strokeLinecap="round" />
    </g>
  </g>
));

/** `fish`: an orange fish leaping out of the brook, with a splash. */
export const Fish = painted(() => (
  <g>
    <Ground cy={88} rx={36} ry={4} />
    <path d={ellipse(50, 80, 40, 9)} fill={RIPPLE} opacity="0.55" />
    <path d={ellipse(50, 80, 28, 5.5)} stroke={HI} strokeWidth="1.8" fill="none" opacity="0.7" />
    <g transform="rotate(-24 50 50)">
      <Part d="M74 50 L 92 36 C 90 46, 90 54, 92 64 Z" fill="var(--carrot-700)" />
      <Part d="M14 50 C 22 32, 56 28, 76 50 C 56 72, 22 68, 14 50 Z" fill="var(--carrot-500)" />
      <Part d="M40 36 C 46 26, 58 28, 62 38 C 54 36, 46 36, 40 36 Z" fill="var(--carrot-700)" />
      <path d="M36 42 C 40 48, 40 54, 36 60" stroke="var(--carrot-700)" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.7" />
      <path d={circle(26, 47, 4.4)} fill="var(--white)" />
      <path d={circle(26.6, 47.4, 2.4)} fill="var(--ink-900)" />
      <path d="M46 46 q4 3 8 0 M52 54 q4 3 8 0" stroke="var(--sun-400)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M22 40 C 30 34, 42 32, 52 34" stroke={HI} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
    </g>
    <path d={`${circle(22, 66, 3)}${circle(16, 58, 2.2)}${circle(80, 70, 2.6)}${circle(86, 62, 1.8)}`} fill={RIPPLE} />
  </g>
));
