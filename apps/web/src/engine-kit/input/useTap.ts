import { useMemo, useRef, type PointerEvent, type MouseEvent } from 'react';
import { useStage } from '../stage/StageContext';
import { isPrimaryButton, pointerPolicy } from './pointer';

export const TAP_SLOP = 24;
const HIT_MARGIN = 12;

/**
 * Fires `onTap` on pointerup when the pointer went down on the element, moved less than 24 stage units and is
 * released over its hit area (the art grown by 12 units). No time limit: a slow press is still a press (doc 05 §8.2).
 * Keyboard activation of the underlying <button> (Enter/Space, `click` with detail 0) also taps.
 */
export function useTap(onTap: () => void, opts: { disabled?: boolean } = {}) {
  const stage = useStage();
  const owner = useRef(Symbol('tap')).current;
  const start = useRef<{ x: number; y: number } | null>(null);
  const cb = useRef(onTap);
  cb.current = onTap;
  const disabled = useRef(opts.disabled);
  disabled.current = opts.disabled;

  return useMemo(() => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (disabled.current || !isPrimaryButton(e)) return;
      if (!pointerPolicy.claim(e.pointerId, owner)) return;
      start.current = stage.toStage(e.clientX, e.clientY);
      e.currentTarget.setAttribute('data-pressed', 'true');
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jsdom */ }
    },
    onPointerMove(e: PointerEvent<HTMLElement>) { pointerPolicy.touch(e.pointerId); },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const el = e.currentTarget;
      el.removeAttribute('data-pressed');
      const s = start.current;
      start.current = null;
      const ok = pointerPolicy.isActive(e.pointerId, owner);
      pointerPolicy.release(e.pointerId);
      if (!s || !ok || disabled.current) return;
      const p = stage.toStage(e.clientX, e.clientY);
      if (Math.hypot(p.x - s.x, p.y - s.y) >= TAP_SLOP) return;
      const b = el.getBoundingClientRect();
      const m = HIT_MARGIN * stage.scale;
      if (e.clientX < b.left - m || e.clientX > b.right + m || e.clientY < b.top - m || e.clientY > b.bottom + m) return;
      el.setAttribute('data-released', 'true');
      setTimeout(() => el.removeAttribute('data-released'), 200);
      cb.current();
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      e.currentTarget.removeAttribute('data-pressed');
      start.current = null;
      pointerPolicy.release(e.pointerId);
    },
    onClick(e: MouseEvent<HTMLElement>) {
      if (e.detail === 0 && !disabled.current) cb.current();   // keyboard
    },
  }), [stage, owner]);
}
