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

/** A screen taller than wide: the field keeps to the upper part and the portraits stand in the lower third. */
export const UPRIGHT = '(orientation: portrait)';
