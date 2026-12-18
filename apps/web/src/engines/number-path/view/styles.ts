import type { CSSProperties } from 'react';

/*
 * Static layout styles of the scene, kept out of the CSS module so that the engine's stylesheet stays within its share
 * of the CSS budget (D-102: the engine chunk has room, the CSS total has little). Everything that changes with the
 * colour theme, reduced motion or a state attribute stays in Scene.module.css.
 */
const abs: CSSProperties = { position: 'absolute', pointerEvents: 'none' };
export const S = {
  layer: (z: number): CSSProperties => ({ ...abs, inset: 0, zIndex: z }),
  svgLayer: (z: number): CSSProperties => ({ ...abs, left: 0, top: 0, zIndex: z, maxWidth: 'none', overflow: 'visible' }),
  brook: { ...abs, top: 0, zIndex: 1, maxWidth: 'none' } as CSSProperties,
  nightTint: { position: 'absolute', left: -2400, top: -1600, width: 6400, height: 4200,
    background: 'linear-gradient(rgb(24, 22, 58) 1880px, rgba(20, 18, 48, 0.6) 2080px)' } as CSSProperties,
  sky: { position: 'absolute', left: 0, top: 0, maxWidth: 'none' } as CSSProperties,
  shimmer: { position: 'absolute', width: 120, height: 8, borderRadius: 4, background: 'var(--_water-light)', opacity: 0.6 } as CSSProperties,
  lily: { position: 'absolute', width: 74, height: 40, borderRadius: '50%', background: 'radial-gradient(circle at 30% 30%, var(--grass-300), var(--leaf-500))',
    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 50%, 40% 100%, 0 100%)' } as CSSProperties,
  carrot: { ...abs, zIndex: 3, transformOrigin: '50% 90%' } as CSSProperties,
  markBadge: { position: 'absolute', right: -10, top: -14, display: 'grid', placeItems: 'center', width: 46, height: 46, borderRadius: '50%',
    background: 'var(--retry-500)', color: 'var(--white)', font: '800 34px/1 var(--font-display)' } as CSSProperties,
  tick: { position: 'absolute', width: 80, textAlign: 'center', fontSize: 34, lineHeight: 1, color: 'var(--_tick)' } as CSSProperties,
  mark: { position: 'absolute', width: 44, height: 16, borderRadius: '50%', border: '4px solid var(--_tick)', opacity: 0.55 } as CSSProperties,
  /* a glass plate (Scene adds ui/scenery/glass `glass plate`): it holds the found chips and is not pressed (D-105) */
  shelf: { position: 'absolute', zIndex: 25, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, borderRadius: 34,
    pointerEvents: 'none' } as CSSProperties,
  /* a found chip is a little slab (D-120: engine-kit/art/slab.module.css), an empty one its dashed place */
  chip: (filled: boolean): CSSProperties => ({ display: 'grid', placeItems: 'center', width: 120, height: 52, borderRadius: 26, boxSizing: 'border-box',
    color: 'var(--success-ink)', font: '800 34px/1 var(--font-display)',
    ...(filled ? { '--slab-face': 'var(--success-tint)', '--slab-edge': 'var(--success-ink)', '--slab-depth': '6px', marginTop: -6 } as CSSProperties : { border: '4px dashed var(--ink-400)' }) }),
  frog: { position: 'absolute', zIndex: 21, pointerEvents: 'none', transformOrigin: '50% 100%' } as CSSProperties,
  tup: { ...abs, left: 0, top: 0, zIndex: 25, willChange: 'transform' } as CSSProperties,
  tupShadow: { position: 'absolute', left: '20%', right: '20%', bottom: '-3%', height: '8%', borderRadius: '50%', background: 'rgba(20, 18, 48, 0.22)' } as CSSProperties,
  arc: { fill: 'none', stroke: 'var(--white)', strokeWidth: 6, strokeLinecap: 'round', strokeDasharray: '2 14' } as CSSProperties,
  arcLabel: { font: '800 34px/1 var(--font-display)', fill: 'var(--white)', stroke: 'var(--ink-900)', strokeWidth: 6, paintOrder: 'stroke' } as CSSProperties,
};

/** The transient effects (Scene `spawnFx`): size, shape and colour of one particle. */
export const FX: Record<'ripple' | 'drop' | 'crumb' | 'sparkle', Partial<CSSStyleDeclaration>> = {
  ripple: { width: '120px', height: '30px', margin: '-15px 0 0 -60px', borderRadius: '50%', border: '4px solid var(--white)' },
  drop: { width: '12px', height: '16px', margin: '-8px 0 0 -6px', borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'var(--water-400)' },
  crumb: { width: '12px', height: '9px', margin: '-4px 0 0 -6px', borderRadius: '4px', background: 'var(--carrot-500)' },
  sparkle: { width: '16px', height: '16px', margin: '-8px 0 0 -8px', background: 'var(--sun-400)', clipPath: 'polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)' },
};
