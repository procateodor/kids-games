import type { CSSProperties } from 'react';
import css from './MeadowDecor.module.css';

/*
 * The games band's meadow (D-098): flowers, clover and grass tufts along both edges, so the mint band reads as grass
 * rather than a flat colour. Painted, decorative, kept to the gutters so it never sits under the cards' text.
 */
const v = (n: string) => `var(${n})`;
const SPOTS = [
  { side: 'left', top: 6, s: 1, kind: 'flower', c: '--dir-left' }, { side: 'left', top: 32, s: 0.8, kind: 'clover' },
  { side: 'left', top: 58, s: 1.1, kind: 'tuft' }, { side: 'left', top: 82, s: 0.9, kind: 'flower', c: '--sun-400' },
  { side: 'right', top: 10, s: 0.9, kind: 'tuft' }, { side: 'right', top: 36, s: 1, kind: 'flower', c: '--violet-300' },
  { side: 'right', top: 62, s: 0.85, kind: 'clover' }, { side: 'right', top: 86, s: 1.05, kind: 'flower', c: '--white' },
] as const;

function Art({ kind, c }: { kind: string; c?: string }) {
  if (kind === 'flower') return (
    <svg viewBox="-24 -24 48 76" className={css.sway}>
      <path d="M0 6 C -2 22 2 36 0 50" stroke={v('--grass-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M0 26 C 8 20 15 22 16 28 C 10 30 4 30 0 26" fill={v('--grass-500')} />
      {[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="0" cy="-10" rx="7" ry="11" fill={v(c ?? '--white')} transform={`rotate(${a})`} />)}
      <circle r="7" fill={v('--sun-600')} /><circle cx="-2" cy="-2" r="2.4" fill={v('--sun-100')} />
    </svg>
  );
  if (kind === 'clover') return (
    <svg viewBox="-30 -30 60 60">
      {[0, 120, 240].map((a) => <path key={a} d="M0 0 C -14 -6 -14 -24 0 -18 C 14 -24 14 -6 0 0 Z" fill={v('--grass-500')} transform={`rotate(${a})`} />)}
      <circle r="3" fill={v('--grass-700')} />
    </svg>
  );
  return (
    <svg viewBox="0 0 60 40" className={css.sway}>
      <path d="M10 40 C 10 24 6 14 0 6 C 12 14 16 26 18 40 Z M24 40 C 24 20 27 8 32 0 C 32 14 32 28 35 40 Z M40 40 C 42 26 48 16 60 10 C 52 20 49 30 49 40 Z" fill={v('--grass-500')} />
    </svg>
  );
}

export function MeadowDecor() {
  return (
    <div className={css.decor} aria-hidden="true">
      {SPOTS.map((p, i) => (
        <span key={i} className={css.spot} data-side={p.side} style={{ top: `${p.top}%`, '--_s': p.s, '--_i': i } as CSSProperties}>
          <Art kind={p.kind} c={'c' in p ? p.c : undefined} />
        </span>
      ))}
    </div>
  );
}

/**
 * The meadow's ground (D-098): a fine, repeating texture of grass blades, clover and seeds,  so the games sit on grass and not on a flat tint.
 */
export function MeadowGround() {
  return (
    <svg className={css.ground} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <defs>
        <pattern id="meadow-tex" width="140" height="110" patternUnits="userSpaceOnUse">
          <g stroke={v('--grass-500')} strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M14 30 q2 -8 -2 -14 M18 30 q0 -9 5 -13" /><path d="M86 86 q2 -8 -2 -14 M90 86 q0 -9 5 -13" />
            <path d="M118 40 q-2 -7 1 -12" /><path d="M52 100 q1 -7 -2 -11" />
          </g>
          <g fill={v('--grass-400')}>
            <circle cx="60" cy="24" r="2" /><circle cx="128" cy="92" r="2" /><circle cx="34" cy="70" r="1.6" /><circle cx="100" cy="14" r="1.6" />
          </g>
          <g transform="translate(70 58) scale(0.42)" fill={v('--grass-500')}>
            {[0, 120, 240].map((a) => <path key={a} d="M0 0 C -14 -6 -14 -24 0 -18 C 14 -24 14 -6 0 0 Z" transform={`rotate(${a})`} />)}
          </g>
        </pattern>
      </defs>
      <rect className={css.tex} width="100%" height="100%" fill="url(#meadow-tex)" />
    </svg>
  );
}
