import { useEffect, useRef } from 'react';
import { TAU, starPath } from '../../kit/canvas';
import { useBack } from '../../kit/run';
import { newFace } from '../../kit/cast';
import { useStill } from '../../kit/session';
import type { Save } from '../engine/save';
import { HERO_AT_EASE, drawHero } from '../render/art';
import { readPalette } from '../render/palette';

const MS = 900;

/**
 * The hero as it walks the trail, with all it wears and carries, beside the key that raises a slot: when `beat` goes
 * up (something was bought or put on) it hops once inside a ring of stars, so what the drops paid for is seen on it
 * there and then. Still with reduced motion: the stars stand round it for the same moment. Decoration: the words say it too.
 */
export function Mirror({ save, beat, size = 72 }: { save: Save; beat: number; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seen = useRef(beat);
  const still = useStill();
  const back = useBack();
  useEffect(() => {
    const cv = ref.current;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv?.getContext('2d') ?? null; } catch { /* no canvas here (a test): the words carry it */ }
    if (!cv || !ctx) return;
    const c = ctx;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const pal = readPalette(cv);
    const face = newFace();
    cv.width = cv.height = Math.round(size * dpr);
    const paint = (k: number): void => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, size, size);
      c.translate(size / 2, size * 0.56);
      const g = pal.grounds[0]!;
      c.fillStyle = g.floor;
      c.beginPath(); c.ellipse(0, size * 0.31, size * 0.42, size * 0.12, 0, 0, TAU); c.fill();
      if (k < 1) {
        c.fillStyle = pal.gold.face;
        c.globalAlpha = still ? 1 : Math.min(1, (1 - k) * 2);
        c.beginPath();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3; const d = size * (still ? 0.44 : 0.2 + 0.28 * (1 - (1 - k) * (1 - k))); starPath(c, Math.cos(a) * d, Math.sin(a) * d * 0.86 - size * 0.06, size * 0.055, still ? 0 : k * 3); }
        c.fill();
        c.globalAlpha = 1;
      }
      const hop = still || k >= 1 ? 0 : Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k * 0.6);
      face.mood = k < 1 ? 1 : 0.7;
      face.stretch = 1 + hop * 0.1;
      c.translate(0, -hop * size * 0.14);
      drawHero(c, save.hero, size * 0.25, { ...HERO_AT_EASE, ...save.gear, trim: save.tiers, face, aim: -0.5 }, pal);
    };
    const fresh = beat > seen.current;
    seen.current = beat;
    if (!fresh) { paint(1); return; }
    const from = performance.now();
    let id = 0;
    const step = (): void => {
      const k = Math.min(1, (performance.now() - from) / MS);
      paint(k);
      if (k < 1) id = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(id);
  }, [save, beat, size, still, back]);
  return <canvas ref={ref} aria-hidden data-mirror className="block shrink-0" style={{ width: size, height: size }} />;
}
