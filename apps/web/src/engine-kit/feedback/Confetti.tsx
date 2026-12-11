import { forwardRef } from 'react';
import confetti from 'canvas-confetti';
import css from './Confetti.module.css';

const COLOURS = ['--violet-500', '--sun-400', '--dir-left', '--dir-up', '--success-500', '--white'];
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#6B4DE6';

/** One canvas above the stage, `pointer-events: none` (doc 08 §6). */
export const ConfettiCanvas = forwardRef<HTMLCanvasElement>(function ConfettiCanvas(_, ref) {
  return <canvas ref={ref} className={css.canvas} aria-hidden="true" />;
});

export function fireConfetti(canvas: HTMLCanvasElement, preset: 'level' | 'band', o: { reduced: boolean; lowPerf: boolean }) {
  if (o.reduced) return;
  try { if (!canvas.getContext('2d')) return; } catch { return; }
  const fire = confetti.create(canvas, { resize: true, useWorker: false });
  const total = o.lowPerf ? 60 : preset === 'band' ? 120 : 80;
  const base = { colors: COLOURS.map(token), ticks: 150, gravity: 1.1, scalar: 1.2, startVelocity: 48, spread: 62 };
  void fire({ ...base, particleCount: total / 2, angle: 60, origin: { x: 0, y: 0.95 } });
  void fire({ ...base, particleCount: total / 2, angle: 120, origin: { x: 1, y: 0.95 } });
}
