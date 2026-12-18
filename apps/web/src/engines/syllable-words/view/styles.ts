import type { CSSProperties as S } from 'react';

/** The scene's inline styles (stage units = px in the 1600 × 900 stage); Scene.module.css keeps only selectors. */
const abs: S = { position: 'absolute' };
const font = (size: number): S => ({ font: `800 ${size}px/1 var(--font-display)` });
/** A picture card: a slab (D-120), its face, edge and light from slab.module.css and the `card` class (Scene.module.css). */
const card: S = { ...abs, padding: 14, border: 0, borderRadius: 28 };
const plate: S = { ...abs, pointerEvents: 'none', opacity: 0, background: 'var(--plate-bg)', color: 'var(--plate-text)', boxShadow: 'var(--shadow-2)' };

export const st = {
  scene: { ...abs, inset: 0 },
  layer: { ...abs, left: 0, top: 0, pointerEvents: 'none', overflow: 'visible' },
  svg: { display: 'block', width: '100%', height: '100%', overflow: 'visible' },
  part: { ...abs, display: 'block', pointerEvents: 'none' },
  moves: { ...abs, display: 'block', pointerEvents: 'none', transition: 'left 420ms var(--ease-out)' },
  fill: { ...abs, inset: 0, display: 'block' },
  onBack: { ...abs, inset: '-14px -2px 26px', display: 'block' },
  group: { ...abs, inset: 0, pointerEvents: 'none' },
  button: { pointerEvents: 'auto' },
  piece: { ...abs, pointerEvents: 'none', borderRadius: 76, background: 'radial-gradient(circle at 30% 25%, var(--grass-300), var(--grass-400) 55%, var(--grass-500))',
    boxShadow: '0 0 0 var(--_lw, 0px) var(--_line, transparent)' },
  letter: { ...abs, display: 'grid', placeItems: 'center', pointerEvents: 'none', ...font(76), color: 'var(--ink-900)', textShadow: '0 0 6px var(--cream-50), 0 0 2px var(--cream-50)' },
  gap: { ...abs, padding: 0, border: 0, background: 'none' },
  gapLine: (cut: boolean, marked: boolean): S => ({ ...abs, left: '50%', top: 16, bottom: 16, translate: '-2px 0',
    borderLeft: marked ? '6px solid var(--retry-500)' : cut ? 0 : '4px dotted var(--_line, var(--white))' }),
  pic: { ...card, zIndex: 8 },
  option: { ...card, padding: '12px 12px 64px' },
  thumb: { ...card, padding: 8, borderRadius: 20, pointerEvents: 'none' },
  choice: { ...abs, padding: 0, border: 0, borderRadius: 28 },
  word: { ...abs, left: 0, right: 0, bottom: 10, display: 'flex', justifyContent: 'center', gap: 10, ...font(40), color: 'var(--ink-900)' },
  first: { padding: '0 6px', borderRadius: 10, background: 'var(--sun-100)' },
  badgeSmall: { ...abs, right: -12, top: -12, width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--success-500)',
    color: 'var(--white)', border: '3px solid var(--white)' },
  badge: { ...abs, right: -16, top: -16, width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--success-500)',
    color: 'var(--white)', border: '4px solid var(--white)', ...font(36) },
  bite: { ...abs, right: '16%', top: '26%', width: '26%', height: '50%', pointerEvents: 'none', overflow: 'visible', fill: 'var(--_card, var(--cream-50))',
    stroke: 'var(--earth-300)', strokeWidth: 3, strokeLinejoin: 'round' },
  mark: { ...abs, zIndex: 25, display: 'grid', placeItems: 'center', width: 56, height: 56, borderRadius: '50%', pointerEvents: 'none',
    background: 'var(--retry-tint)', color: 'var(--retry-ink)', border: '4px solid var(--retry-500)', ...font(34) },
  bubble: { ...abs, pointerEvents: 'none', opacity: 0, color: 'var(--plate-text)', zIndex: 45, display: 'grid', placeItems: 'center', borderRadius: 30, ...font(48) },
  say: { ...plate, zIndex: 46, left: 0, top: 0, translate: '-50% 0', padding: '10px 28px', borderRadius: 999, whiteSpace: 'nowrap', ...font(56) },
  btnLabel: { display: 'inline-flex', alignItems: 'center', gap: 10, ...font(36) },
  sparkle: { ...abs, zIndex: 45, width: 180, height: 180, pointerEvents: 'none', opacity: 0, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(255, 201, 60, 0.9) 0 10%, rgba(255, 201, 60, 0) 11% 24%, rgba(255, 255, 255, 0.9) 25% 28%, rgba(255, 255, 255, 0) 29%)' },
  syl: { fontWeight: 800, fontFamily: 'var(--font-display)' },
} satisfies Record<string, S | ((...a: never[]) => S)>;
