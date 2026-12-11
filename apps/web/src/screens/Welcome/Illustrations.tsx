import type { CSSProperties } from 'react';
import css from './Illustrations.module.css';

/*
 * Small painted illustrations for the landing's grown-up cards and the „Ce urmează” gifts (D-098). Palette colours
 * as SVG attributes; motion in Illustrations.module.css (transforms and opacity, paused under reduced motion).
 */
const v = (n: string) => `var(${n})`;

/** Starts in seconds: a rocket lifting off a classroom board. */
export function Rocket() {
  return (
    <svg className={css.art} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      {/* a classroom whiteboard on its stand, a sum on it and a dashed launch trail */}
      <path d="M44 104 L36 118 M116 104 L124 118" stroke={v('--wood-600')} strokeWidth="4" strokeLinecap="round" />
      <rect x="26" y="52" width="108" height="56" rx="6" fill={v('--white')} stroke={v('--stone-500')} strokeWidth="4" />
      <path d="M38 70 h12 M44 64 v12 M58 70 h10 M74 66 h10 M74 74 h10" stroke={v('--violet-500')} strokeWidth="3" strokeLinecap="round" />
      <rect x="90" y="62" width="14" height="14" rx="3" fill={v('--sun-400')} />
      <path d="M54 96 C 70 92 84 82 96 62" stroke={v('--dir-left')} strokeWidth="2.5" strokeDasharray="4 5" fill="none" strokeLinecap="round" />
      <rect x="60" y="108" width="40" height="5" rx="2.5" fill={v('--stone-300')} />
      <g className={css.rocket}><g transform="translate(34 -16) rotate(28 80 60) scale(0.62)">
        <path className={css.flame} d="M80 86 C 72 98 76 108 80 114 C 84 108 88 98 80 86 Z" fill={v('--carrot-500')} />
        <path className={css.flame} d="M80 90 C 76 98 78 104 80 108 C 82 104 84 98 80 90 Z" fill={v('--sun-400')} />
        <path d="M80 18 C 96 30 98 58 92 84 H68 C 62 58 64 30 80 18 Z" fill={v('--white')} />
        <path d="M80 18 C 96 30 98 58 92 84 H84 C 88 58 88 34 80 18 Z" fill={v('--stone-300')} />
        <circle cx="80" cy="50" r="9" fill={v('--dir-up')} /><circle cx="77" cy="47" r="3" fill={v('--white')} opacity="0.8" />
        <path d="M68 66 L56 86 H68 Z M92 66 L104 86 H92 Z" fill={v('--apple-500')} />
      </g></g>
      {[[34, 30], [126, 22], [118, 52]].map(([x, y], i) => (
        <path key={i} className={css.twinkle} style={{ animationDelay: `${i * -0.7}s` }} transform={`translate(${x} ${y})`}
          d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill={v('--sun-400')} />
      ))}
    </svg>
  );
}

/** Safe for children: a shield with a heart, glowing gently. */
export function Shield() {
  return (
    <svg className={css.art} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <circle className={css.halo} cx="80" cy="60" r="50" fill={v('--violet-300')} opacity="0.25" />
      <g className={css.beat}>
        <path d="M80 12 L120 26 V58 C 120 84 102 100 80 110 C 58 100 40 84 40 58 V26 Z" fill={v('--violet-500')} />
        <path d="M80 12 L120 26 V58 C 120 84 102 100 80 110 Z" fill={v('--violet-600')} />
        <path d="M80 22 L110 32 V58 C 110 78 96 91 80 99 C 64 91 50 78 50 58 V32 Z" fill={v('--violet-300')} opacity="0.35" />
        <path d="M80 82 C 64 70 58 62 58 54 A 11 11 0 0 1 80 48 A 11 11 0 0 1 102 54 C 102 62 96 70 80 82 Z" fill={v('--apple-500')} />
        <ellipse cx="70" cy="53" rx="4" ry="2.5" fill={v('--white')} opacity="0.7" />
      </g>
      {[[34, 40], [128, 34], [124, 88]].map(([x, y], i) => (
        <path key={i} className={css.twinkle} style={{ animationDelay: `${i * -0.8}s` }} transform={`translate(${x} ${y})`}
          d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" fill={v('--sun-400')} />
      ))}
    </svg>
  );
}

/** Works offline: a tablet with a green check while a crossed-out cloud drifts by. */
export function Offline() {
  return (
    <svg className={css.art} viewBox="0 0 160 120" aria-hidden="true" focusable="false">
      <g className={css.cloud}>
        <path d="M110 34 a12 12 0 0 1 22 -2 a10 10 0 0 1 4 19 h-30 a9 9 0 0 1 4 -17 Z" fill={v('--stone-300')} />
        <path d="M112 26 L136 56" stroke={v('--apple-500')} strokeWidth="4" strokeLinecap="round" />
      </g>
      <rect x="34" y="22" width="76" height="92" rx="12" fill={v('--night-700')} />
      <rect x="40" y="30" width="64" height="72" rx="6" fill={v('--sky-200')} />
      <circle cx="72" cy="108" r="3" fill={v('--night-500')} />
      <g className={css.check}>
        <circle cx="72" cy="64" r="20" fill={v('--success-500')} />
        <path d="M62 64 L69 71 L83 57" stroke={v('--white')} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** A wrapped gift whose lid pops up now and then, showing a glowing „?”. */
const BURST = [[-40, -34, '--sun-400', 1.1], [0, -52, '--dir-left', 1.3], [40, -36, '--violet-500', 1], [-56, -6, '--water-600', 0.8], [56, -10, '--grass-500', 0.9]] as const;

export function Gift({ box, ribbon, delay }: { box: string; ribbon: string; delay: number }) {
  return (
    <svg className={css.gift} viewBox="0 0 140 130" aria-hidden="true" focusable="false" style={{ animationDelay: `${delay}s` }}>
      <ellipse cx="70" cy="122" rx="46" ry="6" fill={v('--ink-900')} opacity="0.12" />
      <circle className={css.glow} cx="70" cy="58" r="30" fill={v('--sun-100')} style={{ animationDelay: `${delay}s` }} />
      {BURST.map(([dx, dy, c, r], i) => (
        <path key={i} className={css.spark} d="M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8 Z" fill={v(c)}
          transform={`translate(70 60) scale(${r})`} style={{ animationDelay: `${delay}s`, '--_dx': `${dx}px`, '--_dy': `${dy}px` } as CSSProperties} />
      ))}
      <rect x="28" y="62" width="84" height="58" rx="8" fill={v(box)} />
      <rect x="28" y="62" width="84" height="58" rx="8" fill={v('--white')} opacity="0.12" />
      <rect x="62" y="62" width="16" height="58" fill={v(ribbon)} />
      <g className={css.lid} style={{ animationDelay: `${delay}s` }}>
        <rect x="22" y="48" width="96" height="18" rx="6" fill={v(box)} />
        <rect x="22" y="48" width="96" height="8" rx="4" fill={v('--white')} opacity="0.25" />
        <rect x="62" y="48" width="16" height="18" fill={v(ribbon)} />
        <path d="M70 48 C 52 30 40 38 48 46 C 54 50 64 48 70 48 C 76 48 86 50 92 46 C 100 38 88 30 70 48 Z" fill={v(ribbon)} />
      </g>
    </svg>
  );
}
