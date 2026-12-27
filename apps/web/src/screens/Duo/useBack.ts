import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** On the trail: this step stands before the page of the two, for the browser's own Back to take. */
const STEP = 'duoStep';

/**
 * The browser's own Back (a phone's or a tablet's swipe from the edge) in the middle of a match of two: one child's hand
 * ended it for both, and nobody was asked. While a match is on (`on`) one step more stands on the trail; Back takes that
 * one, and `back` stops the game and asks. The next Back finds none and leaves, as anywhere. The step comes again once
 * they play on (`waits`: the question is up), and goes with the match: there
 * is never more than one, and none on the pages before and after.
 */
export function useBack(on: boolean, waits: boolean, back: () => void) {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  const armed = (state as Record<string, unknown> | null)?.[STEP] === true;
  const was = useRef(armed);
  /** We are taking the step away ourselves, and what comes after that. */
  const ours = useRef<{ then?: () => void } | null>(null);
  const coming = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const latest = useRef({ on, armed, back });
  latest.current = { on, armed, back };
  const step = () => {
    if (coming.current || ours.current) return;
    coming.current = true;
    // (drawn at once: the router tells of a page when there is time for it, and on a slow tablet a Back came before that:
    // the page never knew that the step had been there, so nobody was asked. Not from within the effect itself)
    window.setTimeout(() => {
      if (!alive.current || !latest.current.on) { coming.current = false; return; }
      void navigate(pathname + search, { state: { ...(state as object | null), [STEP]: true }, flushSync: true });
    }, 0);
  };
  const drop = (then?: () => void) => {
    if (ours.current) { ours.current.then ??= then; return; }
    if (!latest.current.armed) { then?.(); return; }
    ours.current = { then };
    void navigate(-1);
  };
  useEffect(() => {
    const taken = was.current && !armed;
    was.current = armed;
    if (armed) coming.current = false;
    if (taken && ours.current) {
      const { then } = ours.current;
      ours.current = null;
      if (then) { then(); return; }
    } else if (taken && on) { latest.current.back(); return; }
    if (on && !armed && !waits) step();
    else if (!on && armed) drop();
    // (told by what has changed on the trail and in the match, with the newest of everything else)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, armed, waits]);
  return {
    /** On to another page (`then`), without the step left behind. */
    drop,
    /** How many steps back the page before this one is. */
    steps: armed ? 2 : 1,
  };
}
