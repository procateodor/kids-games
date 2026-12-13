import type { CSSProperties } from 'react';
import css from './Backdrop.module.css';
import { Clouds } from './ambient/Clouds';
import { Sun } from './ambient/Sun';
import { GrassTufts } from './ambient/GrassTufts';
import { Butterflies } from './ambient/Butterflies';
import { Trees } from './ambient/Trees';
import { FallingLeaf } from './ambient/FallingLeaf';
import { Fireflies } from './ambient/Fireflies';

export type ThemeId = 'meadow-morning' | 'meadow-noon' | 'forest-edge' | 'sunset' | 'orchard';

/** `phone`: where the sun moves on landscape phones, whose compact chrome takes the whole top row (Backdrop.module.css). */
interface ThemeArt { sky: [string, string]; hills: string; ground: string; sun?: { x: number; y: number; r: number; phone?: { x: number; y: number } }; trees?: boolean; dusk?: boolean; tuft: string }
const ART: Record<ThemeId, ThemeArt> = {
  // The morning sun sits in the one patch of sky every engine and chrome layout leaves free: left of the instruction
  // banner (stage x < 200), under the exit button and above the syllable game's clap button (y 270). On a landscape
  // phone the chrome's top row covers that patch, so the sun moves to the scenery left of the stage, under the exit.
  'meadow-morning': { sky: ['--sky-200', '--sky-100'], hills: '--grass-300', ground: '--grass-400', sun: { x: 96, y: 177, r: 46, phone: { x: -78, y: 254 } }, tuft: '--grass-500' },
  'meadow-noon': { sky: ['--sky-400', '--sky-200'], hills: '--grass-400', ground: '--grass-500', sun: { x: 800, y: 90, r: 80 }, tuft: '--grass-700' },
  'forest-edge': { sky: ['--sky-200', '--sky-100'], hills: '--grass-500', ground: '--grass-400', trees: true, tuft: '--grass-500' },
  sunset: { sky: ['--dusk-400', '--dusk-200'], hills: '--grass-700', ground: '--grass-500', sun: { x: 1300, y: 560, r: 110 }, dusk: true, tuft: '--grass-700' },
  orchard: { sky: ['--sky-200', '--sky-100'], hills: '--grass-300', ground: '--grass-400', trees: true, tuft: '--grass-500' },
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
        {a.sun && (theme === 'sunset'
          ? <circle className={css.extra} cx={a.sun.x} cy={a.sun.y} r={a.sun.r} fill={v('--sun-400')} />
          : <g className={a.sun.phone ? `${css.extra} ${css.sunMoves}` : css.extra}
              style={a.sun.phone ? { '--_sun-dx': `${a.sun.phone.x - a.sun.x}px`, '--_sun-dy': `${a.sun.phone.y - a.sun.y}px` } as CSSProperties : undefined}>
              <Sun x={a.sun.x} y={a.sun.y} r={a.sun.r} /></g>)}
        {theme !== 'sunset' && <g className={css.extra}><Clouds dusk={a.dusk} /></g>}
        <path className={css.hillsFar} d="M-2000 620 C-1400 520 -800 560 -300 580 C200 600 600 500 1000 520 C1400 540 1700 480 2200 540 C2700 600 3300 520 4000 560 V1500 H-2000 Z"
          fill={v(a.hills)} opacity={a.dusk ? 0.45 : 0.55} />
        <path className={css.hillsNear} d={`M-2000 600 C-1500 470 -900 520 -400 560 C100 600 400 440 800 470 C1200 500 1500 430 2000 520 C2500 590 3200 470 4000 540 V1500 H-2000 Z`}
          fill={v(a.hills)} opacity={a.dusk ? 0.7 : 1} />
        {a.trees && <g className={css.extra}><Trees apples={theme === 'orchard'} /></g>}
        {theme === 'meadow-noon' && <g className={css.extra}><Butterflies /></g>}
        {theme === 'forest-edge' && <g className={css.extra}><FallingLeaf /></g>}
        <rect x="-2000" y="560" width="6000" height="1000" fill={v(a.ground)} />
        <g className={css.extra}><GrassTufts fill={v(a.tuft)} /></g>
        {theme === 'sunset' && <g className={css.extra}><Fireflies /></g>}
      </svg>
    </div>
  );
}
