import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const reduced = () => document.documentElement.dataset.reducedMotion === 'true';

/** Intersection ratios to be told about when `share` is used (every 5 %). */
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * True once the element has been on screen (for entrance reveals) and, with `live`, only while it is on screen,
 * so looping scenes pause when scrolled away and cost nothing (doc 11 §D.3).
 * `share` (0–1): how much of it must be on screen to count, as a part of its height or of the screen's, whichever is
 * smaller (the hero: a strip of it at the top of the screen is not enough to keep its loops running; R3 perf).
 */
export function useInView<T extends Element>(opts: { live?: boolean; margin?: string; initial?: boolean; share?: number } = {}) {
  // A callback ref, so an element that mounts later (the landing mounts its sections in stages) is still observed.
  // `initial: true` starts as on screen (the hero: its entrance must not wait for the first observer callback).
  const [el, ref] = useState<T | null>(null);
  const [inView, setInView] = useState(opts.initial ?? false);
  const { live = false, margin = '0px 0px -10% 0px', share = 0 } = opts;
  useEffect(() => {
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      const whole = Math.min(entry.boundingClientRect.height, entry.rootBounds?.height ?? Infinity);
      const on = entry.isIntersecting && (share <= 0 || entry.intersectionRect.height >= share * whole - 1);
      if (on) { setInView(true); if (!live) io.disconnect(); }
      else if (live) setInView(false);
    }, { rootMargin: margin, threshold: share > 0 ? STEPS : 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [el, live, margin, share]);
  return [ref, inView] as const;
}

/**
 * How many of the landing's `total` parts below the hero to render. Normally all of them at once. When the first paint
 * was the pre-rendered hero (GitHub Pages, D-101), the hero mounts alone and the rest follow one part per idle moment,
 * so no single task blocks a phone for long while the page starts.
 */
export function useStagedMount(total: number) {
  const [count, setCount] = useState(() => ((window as { __poianaPrerender?: number }).__poianaPrerender === undefined ? total : 0));
  useEffect(() => {
    if (count >= total) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 16));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setCount((c) => c + 1), { timeout: 250 });
    return () => cancel(id);
  }, [count, total]);
  return count;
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

/**
 * Calls `fn` every `ms` while the page is visible, motion is allowed and `on` (the caller's element is on screen; for
 * the mascots' occasional hops and lines).
 */
export function useEvery(ms: number, fn: () => void, on = true) {
  const saved = useRef(fn);
  useLayoutEffect(() => { saved.current = fn; });
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => { if (!document.hidden && !reduced()) saved.current(); }, ms);
    return () => clearInterval(id);
  }, [ms, on]);
}

type Kind = 'layer' | 'dusk' | 'dim' | 'copy' | 'cast' | 'bush' | 'lights';
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const f = (n: number) => n.toFixed(2);

/**
 * The hero's depth, driven by the pointer (a mouse or pen; eased, each frame closes 7 % of the distance, back to the
 * centre when it leaves) and by the scroll (p: 0 at the top, 1 once the hero has scrolled out). Where the browser has
 * scroll-driven animations (Chromium) the scroll part is pure CSS on the compositor (Hero.module.css, range --_hh
 * written here) and this loop moves only the pointer part, on `transform`. Elsewhere it writes the scroll part too
 * (eased 18 % per frame with a wheel, so a flick glides; 1:1 under a finger, which must not trail). One loop, running
 * only while something moves.
 * It writes `translate`, `scale` and `opacity` straight onto the few elements marked `data-m` — properties that do not
 * inherit, so nothing else restyles — and reads the scroll position at the start of a frame, before any write, so it
 * never forces a layout (D-101). The scene's planes are compositor layers, so these writes move textures, not paint.
 * A layer takes its depth from its own --_d (pointer), --_s/--_sx (scroll shift) and --_z (scroll zoom), in units of
 * the 1600 × 900 picture, written as % of the plane (which is the picture's frame). Under reduced motion everything
 * eases back to rest and stays.
 */
export function useSceneMotion<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const num = (cs: CSSStyleDeclaration, name: string) => parseFloat(cs.getPropertyValue(name)) || 0;
    const targets = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-m]')].map((node) => {
      const cs = getComputedStyle(node);
      return { node, kind: node.dataset.m as Kind, d: num(cs, '--_d'), s: num(cs, '--_s'), sx: num(cs, '--_sx'), z: num(cs, '--_z') };
    });
    let height = root.offsetHeight || 1;
    let mx = 0, my = 0, tx = 0, ty = 0, p = 0, frame = 0;
    // Where the browser runs scroll-driven animations, the scroll part lives in CSS (Hero.module.css: compositor-run,
    // no frame of script per scroll step) and this loop only adds the pointer, on `transform`.
    const driven = typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline: scroll()') === true;
    const write = () => {
      for (const t of targets) {
        const st = t.node.style;
        if (driven) {
          if (t.kind === 'layer') st.transform = `translate(${f((mx * t.d * -10) / 16)}%, ${f((my * t.d * -4) / 9)}%)`;
          else if (t.kind === 'cast') st.transform = `translate(${f(mx * -8)}px, ${f(my * -3)}px)`;
          continue;
        }
        switch (t.kind) {
          case 'layer':
            st.translate = `${f((mx * t.d * -10 + p * t.sx) / 16)}% ${f((p * t.s + my * t.d * -4) / 9)}%`;
            if (t.z) st.scale = (1 + p * t.z).toFixed(4);
            break;
          case 'dusk': st.opacity = clamp(p * 1.1, 0, 1).toFixed(3); break;
          case 'dim': st.opacity = clamp(p * 1.2, 0, 1).toFixed(3); break;
          case 'copy':
            st.translate = `0 ${f(p * -230)}px`; st.opacity = clamp(2 - p * 3.3, 0, 1).toFixed(3); st.scale = (1 - p * 0.04).toFixed(4);
            break;
          case 'cast': st.translate = `${f(mx * -8)}px ${f(p * -80 + my * -3)}px`; break;
          case 'bush': st.scale = `${(1 + p * 0.04).toFixed(4)} ${(1 + p * 1.1).toFixed(4)}`; break;
          case 'lights': st.translate = `0 ${f(p * -48)}%`; break;   // 58 of the hedge's 120 units
        }
      }
    };
    const coarse = window.matchMedia?.('(pointer: coarse)');
    const tick = () => {
      frame = 0;
      const still = reduced();
      const target = still || driven ? 0 : clamp(window.scrollY / height, 0, 1);     // read first: layout is clean here
      if (still) { tx = 0; ty = 0; }
      const before = mx + my * 3 + p * 7;
      mx += (tx - mx) * 0.07; my += (ty - my) * 0.07; p += (target - p) * (coarse?.matches ? 1 : 0.18);
      if (Math.abs(target - p) < 0.0005) p = target;
      if (Math.abs(tx - mx) + Math.abs(ty - my) < 0.001) { mx = tx; my = ty; }
      if (mx + my * 3 + p * 7 !== before) write();
      if (p !== target || mx !== tx || my !== ty) frame = requestAnimationFrame(tick);
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduced()) return;
      const r = root.getBoundingClientRect();
      tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      kick();
    };
    const leave = () => { tx = 0; ty = 0; kick(); };
    // The scene's frame covers the hero like `slice` through CSS (aspect-ratio with min-width/min-height); a browser
    // that does not carry a min-height across the ratio gets the size written here instead.
    const frameEl = root.querySelector<HTMLElement>('[data-fit]');
    const fit = () => {
      const box = frameEl?.parentElement;
      if (!frameEl || !box) return;
      const k = Math.max(box.clientWidth / 1600, box.clientHeight / 900);
      if (Math.abs(frameEl.offsetWidth - 1600 * k) > 2 || Math.abs(frameEl.offsetHeight - 900 * k) > 2) {
        frameEl.style.width = `${1600 * k}px`; frameEl.style.height = `${900 * k}px`;
      }
    };
    const resize = new ResizeObserver(() => {
      height = root.offsetHeight || 1;
      root.style.setProperty('--_hh', `${height}px`);   // the scroll-driven range: the hero's own height
      fit(); kick();
    });
    resize.observe(root);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', leave);
    // Well below the hero there is nothing to move: no frame is requested, so scrolling the rest of the page stays a
    // compositor-only scroll.
    const onScroll = () => { if (p === 1 && !frame && window.scrollY > height) return; kick(); };
    if (!driven) window.addEventListener('scroll', onScroll, { passive: true });
    kick();
    return () => {
      cancelAnimationFrame(frame); resize.disconnect();
      root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return ref;
}
