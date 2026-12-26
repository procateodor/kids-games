import { useEffect } from 'react';

/*
 * Two children's fingers are one pinch to a browser: when both slid at once on a page between two rounds it was zoomed
 * three to five times over, and a game that began so stayed so, for its board takes no pinch that could undo it. So no
 * page of the two takes one, and what zoom a page already has when they sit down is taken back. Everywhere else in the
 * app two fingers enlarge the page as ever.
 */

/** On the page of the two: nothing is a gesture of the browser's but scrolling what has more than there is room for. */
export const NO_PINCH = 'touch-none [&_.overflow-y-auto]:touch-pan-y';

/** A page not enlarged (a browser's own arithmetic is not exact). */
export const isPlain = (): boolean => (window.visualViewport?.scale ?? 1) < 1.02;

/** So long the page is told that it is as large as it can be. */
const TOLD_MS = 300;
const TOLD = 1.0001;

/**
 * Back to the whole page. A script cannot set the zoom, but a browser that is told another first size, and none larger,
 * shows the page at that size (Chromium only where the size is another one than before, if by a ten thousandth: a
 * limit by itself changes nothing that is already enlarged). Returns how to stop.
 */
export function unzoom(): () => void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (isPlain() || !meta || meta.dataset.told) return () => {};
  const was = meta.content;
  meta.dataset.told = 'true';
  meta.content = `${was}, initial-scale=${TOLD}, maximum-scale=${TOLD}`;
  const back = () => { window.clearTimeout(id); if (!meta.dataset.told) return; delete meta.dataset.told; meta.content = was; };
  const id = window.setTimeout(back, TOLD_MS);
  return back;
}

/** Keeps the page whole while `on`: it may have been enlarged on the way here, and a browser may enlarge it for reasons of its own. */
export function useWhole(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    let stop = unzoom();
    const read = () => { if (!isPlain()) { stop(); stop = unzoom(); } };
    window.visualViewport?.addEventListener('resize', read);
    return () => { window.visualViewport?.removeEventListener('resize', read); stop(); };
  }, [on]);
}
