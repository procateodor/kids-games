import { useEffect, useRef } from 'react';
import { TAU, easeOutCubic, starPath } from '../../kit/canvas';
import { useBack } from '../../kit/run';
import { newFace } from '../../kit/cast';
import { useStill } from '../../kit/session';
import type { HeroId } from '../engine/types';
import { drawHero, isFriend, life, wantHeroArt, wantLife } from '../render/art';
import { drawGear } from '../render/gearArt';
import { readPalette } from '../render/palette';
import { useArtVersion } from '../ui/Art';

const MS = 950;

/**
 * A role's gear beside the hero who carries it, as on the field (with nobody of that role yet, the thing alone). When
 * its tier goes up the hero hops once inside a ring of stars, so what the coins paid for is seen there and then. Still
 * with reduced motion: the stars stand round it for the same moment. Decoration: the words say it too.
 */
export function Mirror({ hero, slot, tier, size = 72 }: { hero: HeroId | undefined; slot: number; tier: number; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const seen = useRef(tier);
  const still = useStill();
  const back = useBack();
  const art = useArtVersion();
  useEffect(() => { void wantLife(); if (hero && !isFriend(hero)) void wantHeroArt(); }, [hero]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv.getContext('2d'); } catch { /* no canvas here (a test): the words carry it */ }
    if (!ctx) return;
    const c = ctx;
    const fresh = tier > seen.current;
    seen.current = tier;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(size * dpr);
    const pal = readPalette(cv);
    const face = newFace();
    const from = performance.now();
    let id = 0;
    const step = (): void => {
      const k = fresh ? Math.min(1, (performance.now() - from) / MS) : 1;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, size, size);
      c.translate(size / 2, size / 2);
      if (k < 1) {
        c.fillStyle = pal.gold.face;
        c.globalAlpha = still ? 1 : Math.min(1, (1 - k) * 2.4);
        c.beginPath();
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; const d = size * (still ? 0.44 : 0.2 + 0.26 * easeOutCubic(k)); starPath(c, Math.cos(a) * d, Math.sin(a) * d, size * 0.05, still ? 0 : k * 3); }
        c.fill();
        c.globalAlpha = 1;
      }
      const up = still || k >= 1 ? 0 : Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k * 0.6);
      face.mood = 1; face.stretch = 1 + up * 0.06;
      if (hero) {
        const feet = size * 0.42 - up * size * 0.12;
        const s = size * 0.66;
        if (tier > 0) life?.worn(c, slot, tier, size * 0.08, feet, s * 1.1, pal);
        drawHero(c, hero, size * 0.08, feet, s, face, 0, pal);
      } else drawGear(c, slot, tier, size * 0.8 * (1 + up * 0.1), pal);
      if (k < 1) id = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(id);
  }, [hero, slot, tier, size, still, art, back]);
  return <canvas ref={ref} aria-hidden data-mirror className="pointer-events-none block shrink-0" style={{ width: size, height: size }} />;
}
