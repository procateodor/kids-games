import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import css from '../Library.module.css';

const v = (n: string) => `var(${n})`;

/**
 * The library's sky cap picture (D-102, app plan §2 Library): Țup and Martinel peek over the hedge beside the landing's
 * signpost pointing to the games. One loop (the friends breathe, on one composited wrapper, only while the cap is on
 * screen). Decorative; palette colours inline.
 */
export function CapDecor() {
  return (
    <span className={css.decor}>
      <svg className={css.sign} viewBox="0 0 120 150" focusable="false">
        <rect x="54" y="30" width="12" height="120" rx="5" fill={v('--wood-600')} />
        <rect x="56" y="30" width="4" height="120" rx="2" fill={v('--wood-400')} opacity="0.6" />
        <path d="M14 34 H92 L108 48 L92 62 H14 Z" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="3" strokeLinejoin="round" />
        <path d="M106 74 H30 L14 88 L30 102 H106 Z" fill={v('--wood-400')} stroke={v('--wood-800')} strokeWidth="3" strokeLinejoin="round" />
        {/* a play triangle and a star: where the games and the album are, without words */}
        <path d="M48 41 L62 48 L48 55 Z" fill={v('--wood-800')} strokeLinejoin="round" />
        <path d="M64 80 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8 Z" fill={v('--wood-800')} />
        <circle cx="60" cy="24" r="10" fill={v('--leaf-500')} /><circle cx="70" cy="28" r="7" fill={v('--grass-500')} />
      </svg>
      <span className={css.friends}>
        <CharacterRenderer character="tup" size={118} />
        <CharacterRenderer character="martinel" size={104} facing="left" />
      </span>
    </span>
  );
}
