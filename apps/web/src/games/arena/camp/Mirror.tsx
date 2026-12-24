import { useEffect, useRef } from 'react';
import { TAU, easeOutCubic, starPath } from '../../kit/canvas';
import { useStill } from '../../kit/session';
import type { Look } from '../engine/types';
import { drawContestant, newRig, setPose } from '../render/art';
import { readPalette } from '../render/palette';
import { Art } from '../ui/Art';

const MS = 1000;

/**
 * The champion on its bit of log in all it wears, over the gear and the shop: when `beat` goes up (something was
 * bought or put on) it lifts its noodle and hops once inside a ring of stars, so what the coins paid for is seen on
 * it there and then. With reduced motion it does not hop: the stars stand round it for the same moment. The words say it too.
 */
export function Mirror({ look, beat, size = 104 }: { look: Look; beat: number; size?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(beat);
  const still = useStill();
  useEffect(() => {
    const fresh = beat > seen.current;
    seen.current = beat;
    const cv = box.current?.querySelector('canvas');
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv?.getContext('2d') ?? null; } catch { /* no canvas here (a test): the words carry it */ }
    if (!fresh || !cv || !ctx) return;
    const c = ctx;
    const dpr = cv.width / size;
    const pal = readPalette(cv);
    const rig = newRig();
    const from = performance.now();
    let id = 0;
    const step = (): void => {
      const k = Math.min(1, (performance.now() - from) / MS);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, size, size);
      c.translate(size / 2, size / 2);
      stage(c, size, look, still || k >= 1 ? setPose(rig, 'idle', 1, 0) : setPose(rig, 'cheer', k * 0.66, k * MS), pal);
      if (k < 1) {
        c.fillStyle = pal.star;
        c.globalAlpha = still ? 1 : Math.min(1, (1 - k) * 2.4);
        c.beginPath();
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; const d = size * (still ? 0.44 : 0.24 + 0.23 * easeOutCubic(k)); starPath(c, Math.cos(a) * d, Math.sin(a) * d, size * 0.04, still ? 0 : k * 3); }
        c.fill();
        c.globalAlpha = 1;
        id = requestAnimationFrame(step);
      }
    };
    step();
    return () => cancelAnimationFrame(id);
  }, [look, beat, size, still]);
  return <div ref={box} aria-hidden data-mirror className="shrink-0"><Art size={size} draw={(ctx, s, pal) => stage(ctx, s, look, setPose(newRig(), 'idle', 1, 0), pal)} /></div>;
}

function stage(ctx: CanvasRenderingContext2D, s: number, look: Look, rig: ReturnType<typeof newRig>, pal: ReturnType<typeof readPalette>): void {
  ctx.fillStyle = pal.log.edge; ctx.beginPath(); ctx.roundRect(-s * 0.42, s * 0.4, s * 0.84, s * 0.09, s * 0.04); ctx.fill();
  ctx.fillStyle = pal.log.face; ctx.beginPath(); ctx.roundRect(-s * 0.42, s * 0.38, s * 0.84, s * 0.08, s * 0.04); ctx.fill();
  drawContestant(ctx, look, rig, -s * 0.06, s * 0.39, s / 4.4, 1, pal, 0);
}
