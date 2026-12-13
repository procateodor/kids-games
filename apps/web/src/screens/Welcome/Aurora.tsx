import type { CSSProperties } from 'react';
import { useInView } from '@/ui/scenery/motion';
import css from './Aurora.module.css';

/*
 * A soft, living backdrop for the grown-ups' sections (D-098): large colour clouds that drift slowly, a fine dot grid
 * and a few floating shapes (rings, stars, squiggles). The clouds are radial gradients that are already soft at the
 * edge, so nothing is blurred; palette colours are inline; motion is transform/opacity only and runs only on screen.
 */
const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number>) => o as CSSProperties;
const BLOBS = [
  { x: -6, y: 4, s: 46, c: '--violet-300', d: 0 }, { x: 62, y: -4, s: 40, c: '--sun-400', d: -6 },
  { x: 30, y: 44, s: 38, c: '--water-400', d: -12 }, { x: 76, y: 56, s: 44, c: '--ear-pink', d: -3 }, { x: -4, y: 70, s: 36, c: '--grass-400', d: -9 },
] as const;
const SHAPES = [
  { k: 'ring', x: 2.5, y: 10, c: '--violet-500', r: 0 }, { k: 'star', x: 95, y: 8, c: '--sun-600', r: 12 }, { k: 'squiggle', x: 94, y: 42, c: '--dir-left', r: -10 },
  { k: 'ring', x: 96, y: 78, c: '--water-600', r: 0 }, { k: 'star', x: 1.5, y: 52, c: '--grass-700', r: -8 }, { k: 'squiggle', x: 2, y: 88, c: '--violet-500', r: 14 },
] as const;

function Shape({ k, c }: { k: string; c: string }) {
  if (k === 'ring') return <svg viewBox="-20 -20 40 40"><circle r="14" fill="none" stroke={v(c)} strokeWidth="5" /></svg>;
  if (k === 'star') return <svg viewBox="-20 -20 40 40"><path d="M0 -16 L4.5 -5 L16 -4 L7 4 L10 16 L0 9 L-10 16 L-7 4 L-16 -4 L-4.5 -5 Z" fill={v(c)} /></svg>;
  return <svg viewBox="0 0 60 24"><path d="M4 14 q8 -12 16 0 t16 0 t16 0" fill="none" stroke={v(c)} strokeWidth="5" strokeLinecap="round" /></svg>;
}

/** A cloud: the colour holds in the middle and fades out over the outer half (two stacked gradients, no filter). */
const cloud = (c: string) => `radial-gradient(closest-side, ${v(c)}, transparent), radial-gradient(closest-side, ${v(c)}, transparent 62%)`;

export function Aurora({ shapes = true }: { shapes?: boolean } = {}) {
  const [ref, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  return (
    <div ref={ref} className={css.aurora} data-live={live || undefined} aria-hidden="true">
      {BLOBS.map((b, i) => (
        <span key={i} className={css.blob} style={px({ left: `${b.x}%`, top: `${b.y}%`, width: `${b.s}vw`, background: cloud(b.c), '--_d': `${b.d}s` })} />
      ))}
      <span className={css.dots} />
      {shapes && SHAPES.map((s, i) => (
        <span key={i} className={css.shape} style={px({ left: `${s.x}%`, top: `${s.y}%`, rotate: `${s.r}deg`, '--_i': i })}><Shape k={s.k} c={s.c} /></span>
      ))}
    </div>
  );
}
