import { useLayoutEffect, useState, type RefObject } from 'react';

/** A box as it is laid out: its width, its height, and its padding at the top. Nothing until it is known. */
export function useSize(box: RefObject<HTMLElement | null>): readonly [number, number, number] {
  const [size, setSize] = useState<readonly [number, number, number]>([0, 0, 0]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => {
      const now = [el.clientWidth, el.clientHeight, parseFloat(getComputedStyle(el).paddingTop) || 0] as const;
      setSize((was) => (was.every((v, i) => v === now[i]) ? was : now));
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [box]);
  return size;
}
