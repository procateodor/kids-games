import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/**
 * A page opened by a link starts at its top (D-154: it kept the scroll of the page it was opened from, so a game's page
 * came up somewhere down its path), and the tab of the page one is on leads to its top. Back and forward keep the place
 * the browser remembers. So does an address that only changes under the page (D-276): the first filter pressed after a load
 * threw the child up to the top, away from the list being filtered.
 */
export function usePageTop(): void {
  const { pathname, hash, key } = useLocation();
  const how = useNavigationType();
  const at = useRef(pathname);
  useLayoutEffect(() => {
    const here = at.current === pathname;
    at.current = pathname;
    if (here ? how === 'PUSH' && !hash : how !== 'POP') window.scrollTo(0, 0);
  }, [pathname, how, hash, key]);
}
