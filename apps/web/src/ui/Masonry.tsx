import { useLayoutEffect, useRef, type ReactNode } from 'react';
import clsx from 'clsx';
import css from './Masonry.module.css';

const ROW = 4;

/**
 * A masonry layout (D-110): items of different heights pack under each other with no ragged holes, in a CSS grid of
 * 4 px rows where each item spans as many rows as its own height (plus the gap). The DOM order stays the reading and
 * focus order (left to right, row by row), unlike CSS columns, which reorder top to bottom. The page's class sets the
 * columns (`grid-template-columns`) and the gap (`column-gap`, also used between rows). Without ResizeObserver (old
 * browsers, tests) items keep their natural place in an ordinary grid.
 */
export function Masonry({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    el.dataset.masonry = '';
    const place = (item: HTMLElement) => {
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const h = item.getBoundingClientRect().height + (parseFloat(getComputedStyle(item).marginBottom) || 0);
      item.style.gridRowEnd = `span ${Math.max(1, Math.ceil((h + gap) / ROW))}`;
    };
    const ro = new ResizeObserver((entries) => entries.forEach((e) => place(e.target as HTMLElement)));
    const watch = () => { ro.disconnect(); Array.from(el.children).forEach((c) => { place(c as HTMLElement); ro.observe(c); }); };
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(el, { childList: true });
    return () => { ro.disconnect(); mo.disconnect(); delete el.dataset.masonry; };
  }, []);
  return <div ref={ref} className={clsx(css.masonry, className)}>{children}</div>;
}
