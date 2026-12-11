import { useMemo, type PointerEvent } from 'react';

const set = (el: HTMLElement, v: boolean) => (v ? el.setAttribute('data-pressed', 'true') : el.removeAttribute('data-pressed'));

/** Sets `data-pressed` on pointerdown, where `:active` is unreliable on touch (doc 03 §6.1). No re-render. */
export function usePressed<T extends HTMLElement>() {
  return useMemo(() => ({
    onPointerDown: (e: PointerEvent<T>) => set(e.currentTarget, true),
    onPointerUp: (e: PointerEvent<T>) => set(e.currentTarget, false),
    onPointerCancel: (e: PointerEvent<T>) => set(e.currentTarget, false),
    onPointerLeave: (e: PointerEvent<T>) => set(e.currentTarget, false),
  }), []);
}
