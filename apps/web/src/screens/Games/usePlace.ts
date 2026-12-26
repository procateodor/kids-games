import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Goes to the place of the page its address points at (`#album`), and puts the focus on that place's heading, after the page has taken its place at the top. */
export function usePlace(places: Readonly<Record<string, string>>, still: boolean): void {
  const { hash } = useLocation();
  useEffect(() => {
    const title = places[hash];
    if (!title) return undefined;
    let left = 40;
    let frame = 0;
    const go = () => {
      const place = document.getElementById(hash.slice(1));
      // (a part of its own comes a moment after the page)
      if (!place) { if (left--) frame = requestAnimationFrame(go); return; }
      place.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
      document.getElementById(title)?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(go); });
    return () => cancelAnimationFrame(frame);
  }, [places, hash, still]);
}
