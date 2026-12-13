import { useLayoutEffect, useState, type CSSProperties } from 'react';
import { STAGE_H, STAGE_W } from '../stage/StageContext';

/**
 * The in-game chrome (HUD, instruction banner, teacher bar) lives in screen pixels over the stage's top band, not in
 * stage units (D-102, app plan §3): on a phone the stage scales to ~0.43 and stage-sized buttons would be ~31 px. Its
 * buttons are 72 stage units but never under 56 px (72 px in classroom mode), and sit in the screen's corners, so on
 * wide phones they use the scenery beside the stage. When the banner would meet the corner clusters (phones in
 * landscape) the chrome is `compact`: the banner takes the top row between them, in two lines, and the level's stones
 * sit under it (the title pill is left out; the stage's label still names the level).
 */
export interface ChromeMetrics {
  compact: boolean;
  /** Button size, gap and edge padding in px. */
  B: number; g: number; p: number;
  scale: number;
  vars: CSSProperties;
}

/** How many buttons the right cluster holds (hint, sound, restart, teacher) and the divider's room. */
const RIGHT = 4;

export function chromeMetrics(W: number, H: number, s: number, classroom: boolean): ChromeMetrics {
  const B = Math.round(Math.max(72 * s, classroom ? 72 : 56));
  const g = Math.round(Math.max(12 * s, 6));
  const p = Math.round(Math.max(12 * s, 8));
  const rw = RIGHT * B + RIGHT * g;
  const top = Math.max(0, (H - STAGE_H * s) / 2);
  const banner = { x: W / 2 - 600 * s, y: top + 104 * s, w: 1200 * s, h: 80 * s };
  const clusterBottom = p + B + g;
  const meets = banner.y < clusterBottom && (banner.x < p + B + g || banner.x + banner.w > W - p - rw - g);
  const stones = Math.min(1.3, Math.max(0.62, s * 1.1));
  return {
    compact: meets, B, g, p, scale: s,
    vars: {
      '--_s': s, '--_B': `${B}px`, '--_g': `${g}px`, '--_p': `${p}px`, '--_rw': `${rw}px`, '--_k': stones,
      '--_bx': `${banner.x}px`, '--_by': `${banner.y}px`, '--_bw': `${banner.w}px`, '--_bh': `${banner.h}px`,
      '--_band': `${top + 196 * s}px`, '--_stw': `${STAGE_W * s}px`,
    } as CSSProperties,
  };
}

/** Measures the chrome layer (the viewport) and recomputes on every resize. */
export function useChromeMetrics(el: HTMLElement | null, scale: number, classroom: boolean): ChromeMetrics {
  const [size, setSize] = useState({ w: 1600, h: 900 });
  useLayoutEffect(() => {
    if (!el) return;
    const measure = () => setSize((o) => (o.w === el.clientWidth && o.h === el.clientHeight ? o : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return chromeMetrics(size.w || STAGE_W * scale, size.h || STAGE_H * scale, scale, classroom);
}
