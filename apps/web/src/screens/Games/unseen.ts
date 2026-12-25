import { useEffect, type RefObject } from 'react';

/** Browsers that can leave out what is off the screen and still draw what stands out of a card (its bookmark's tab, the ring of the focus, its lift). */
const CAN = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('content-visibility', 'auto') && CSS.supports('overflow-clip-margin', '1px') && typeof ResizeObserver === 'function';

/**
 * The items of a long list that are off the screen are not drawn. A friend that breathes at the top of the hub made the
 * browser go through every card of the page in every frame. The items are laid out first and each keeps the height it
 * has, so nothing on the page moves by it (its length, where one comes back to, the search in the page); a new width
 * lays them out again. `key`: what the list shows.
 */
export function useUnseen(list: RefObject<HTMLElement | null>, key: string): void {
  useEffect(() => {
    const ul = list.current;
    if (!CAN || !ul) return;
    let wide = 0;
    let late = 0;
    const items = () => [...ul.children] as HTMLElement[];
    const show = () => { for (const li of items()) li.style.contentVisibility = ''; };
    const skip = () => {
      const tall = items().map((li) => li.getBoundingClientRect().height);
      items().forEach((li, i) => { li.style.containIntrinsicHeight = `auto ${tall[i]}px`; li.style.overflowClipMargin = '12px'; li.style.contentVisibility = 'auto'; });
    };
    const watch = new ResizeObserver(() => {
      if (ul.clientWidth === wide) return;
      wide = ul.clientWidth;
      show();
      window.clearTimeout(late);
      late = window.setTimeout(skip, 400);
    });
    watch.observe(ul);
    return () => { watch.disconnect(); window.clearTimeout(late); show(); };
  }, [list, key]);
}
