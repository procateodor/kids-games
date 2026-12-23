import { useEffect, useState } from 'react';

/*
 * The screen sizes the games' own layout answers to (D-176), beside the app's breakpoints and `short:` (design/ui.css).
 * Kept as full class names, so Tailwind sees them.
 */

/**
 * A screen of television size at one device pixel per CSS pixel (3840 × 2160 and up): the bar, the panels, the
 * countdown and the board's own keys are drawn larger, by about as much as the screen is taller than a 1440-pixel one,
 * so they keep the size they have on a desktop monitor instead of shrinking to a strip on a board that fills the
 * screen (D-176). `zoom` scales the whole box, its layout included, and only these parts of the screen take it: the
 * board itself, whose pointer arithmetic reads its own box, is never zoomed. The three ranges do not overlap, so their
 * order in the style sheet does not matter.
 */
export const BIG_SCREEN = [
  '[@media(min-width:3200px)_and_(min-height:2000px)_and_(max-height:2799px)]:[zoom:1.5]',
  '[@media(min-width:4800px)_and_(min-height:2800px)_and_(max-height:3999px)]:[zoom:2]',
  '[@media(min-width:7000px)_and_(min-height:4000px)]:[zoom:3]',
].join(' ');

/** A phone held on its side: what the `short:` variant answers to (design/ui.css), for a layout the page's code decides. */
export const SHORT_SCREEN = '(max-height: 520px) and (orientation: landscape)';
export function useShortScreen(): boolean {
  const [short, setShort] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(SHORT_SCREEN).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(SHORT_SCREEN);
    const on = () => setShort(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return short;
}
