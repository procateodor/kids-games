import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * A turn of „În doi” (screens/Duo): two children on one device, a run each. The screen that leads the match gives this
 * round the game, and only the panels and the bar that every game shares read it, so no game knows of it: the start
 * panel leaves its place to the hand-over from one child to the other, the bar tells whose turn it is where a run
 * without end tells the record, a paused turn offers no second try, and no card comes up at the end.
 */
export interface Duel {
  /** Takes the start key: what it would have done, to be called once the child whose turn it is says so. */
  ready(start: () => void): void;
  /** Where the hand-over shows how the game is steered; null while there is no such place. */
  how: Element | null;
  /** In the bar: whose turn it is, and what it has opened. */
  bar: ReactNode;
}
export const DuelTurn = createContext<Duel | null>(null);

/** What a start panel says of steering: where it stands, or in the hand-over's place for it. */
export function useHandOver(steering: ReactNode): ReactNode {
  const duel = useContext(DuelTurn);
  return duel ? duel.how && createPortal(steering, duel.how) : steering;
}
/** Hands the start key over, as it is now. */
export function useStartKey(start: () => void): void {
  const duel = useContext(DuelTurn);
  useEffect(() => { duel?.ready(start); });
}

/**
 * Looks at the run after every step of the loop (kit/run.ts). A turn has a length of its own, and ends as a run that is
 * won: whoever leads the match says so by the run's `status`, and the game ends it as it ends any other.
 *
 * `on`: two children are playing by turns. What a page remembers of its last run (the friend who waits where it ended) is
 * the other one's then: it is neither shown nor kept, so nobody is told they came further than somebody else.
 */
export const turnWatch: { step: ((run: { status: string }) => void) | null; on: boolean } = { step: null, on: false };
