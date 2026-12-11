import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const reduced = () => document.documentElement.dataset.reducedMotion === 'true';

/**
 * True once the element has been on screen (for entrance reveals) and, with `live`, only while it is on screen,
 * so looping scenes pause when scrolled away and cost nothing (doc 11 §D.3).
 */
export function useInView<T extends Element>(opts: { live?: boolean; margin?: string } = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const { live = false, margin = '0px 0px -10% 0px' } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setInView(true); if (!live) io.disconnect(); }
      else if (live) setInView(false);
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [live, margin]);
  return [ref, inView] as const;
}

/**
 * A gentle 3D tilt and a highlight that follow a mouse or pen (never touch: a child's finger is a tap, not a hover).
 * Writes --rx, --ry (degrees) and --px, --py (percent) on the element; one write per frame; off under reduced motion.
 */
export function useTilt<T extends HTMLElement>(max = 8) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const set = (rx: number, ry: number, px: number, py: number) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--_rx', `${rx.toFixed(2)}deg`); el.style.setProperty('--_ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--_px', `${px.toFixed(1)}%`); el.style.setProperty('--_py', `${py.toFixed(1)}%`);
      });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduced()) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      set((0.5 - y) * max * 2, (x - 0.5) * max * 2, x * 100, y * 100);
    };
    const leave = () => set(0, 0, 50, 0);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [max]);
  return ref;
}

/** Calls `fn` every `ms` while the page is visible and motion is allowed (for the mascots' occasional hops). */
export function useEvery(ms: number, fn: () => void) {
  const saved = useRef(fn);
  useLayoutEffect(() => { saved.current = fn; });
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden && !reduced()) saved.current(); }, ms);
    return () => clearInterval(id);
  }, [ms]);
}

/**
 * Writes --_mx and --_my (−1…1, unitless) on the element for a soft parallax. The values follow a mouse or pen with an
 * easing (each frame closes 7 % of the distance), so layers glide instead of jumping, and drift back to the centre when
 * the pointer leaves. The loop runs only while moving; touch and reduced motion leave everything still.
 */
export function useParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));
    const tick = () => {
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      el.style.setProperty('--_mx', x.toFixed(4));
      el.style.setProperty('--_my', y.toFixed(4));
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduced()) return;
      const r = el.getBoundingClientRect();
      tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
      ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
      kick();
    };
    const leave = () => { tx = 0; ty = 0; kick(); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, []);
  return ref;
}

/**
 * The hero's depth. Pointer: --_mx/--_my as in useParallax. Scroll: --_p is how far the page has scrolled through the
 * element (0 at the top, 1 when it has scrolled out), eased towards the real value each frame (18 % of the distance),
 * so a flick of the wheel or a jump with the keyboard glides instead of jerking. Under reduced motion --_p stays 0.
 */
export function useSceneMotion<T extends HTMLElement>() {
  const ref = useParallax<T>();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let target = 0, p = 0, frame = 0;
    const tick = () => {
      p += (target - p) * 0.18;
      if (Math.abs(target - p) < 0.0005) p = target;
      el.style.setProperty('--_p', p.toFixed(4));
      frame = p === target ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => {
      const h = el.offsetHeight || 1;
      target = reduced() ? 0 : Math.max(0, Math.min(1, window.scrollY / h));
      if (!frame) frame = requestAnimationFrame(tick);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [ref]);
  return ref;
}
