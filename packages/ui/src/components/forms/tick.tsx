import * as React from 'react';
import { motion, useReducedMotionConfig, type HTMLMotionProps } from 'motion/react';

/** Whether a control has been on the page already: false while it is first drawn. */
export function useHere(): React.RefObject<boolean> {
  const here = React.useRef(false);
  React.useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  return here;
}

type Here = { here: React.RefObject<boolean> };
/** Whether a mark mounted now was chosen now (as it was when the mark came: a later render must not change it). */
function usePops(here: Here['here']): boolean {
  const reduce = useReducedMotionConfig();
  return React.useState(() => !reduce && here.current)[0];
}

/**
 * The mark inside a radio or a checkbox. It pops in as the child chooses, and only then: one chosen long ago popped again
 * each time its sheet came up, as if it had just been pressed (D-276). (Its parent mounts it when chosen.)
 */
export const Tick = React.forwardRef<HTMLSpanElement, Omit<HTMLMotionProps<'span'>, 'initial'> & Here & { from: { scale: number; rotate?: number } }>(
  function Tick({ here, from, ...props }, ref) {
    const pops = usePops(here);
    return <motion.span ref={ref} initial={pops ? from : false} {...props} />;
  },
);

/** The checkbox's tick, which draws itself as it is chosen. */
export function TickStroke({ here }: Here) {
  const pops = usePops(here);
  return <motion.path d="M5 12.5 9.8 17 19 7" initial={pops ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], delay: 0.04 }} />;
}
