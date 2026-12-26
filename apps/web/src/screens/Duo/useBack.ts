import { useCallback, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** On the trail: this step stands before the page of the two, for the browser's own Back to take. */
const STEP = 'duoStep';

/**
 * The browser's own Back (a phone's or a tablet's swipe from the edge) in the middle of a match of two: one child's hand
 * ended it for both, and nobody was asked. While a match is on (`on`) one step more stands on the trail; Back takes that
 * one, and `back` stops the game and asks. The next Back finds none and leaves, as anywhere. The step comes again once
 * they play on (`waits`: the question is up; `again`, where only the game itself knows), and goes with the match: there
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
  const latest = useRef({ on, armed, back });
  latest.current = { on, armed, back };
  const step = useRef(() => {});
  step.current = () => {
    if (!latest.current.on || latest.current.armed || coming.current || ours.current) return;
    coming.current = true;
    void navigate(pathname + search, { state: { ...(state as object | null), [STEP]: true } });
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
    if (on && !armed && !waits) step.current();
    else if (!on && armed) drop();
    // (told by what has changed on the trail and in the match, with the newest of everything else)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, armed, waits]);
  return {
    /** The match goes on after a pause only its game knew of. */
    again: useCallback(() => step.current(), []),
    /** On to another page (`then`), without the step left behind. */
    drop,
    /** How many steps back the page before this one is. */
    steps: armed ? 2 : 1,
  };
}
