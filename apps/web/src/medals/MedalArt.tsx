import { Suspense, lazy } from 'react';
import { cn } from '@poiana/ui';
import type { Material } from '@/platform/gamification';

// (the drawings are a file of their own; without the internet the page is whole without them)
const Drawn = lazy(() => import('./drawn').then((m) => ({ default: m.Medal })).catch(() => ({ default: () => null })));
const DrawnBare = lazy(() => import('./drawn').then((m) => ({ default: m.Bare })).catch(() => ({ default: () => null })));

/** A medal's picture, its place kept until it is there. Decoration only: what it says is said beside it. */
export function MedalArt({ id, made, risen, size = 56, fluid = false, on, className }: { id: string; made: Material | null; /** For the medal to come: how far its colours have risen. */ risen?: number; size?: number; /** As wide as its class says; `size` then only chooses how much is drawn. */ fluid?: boolean; /** The ground it stands on, where that is not a card: an empty medal is as pale as what is round it. */ on?: string; className?: string }) {
  return (
    <span aria-hidden className={cn('grid shrink-0 [&>svg]:size-full', className)} style={{ ...(fluid ? {} : { width: size, height: size }), ...(on ? { ['--card' as string]: on } : {}) }}>
      <Suspense fallback={null}><Drawn id={id} made={made} risen={risen} size={size} /></Suspense>
    </span>
  );
}

/** On the corner of a game's icon: the material alone, for the icon says which game it is. */
export function MedalMark({ made, className }: { made: Material; className?: string }) {
  return <span aria-hidden data-medal-mark={made} className={cn('grid size-6 [&>svg]:size-full', className)}><Suspense fallback={null}><DrawnBare made={made} size={24} /></Suspense></span>;
}
