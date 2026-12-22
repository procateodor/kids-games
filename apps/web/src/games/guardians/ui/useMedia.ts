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

/**
 * A phone held on its side, as the bar sees it (the `short:` variant, D-147: there its band for pills is 176 px wide),
 * and wide enough that the sky beside the field has room for the game's two pills.
 */
export const SHORT = '(max-height: 520px) and (orientation: landscape) and (min-aspect-ratio: 3/2)';
/** A screen wider than tall and under 500 px tall: the fixed field is small there. */
export const LOW_AND_WIDE = '(orientation: landscape) and (max-height: 499.98px)';
