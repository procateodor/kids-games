import { useEffect, useState } from 'react';

/** A phone held upright with little height for two players' choices one over the other: everything on it draws nearer together. */
export const TIGHT = '(max-height: 760px) and (max-width: 600px) and (orientation: portrait)';
/** A tablet or a laptop on its side that has no room to spare for a line more. */
export const LOW = '(max-height: 820px) and (orientation: landscape)';

/** Whether a screen is such a one, now and after it is turned; `query` is one of the above. */
export function useMedia(query: string): boolean {
  const [is, setIs] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const on = () => setIs(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [query]);
  return is;
}
