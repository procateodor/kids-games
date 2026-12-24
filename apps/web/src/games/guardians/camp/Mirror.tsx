import { useEffect, useRef } from 'react';
import { TAU, easeInOut, easeOutCubic, starPath } from '../../kit/canvas';
import { useStill } from '../../kit/session';
import type { PartId, PilotId, RocketId } from '../engine/data';
import type { PaintId } from '../looks';
import { drawRocket } from '../render/art';
import { readPalette, type Palette } from '../render/palette';
import { Art } from '../ui/Art';

const MS = 1100;

/**
 * The rocket with all its parts on, over the list of them: when `beat` goes up (a part was bought) it takes one small
 * jump on its flame inside a ring of stars, so what the raindrops paid for is seen on it there and then. With reduced
 * motion it stands still: the stars stand round it for the same moment. The words say it too.
 */
export function Mirror({ rocket, paint, pilot, parts, beat, size = 112 }: { rocket: RocketId; paint: PaintId; pilot: PilotId; parts: Record<PartId, number>; beat: number; size?: number }) {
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
    const from = performance.now();
    let id = 0;
    const step = (): void => {
      const k = Math.min(1, (performance.now() - from) / MS);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, size, size);
      c.translate(size / 2, size / 2);
      const up = still || k >= 1 ? 0 : Math.sin(easeInOut(k) * Math.PI);
      if (k < 1) {
        c.fillStyle = pal.gold.face;
        c.globalAlpha = still ? 1 : Math.min(1, (1 - k) * 2.4);
        c.beginPath();
        for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.2; const d = size * (still ? 0.44 : 0.22 + 0.24 * easeOutCubic(k)); starPath(c, Math.cos(a) * d, Math.sin(a) * d, size * 0.035, still ? 0 : k * 3); }
        c.fill();
        c.globalAlpha = 1;
      }
      paintIt(c, size, up, pal);
      if (k < 1) id = requestAnimationFrame(step);
    };
    const paintIt = (g: CanvasRenderingContext2D, s: number, up: number, p: Palette): void => {
      const u = s * 0.62;
      const y = s * 0.04 - up * s * 0.08;
      if (up > 0) { g.fillStyle = p.flame; g.beginPath(); g.moveTo(-u * 0.13, y + u * 0.5); g.lineTo(0, y + u * (0.5 + 0.34 * up)); g.lineTo(u * 0.13, y + u * 0.5); g.closePath(); g.fill(); }
      g.save(); g.translate(0, y); drawRocket(g, rocket, p.paint[paint], pilot, u, p, 0, parts); g.restore();
    };
    step();
    return () => cancelAnimationFrame(id);
  }, [rocket, paint, pilot, parts, beat, size, still]);
  return <div ref={box} aria-hidden data-mirror className="shrink-0"><Art size={size} draw={(ctx, s, pal) => { ctx.translate(0, s * 0.04); drawRocket(ctx, rocket, pal.paint[paint], pilot, s * 0.62, pal, 0, parts); }} /></div>;
}
