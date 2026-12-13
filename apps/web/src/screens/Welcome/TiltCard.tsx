import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useTilt } from '@/ui/scenery/motion';

/**
 * A list item that leans towards the pointer and carries a soft spotlight (--_rx/--_ry, --_px/--_py from useTilt).
 * `current` marks the card in view of a swipe row (data-at).
 */
export function TiltCard({ className, style, current, children }: { className?: string; style?: CSSProperties; current?: boolean; children: ReactNode }) {
  const ref = useTilt<HTMLLIElement>(5);
  return <li ref={ref} className={className} style={style} data-at={current || undefined}>{children}</li>;
}

const reduced = () => document.documentElement.dataset.reducedMotion === 'true';
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const VARS = ['--_rx', '--_ry', '--_px', '--_py'] as const;

/**
 * The same lean for a band of many small items (the sticker parade), with ONE pointer listener on the band: the item
 * under a mouse or pen (the closest `[data-tilt]`) gets --_rx/--_ry (at most `max` degrees) and --_px/--_py (percent);
 * the item it left loses them and eases back. Reads and writes happen once per frame; touch and reduced motion do nothing.
 */
export function useTiltBand<T extends HTMLElement>(max = 10) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const band = ref.current;
    if (!band) return;
    let frame = 0;
    let current: HTMLElement | null = null;
    let target: HTMLElement | null = null;
    let cx = 0, cy = 0;
    const clear = (el: HTMLElement) => VARS.forEach((n) => el.style.removeProperty(n));
    const flush = () => {
      frame = 0;
      if (current && current !== target) clear(current);
      current = target;
      if (!target) return;
      const r = target.getBoundingClientRect();
      const x = clamp01((cx - r.left) / r.width), y = clamp01((cy - r.top) / r.height);
      target.style.setProperty('--_rx', `${((0.5 - y) * max * 2).toFixed(2)}deg`);
      target.style.setProperty('--_ry', `${((x - 0.5) * max * 2).toFixed(2)}deg`);
      target.style.setProperty('--_px', `${(x * 100).toFixed(1)}%`);
      target.style.setProperty('--_py', `${(y * 100).toFixed(1)}%`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(flush); };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduced()) return;
      const hit = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-tilt]') : null;
      target = hit && band.contains(hit) ? hit : null;
      cx = e.clientX; cy = e.clientY;
      schedule();
    };
    const leave = () => { target = null; schedule(); };
    band.addEventListener('pointermove', move, { passive: true });
    band.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); band.removeEventListener('pointermove', move); band.removeEventListener('pointerleave', leave); };
  }, [max]);
  return ref;
}
