import type { CSSProperties } from 'react';
import { useInView } from './motion';
import css from './Hills.module.css';

/**
 * A rounded edge between two bands of the landing (D-098): the band above shows behind, one or more soft back hills
 * (`layers`, back to front), and the band below rises in front. Optional grass tufts on the crest, or twinkling
 * stars above it (dusk). Colours are CSS colours (semantic or palette custom properties). Decorative. The tufts and
 * stars animate their HTML wrappers (composited), on the meadow's one shared period, and only while the edge is on
 * screen (data-live).
 */
const BACK = [
  'M0 64 C 180 18 360 20 540 50 C 720 80 880 30 1060 28 C 1240 26 1340 56 1440 44 V140 H0 Z',
  'M0 82 C 160 44 340 48 560 74 C 780 100 960 52 1160 58 C 1300 62 1380 74 1440 70 V140 H0 Z',
];
const FRONT = 'M0 100 C 200 66 380 70 600 92 C 820 114 1000 74 1200 78 C 1320 80 1390 92 1440 90 V140 H0 Z';
const STARS = [[6, 62], [15, 78], [27, 58], [38, 74], [52, 60], [63, 80], [74, 64], [86, 76], [95, 60]] as const;

export function Hills({ above, below, layers, tufts, flip = false, stars = false }:
  { above: string; below: string; layers: string[]; tufts?: string; flip?: boolean; stars?: boolean }) {
  const [ref, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  return (
    <div ref={ref} className={css.hills} style={{ '--_above': above, '--_below': below } as CSSProperties} data-flip={flip || undefined}
      data-live={live || undefined} aria-hidden="true">
      <svg viewBox="0 0 1440 140" preserveAspectRatio="none" focusable="false">
        {layers.map((c, i) => <path key={c + i} d={BACK[Math.min(i, BACK.length - 1)]} fill={c} opacity={layers.length > 1 && i === 0 ? 0.6 : 0.85} />)}
        <path d={FRONT} fill="var(--_below)" />
      </svg>
      {stars && STARS.map(([x, y], i) => (
        <span key={i} className={css.star} style={{ left: `${x}%`, top: `${y}%` }}>
          <svg viewBox="-10 -10 20 20" focusable="false"><path d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z" fill="var(--sun-100)" /></svg>
        </span>
      ))}
      {tufts && [8, 23, 47, 71, 90].map((x) => (
        <span key={x} className={css.tuft} style={{ left: `${x}%` }}>
          <svg viewBox="0 0 40 30" focusable="false">
            <path d="M6 30 C 6 18 4 10 0 4 C 8 10 11 18 12 30 Z M16 30 C 16 14 18 6 22 0 C 22 10 22 20 24 30 Z M27 30 C 28 20 32 12 40 8 C 35 15 33 22 33 30 Z" fill={tufts} />
          </svg>
        </span>
      ))}
    </div>
  );
}
