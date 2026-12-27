import { useEffect, useRef, useSyncExternalStore } from 'react';
import { cn } from '@poiana/ui';
import { newFace } from '../../kit/cast';
import type { GrumpId, HeroId } from '../engine/types';
import { artVersion, drawBoss, drawGrump, drawHero, isFriend, onArt, wantFarArt, wantHeroArt, type Mood } from '../render/art';
import { useBack } from '../../kit/run';
import { readPalette, type Palette } from '../render/palette';

/** The count of art files that have come: a small picture drawn before one came draws itself again. */
export const useArtVersion = (): number => useSyncExternalStore(onArt, () => artVersion, () => 0);

/**
 * A small picture drawn with the game's own drawing functions (render/art.ts), for the start panel, the keys and the
 * camp: the same hero or Grump as on the field, about the middle of a square of `size` pixels. It is decoration: the
 * name stands beside it in words.
 */
export function Art({ size, draw, className }: { size: number; draw: (ctx: CanvasRenderingContext2D, size: number, pal: Palette) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useBack();
  useArtVersion();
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
  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none block shrink-0', className)} style={{ width: size, height: size }} />;
}

const FACE = newFace();
/** A hero's portrait: standing, looking out, smiling (eyes closed while it rests). */
export function HeroArt({ id, size, resting = false, className }: { id: HeroId; size: number; resting?: boolean; className?: string }) {
  const friend = isFriend(id);
  useEffect(() => { if (!friend) void wantHeroArt(); }, [friend]);
  return (
    <Art size={size} className={className} draw={(ctx, s, pal) => {
      FACE.blink = resting ? 1 : 0; FACE.mood = resting ? 0 : 0.8; FACE.lookX = 0; FACE.lookY = 0; FACE.stretch = 1;
      drawHero(ctx, id, 0, s * 0.42, s * 0.74, FACE, 0, pal);
    }} />
  );
}

/** A Grump's or a boss's small picture, sulking (or cheered up). */
export function GrumpArt({ kind, boss = -1, size, mood = 0, className }: { kind: GrumpId; boss?: number; size: number; mood?: Mood; className?: string }) {
  const far = boss >= 0 || (kind !== 'mof' && kind !== 'plici' && kind !== 'puf' && kind !== 'mini');
  useEffect(() => { if (far) void wantFarArt(); }, [far]);
  return (
    <Art size={size} className={className} draw={(ctx, s, pal) => {
      if (boss >= 0) { ctx.translate(0, s * 0.08); drawBoss(ctx, boss, s * 0.3, mood, pal, 0); }
      else { ctx.translate(0, s * 0.04); drawGrump(ctx, kind, s * 0.34, mood, pal, 0); }
    }} />
  );
}
