import { useEffect, useRef } from 'react';

/**
 * After a navigation (not the first load) focus goes to the new page's heading, so a screen reader announces the page
 * and the keyboard starts from it (it was left on <body>). The play route has its own focus (the start gate, the
 * scene); a page that moved focus itself keeps it; before any tap or key the page is still loading (a redirect).
 */
let interacted = false;
/** Tests only: back to the state before any tap or key. */
export const resetRouteFocus = () => { interacted = false; };
export function useRouteFocus(pathname: string) {
  const first = useRef(true);
  useEffect(() => {
    const mark = () => { interacted = true; };
    window.addEventListener('pointerdown', mark, { capture: true, once: true });
    window.addEventListener('keydown', mark, { capture: true, once: true });
    return () => { window.removeEventListener('pointerdown', mark, { capture: true }); window.removeEventListener('keydown', mark, { capture: true }); };
  }, []);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!interacted || pathname.startsWith('/joaca/')) return;
    let frame = 0;
    let tries = 0;
    const find = () => {
      const active = document.activeElement;
      const main = document.getElementById('main');
      if (active && active !== document.body && main?.contains(active)) return;     // the page placed focus itself
      const target = document.querySelector<HTMLElement>('main h1, h1') ?? (tries >= 30 ? main : null);
      if (!target) {
        // About a second without a heading, then a second more for #main; a page with neither keeps focus where it is.
        if (++tries > 60) return;
        frame = requestAnimationFrame(find);
        return;
      }
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(find);
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
}
