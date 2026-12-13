import type { CSSProperties } from 'react';
import { useInView } from '@/ui/scenery/motion';
import { petals } from './HeroScene';
import css from './MeadowDecor.module.css';

/*
 * The games band's meadow (D-098): flowers, clover and grass tufts along both edges, so the mint band reads as grass
 * rather than a flat colour. Painted, decorative, kept to the gutters so it never sits under the cards' text. The sway
 * runs on the HTML wrapper (composited) and only while the band is on screen (data-live).
 */
const v = (n: string) => `var(${n})`;
const SPOTS = [
  { side: 'left', top: 6, s: 1, kind: 'flower', c: '--dir-left' }, { side: 'left', top: 32, s: 0.8, kind: 'clover' },
  { side: 'left', top: 58, s: 1.1, kind: 'tuft' }, { side: 'left', top: 82, s: 0.9, kind: 'flower', c: '--sun-400' },
  { side: 'right', top: 10, s: 0.9, kind: 'tuft' }, { side: 'right', top: 36, s: 1, kind: 'flower', c: '--violet-300' },
  { side: 'right', top: 62, s: 0.85, kind: 'clover' }, { side: 'right', top: 86, s: 1.05, kind: 'flower', c: '--white' },
] as const;
const PETALS = petals(6, 10, 7, 11);
const CLOVER = [0, 120, 240].map((a) => {
  const t = (a * Math.PI) / 180;
  const p = (x: number, y: number) => `${+(x * Math.cos(t) - y * Math.sin(t)).toFixed(2)} ${+(x * Math.sin(t) + y * Math.cos(t)).toFixed(2)}`;
  return `M0 0C${p(-14, -6)} ${p(-14, -24)} ${p(0, -18)}C${p(14, -24)} ${p(14, -6)} 0 0Z`;
}).join('');

function Art({ kind, c }: { kind: string; c?: string }) {
  if (kind === 'flower') return (
    <svg viewBox="-24 -24 48 76" focusable="false">
      <path d="M0 6 C -2 22 2 36 0 50" stroke={v('--grass-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M0 26 C 8 20 15 22 16 28 C 10 30 4 30 0 26" fill={v('--grass-500')} />
      <path d={PETALS} fill={v(c ?? '--white')} />
      <circle r="7" fill={v('--sun-600')} /><circle cx="-2" cy="-2" r="2.4" fill={v('--sun-100')} />
    </svg>
  );
  if (kind === 'clover') return (
    <svg viewBox="-30 -30 60 60" focusable="false">
      <path d={CLOVER} fill={v('--grass-500')} />
      <circle r="3" fill={v('--grass-700')} />
    </svg>
  );
  return (
    <svg viewBox="0 0 60 40" focusable="false">
      <path d="M10 40 C 10 24 6 14 0 6 C 12 14 16 26 18 40 Z M24 40 C 24 20 27 8 32 0 C 32 14 32 28 35 40 Z M40 40 C 42 26 48 16 60 10 C 52 20 49 30 49 40 Z" fill={v('--grass-500')} />
    </svg>
  );
}

export function MeadowDecor() {
  const [ref, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  return (
    <div ref={ref} className={css.decor} data-live={live || undefined} aria-hidden="true">
      {SPOTS.map((p, i) => (
        <span key={i} className={css.spot} data-side={p.side} data-sway={p.kind === 'clover' ? undefined : ''} style={{ top: `${p.top}%`, '--_s': p.s } as CSSProperties}>
          <Art kind={p.kind} c={'c' in p ? p.c : undefined} />
        </span>
      ))}
    </div>
  );
}

/**
 * The ground's texture tile (140 × 110 px, user space): grass blades, seeds and a clover. Shared with the strip of
 * meadow under the hero's hedge, which starts the same rows at its foot (`y="100%"`), so the texture runs on unbroken
 * from the hero into the games band.
 */
export function MeadowTex({ id, y }: { id: string; y?: string }) {
  return (
    <pattern id={id} y={y} width="140" height="110" patternUnits="userSpaceOnUse">
      <g stroke={v('--grass-500')} strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M14 30 q2 -8 -2 -14 M18 30 q0 -9 5 -13 M86 86 q2 -8 -2 -14 M90 86 q0 -9 5 -13 M118 40 q-2 -7 1 -12 M52 100 q1 -7 -2 -11" />
      </g>
      <path fill={v('--grass-400')} d="M58 24a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M126 92a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M32.4 70a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0M98.4 14a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0" />
      <path transform="translate(70 58) scale(0.42)" fill={v('--grass-500')} d={CLOVER} />
    </pattern>
  );
}

/**
 * The meadow's ground (D-098): a fine, repeating texture of grass blades, clover and seeds, so the games sit on grass and
 * not on a flat tint. It fills the whole band, from the hedge to the hills that close it (R5, product owner: it used to
 * fade out under the heading and stop above the hills); it is faint enough that the heading and lead keep AA over it.
 */
export function MeadowGround() {
  return (
    <svg className={css.ground} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <defs>
        <MeadowTex id="meadow-tex" />
      </defs>
      <rect className={css.tex} width="100%" height="100%" fill="url(#meadow-tex)" />
    </svg>
  );
}
