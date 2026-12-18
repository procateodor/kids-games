import { motion } from 'motion/react';
import type { Fx } from './poses';
import type { Pt } from './types';
import { SPARKLE_PATH, c } from './paint';

/*
 * Little effects around a pose: sparkles (celebrate), thought dots (think), floating Zs (sleep), surprise marks.
 * Drawn outside the character's body so they never mirror or tilt with it; when motion is off they hold a still frame.
 */

const SPARKLES = [
  [14, 42, 'gold-500', 1],
  [106, 34, 'pink-500', 0.8],
  [8, 84, 'blue-500', 0.7],
  [110, 78, 'gold-500', 1],
  [60, 6, 'purple-500', 0.85],
] as const;

export function Effects({ fx, anchor, flip, animated }: { fx?: Fx; anchor: Pt; flip: boolean; animated: boolean }) {
  if (!fx) return null;
  const ax = flip ? 120 - anchor[0] : anchor[0];
  const ay = anchor[1];
  const s = flip ? -1 : 1;
  const loop = (duration: number, delay = 0, repeatDelay = 0) =>
    animated ? { duration, delay, repeatDelay, repeat: Infinity, ease: 'easeInOut' as const } : { duration: 0 };

  if (fx === 'sparkles') {
    return (
      <g aria-hidden>
        {SPARKLES.map(([x, y, col, k], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
            <motion.path
              d={SPARKLE_PATH}
              fill={c(col)}
              initial={false}
              animate={animated ? { scale: [0, 1.15, 0], rotate: [0, 45, 90], opacity: [0, 1, 0] } : { scale: i % 2 ? 0.8 : 1, rotate: 0, opacity: 1 }}
              transition={loop(1.2, i * 0.22, 0.25)}
            />
          </g>
        ))}
      </g>
    );
  }

  if (fx === 'thought') {
    const dots = [[0, 0, 2.4], [6, -6, 3.2], [14, -13, 4.4]] as const;
    return (
      <g aria-hidden className="fill-muted-foreground">
        {dots.map(([dx, dy, r], i) => (
          <motion.circle
            key={i}
            cx={ax + dx * s}
            cy={ay + dy}
            r={r}
            initial={false}
            animate={animated ? { opacity: [0.25, 1, 1, 0.25], scale: [0.8, 1.1, 1, 0.8] } : { opacity: 1, scale: 1 }}
            transition={loop(1.6, i * 0.25)}
          />
        ))}
      </g>
    );
  }

  if (fx === 'zzz') {
    const zs = [[0, 0, 9], [7, -9, 11], [15, -20, 13]] as const;
    return (
      <g aria-hidden className="fill-info-text" fontWeight={900} fontFamily="inherit">
        {zs.map(([dx, dy, size], i) => (
          <motion.text
            key={i}
            x={ax + dx * s}
            y={ay + dy + 8}
            fontSize={size}
            textAnchor="middle"
            initial={false}
            animate={animated ? { opacity: [0, 1, 0], y: [6, -2, -10], x: [0, 2 * s, 4 * s] } : { opacity: i === 1 ? 0.6 : 1, y: 0, x: 0 }}
            transition={loop(2.4, i * 0.8)}
          >
            z
          </motion.text>
        ))}
      </g>
    );
  }

  // surprise: three short strokes fanning out from the upper side of the head
  return (
    <g aria-hidden stroke={c('orange-500')} strokeWidth={3} strokeLinecap="round">
      {[-70, -35, 0].map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const angle = flip ? 180 - deg : deg;
        return (
          <g key={deg} transform={`translate(${ax + Math.cos(a) * 5 * s} ${ay + Math.sin(a) * 5}) rotate(${angle})`}>
            <motion.path
              d="M0 0 L8 0"
              initial={false}
              animate={animated ? { scaleX: [0.3, 1.2, 1, 1], opacity: [0, 1, 1, 0] } : { scaleX: 1, opacity: 1 }}
              transition={animated ? { duration: 2.2, delay: i * 0.04, times: [0, 0.12, 0.5, 1], repeat: Infinity, ease: 'easeOut' } : { duration: 0 }}
            />
          </g>
        );
      })}
    </g>
  );
}
