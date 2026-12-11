import css from './Backdrop.module.css';

export type ThemeId = 'meadow-morning' | 'meadow-noon' | 'forest-edge' | 'sunset' | 'orchard';

interface ThemeArt { sky: [string, string]; hills: string; ground: string; sun?: { x: number; y: number; r: number }; trees?: boolean; dusk?: boolean }
const ART: Record<ThemeId, ThemeArt> = {
  'meadow-morning': { sky: ['--sky-200', '--sky-100'], hills: '--grass-300', ground: '--grass-400', sun: { x: 220, y: 150, r: 90 } },
  'meadow-noon': { sky: ['--sky-400', '--sky-200'], hills: '--grass-400', ground: '--grass-500', sun: { x: 800, y: 90, r: 80 } },
  'forest-edge': { sky: ['--sky-200', '--sky-100'], hills: '--grass-500', ground: '--grass-400', trees: true },
  sunset: { sky: ['--dusk-400', '--dusk-200'], hills: '--grass-700', ground: '--grass-500', sun: { x: 1300, y: 560, r: 110 }, dusk: true },
  orchard: { sky: ['--sky-200', '--sky-100'], hills: '--grass-300', ground: '--grass-400', trees: true },
};
const v = (n: string) => `var(${n})`;

/**
 * Themed sky and ground that fill the whole viewport behind the stage, so screens that are not 16:9 show
 * scenery, never bars (doc 03 §8, doc 05 §7). Horizon at stage y 560; hills 2400 units wide, centred.
 * Scene themes never change with the colour theme; in the contrast theme decorative extras are hidden.
 */
export function Backdrop({ theme, animated = true }: { theme: ThemeId; animated?: boolean }) {
  const a = ART[theme];
  const id = `sky-${theme}`;
  return (
    <div className={css.backdrop} data-animated={animated || undefined} aria-hidden="true">
      <svg viewBox="-400 0 2400 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" focusable="false">
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={v(a.sky[0])} />
            <stop offset="1" stopColor={v(a.sky[1])} />
          </linearGradient>
        </defs>
        <rect x="-2000" y="-600" width="6000" height="1160" fill={`url(#${id})`} />
        {a.sun && <circle className={css.extra} cx={a.sun.x} cy={a.sun.y} r={a.sun.r} fill={v('--sun-400')} />}
        <g className={`${css.extra} ${css.clouds}`} fill="var(--white)" opacity={a.dusk ? 0.6 : 0.9}>
          <path d="M120 220 a40 40 0 0 1 70 -20 a50 50 0 0 1 90 10 a35 35 0 0 1 10 60 h-170 a30 30 0 0 1 0 -50z" />
          <path d="M980 140 a36 36 0 0 1 64 -18 a44 44 0 0 1 80 10 a30 30 0 0 1 8 52 h-152 a26 26 0 0 1 0 -44z" />
          <path d="M1400 260 a30 30 0 0 1 52 -14 a36 36 0 0 1 66 8 a26 26 0 0 1 6 44 h-124 a22 22 0 0 1 0 -38z" />
        </g>
        <path d={`M-2000 600 C-1500 470 -900 520 -400 560 C100 600 400 440 800 470 C1200 500 1500 430 2000 520 C2500 590 3200 470 4000 540 V1500 H-2000 Z`}
          fill={v(a.hills)} opacity={a.dusk ? 0.7 : 1} />
        {a.trees && (
          <g className={css.extra}>
            {[-260, -100, 60, 1540, 1700, 1860].map((x, i) => (
              <g key={x} transform={`translate(${x} ${500 + (i % 2) * 20})`}>
                <rect x="-14" y="20" width="28" height="70" rx="10" fill={v('--wood-600')} />
                <circle cx="0" cy="0" r="62" fill={v('--grass-700')} />
                <circle cx="-16" cy="-14" r="28" fill={v('--grass-500')} />
              </g>
            ))}
          </g>
        )}
        <rect x="-2000" y="560" width="6000" height="1000" fill={v(a.ground)} />
      </svg>
    </div>
  );
}
