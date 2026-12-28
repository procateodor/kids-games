import { useEffect, useState, type RefObject } from 'react';

/**
 * Where what is pinned at the top of a page ends, from the top of the screen (its sticky offset and its height), measured
 * again when it changes size: a level's card keeps clear of it (D-176; on a phone held sideways it opened under it), and,
 * as `--pinned` on the root, so does every key that Tab reaches (design/global.css). Nothing where it scrolls away.
 */
export function usePinnedBottom(el: RefObject<HTMLElement | null>): number {
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const root = document.documentElement.style;
    const measure = () => {
      const css = getComputedStyle(node);
      const to = css.position === 'static' ? 0 : Math.round((parseFloat(css.top) || 0) + node.offsetHeight);
      setBottom(to);
      root.setProperty('--pinned', `${to}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => { ro.disconnect(); root.removeProperty('--pinned'); };
  }, [el]);
  return bottom;
}
