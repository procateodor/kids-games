import { useEffect, useState } from 'react';
import { cn } from '@poiana/ui';
import { HAND } from '../../kit/firstKeys';
import type { MoveId } from '../engine/types';

/** How long a child who has already made the move shown is left to think before the hand comes back. */
const AGAIN_MS = 6000;

/**
 * The hand of the first two matches (a child who cannot read the keys): it points at the one move that helps now. For
 * a move not made yet it is there at once; for one the child knows it waits until nothing has happened for a while.
 * It takes no press and says nothing: the keys' own words are read out as ever.
 */
export function PointHand({ move, known, still, className }: { move: MoveId; known: boolean; still: boolean; className?: string }) {
  const [on, setOn] = useState(!known);
  useEffect(() => {
    setOn(!known);
    if (!known) return;
    const id = window.setTimeout(() => setOn(true), AGAIN_MS);
    return () => window.clearTimeout(id);
  }, [move, known]);
  if (!on) return null;
  return (
    <svg data-point={move} viewBox="0 0 48 48" aria-hidden className={cn('pointer-events-none absolute z-10 size-12! overflow-visible drop-shadow-md', !still && 'motion-safe:animate-bounce', className)}>
      <path d={HAND} fill="#ffb900" stroke="#fff" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}
