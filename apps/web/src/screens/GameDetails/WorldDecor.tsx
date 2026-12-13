import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import css from '../GameDetails.module.css';

const v = (n: string) => `var(${n})`;

/** Țup's world: the game's grass tiles running over the hill to a rock and a carrot. */
function Meadow() {
  return (
    <svg viewBox="0 0 320 110" focusable="false">
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${12 + i * 62} ${58 - i * 6})`}>
          <rect y="6" width="56" height="44" rx="10" fill={v('--grass-700')} opacity="0.55" />
          <rect width="56" height="44" rx="10" fill={i % 2 ? v('--grass-300') : v('--grass-400')} />
          <rect x="6" y="4" width="44" height="8" rx="4" fill={v('--white')} opacity="0.3" />
        </g>
      ))}
      <path d="M86 56 Q98 34 112 40 Q124 34 130 56 Z" fill={v('--stone-500')} />
      <path d="M94 50 Q102 40 112 44" fill="none" stroke={v('--stone-300')} strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(222 8) rotate(-14)">
        <path d="M14 20 C 8 40 12 62 18 70 C 24 62 28 40 22 20 Z" fill={v('--carrot-500')} stroke={v('--carrot-700')} strokeWidth="2" />
        <path d="M18 20 C 10 8 6 2 10 0 M18 20 C 18 8 20 0 24 0 M18 20 C 24 10 30 6 32 8" fill="none" stroke={v('--leaf-500')} strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Martinel's orchard: two apple trees and the small balance standing level between them. */
function Orchard() {
  const tree = (x: number, s: number) => (
    <g transform={`translate(${x} 0) scale(${s})`}>
      <rect x="-6" y="40" width="12" height="62" rx="5" fill={v('--wood-600')} />
      <circle cx="-22" cy="40" r="26" fill={v('--grass-500')} /><circle cx="20" cy="38" r="28" fill={v('--grass-500')} />
      <circle cx="0" cy="20" r="30" fill={v('--grass-400')} />
      {[[-24, 36], [10, 16], [24, 46], [-6, 50], [-14, 12]].map(([ax, ay]) => <circle key={`${ax}${ay}`} cx={ax} cy={ay} r="6" fill={v('--apple-500')} />)}
    </g>
  );
  return (
    <svg viewBox="0 0 320 110" focusable="false">
      {tree(48, 1)}
      {tree(262, 0.86)}
      <g transform="translate(155 40)">
        <path d="M-6 66 L0 6 L6 66 Z" fill={v('--wood-600')} />
        <rect x="-26" y="62" width="52" height="8" rx="4" fill={v('--wood-800')} />
        <rect x="-52" y="4" width="104" height="6" rx="3" fill={v('--wood-400')} />
        <circle r="6" cy="7" fill={v('--sun-400')} />
        {[-46, 46].map((x) => (
          <g key={x}>
            <path d={`M${x} 10 L${x - 12} 34 M${x} 10 L${x + 12} 34`} stroke={v('--wood-800')} strokeWidth="2" />
            <path d={`M${x - 18} 34 H${x + 18} L${x + 12} 42 H${x - 12} Z`} fill={v('--sun-400')} />
            <circle cx={x} cy="28" r="6" fill={v('--apple-500')} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * The details cap in the game's world (D-102, app plan §2 Game details): Țup's tiled meadow or Martinel's orchard on
 * the hills under the title, and on phones the game's friend peeking over the hedge (on larger screens the friend
 * stands beside the preview window instead). Decorative.
 */
export function WorldDecor({ engine, mascot }: { engine: string; mascot: string }) {
  return (
    <span className={css.world}>
      <span className={css.land}>{engine === 'number-balance' ? <Orchard /> : engine === 'grid-navigation' ? <Meadow /> : null}</span>
      <span className={css.peek}><CharacterRenderer character={mascot as CharacterId} size={96} facing="left" /></span>
    </span>
  );
}
