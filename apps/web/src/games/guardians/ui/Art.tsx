import { useEffect, useRef, useSyncExternalStore } from 'react';
import { cn } from '@poiana/ui';
import { artCount, onArt, wantParts } from '../render/art';
import { useBack } from '../../kit/run';
import { readPalette, type Palette } from '../render/palette';

/**
 * A small picture drawn with the game's own drawing functions (render/art.ts), for the start panel and the camp: the
 * same cloud, rocket or gift as on the board, about the middle of a square of `size` pixels. It is decoration: the
 * name stands beside it in words.
 */
export function Art({ size, draw, className }: { size: number; draw: (ctx: CanvasRenderingContext2D, size: number, pal: Palette) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useBack();
  // (drawn again when a later file of drawings has come)
  useSyncExternalStore(onArt, artCount, artCount);
  useEffect(wantParts, []);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv.getContext('2d'); } catch { /* no canvas here (a test): the words carry it */ }
    if (!ctx) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.translate(size / 2, size / 2);
    draw(ctx, size, readPalette(cv));
  });
  return <canvas ref={ref} aria-hidden className={cn('block shrink-0', className)} style={{ width: size, height: size }} />;
}
