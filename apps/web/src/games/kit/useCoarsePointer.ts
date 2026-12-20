import { useEffect, useState } from 'react';

/**
 * Whether a game shows its on-screen keys: the main pointer is a finger, or the screen is a phone's or a tablet's size
 * (below 1024 px, D-153: a tablet with a keyboard or a mouse attached still gets the keys, as a phone does).
 */
export function useCoarsePointer(): boolean {
  const query = '(pointer: coarse), (max-width: 1023.98px)';
  const [coarse, setCoarse] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const on = () => setCoarse(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return coarse;
}
