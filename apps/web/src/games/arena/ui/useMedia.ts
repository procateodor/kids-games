import { useEffect, useState } from 'react';

/** Whether a media query holds now, followed as the screen turns or the window changes (false where there is no `matchMedia`). */
export function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const read = () => setOn(mq.matches);
    read();
    mq.addEventListener?.('change', read);
    return () => mq.removeEventListener?.('change', read);
  }, [query]);
  return on;
}

/** A screen wider than tall and low (a phone held on its side): the move tray stands at the picture's right side. */
export const LOW_AND_WIDE = '(orientation: landscape) and (max-height: 540px)';
/** A small phone held upright: the bars go up into the strip under the score, so the two on the log are not specks. */
export const SMALL_UPRIGHT = '(orientation: portrait) and (max-height: 640px)';
/** How far up they go. */
export const ROOF = 50;
/** An upright phone with no water to spare under the log: where the child's own move has its place there (D-285), the tray's keys are lower. */
export const LOW_UPRIGHT = '(orientation: portrait) and (max-height: 760px)';
/** The lowest of them: that place stands in the row of the tray's line. */
export const TINY_UPRIGHT = '(orientation: portrait) and (max-height: 520px)';
