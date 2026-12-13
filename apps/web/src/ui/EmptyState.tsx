import type { ReactNode } from 'react';
import { ChildHand } from './scenery/ChildHand';
import { HillDisc } from './scenery/HillDisc';
import { useInView } from './scenery/motion';
import css from './EmptyState.module.css';

/**
 * Nothing to show: a friend on a hill disc, one sentence, one action (doc 12 §A.6; D-102). A child's hand points at the
 * action and taps now and then (one loop, only while on screen; still under reduced motion). `hand={false}` drops it.
 */
export function EmptyState({ art, text, action, hand = true }: { art?: ReactNode; text: string; action?: ReactNode; hand?: boolean }) {
  const [ref, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  return (
    <div ref={ref} className={css.empty} data-live={live || undefined}>
      {art && <HillDisc>{art}</HillDisc>}
      <p className={css.text}>{text}</p>
      {action && (
        <div className={css.action}>
          {action}
          {hand && (
            <span className={css.hand} aria-hidden="true">
              <svg viewBox="-24 -6 60 60" focusable="false"><ChildHand /></svg>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
