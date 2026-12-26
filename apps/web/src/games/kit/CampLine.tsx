import type { ReactNode } from 'react';
import { ChevronsUp } from 'lucide-react';
import { Button, cn } from '@poiana/ui';

/** The size of the picture beside the camp's key on a start card; the smallest phones have no width for it (it is in the camp). */
export const CAMP_ART = 'max-sm:size-12! short:size-11! slim:hidden max-[359px]:hidden';

/** The key to a large game's camp on the start card: a finger high in each of them, with a sign when something waits there. */
export const CampKey = ({ waits, onCamp, className, children }: { waits: boolean; onCamp(): void; className?: string; children: ReactNode }) => (
  <Button type="button" variant="secondary" size="sm" className={cn('min-h-11 max-[359px]:px-3', className)} leading={waits ? <ChevronsUp aria-hidden /> : undefined} onClick={onCamp}>{children}</Button>
);

/** What a start card shows of the camp (D-269): the child's own there, two short lines about it, and the camp's key. */
export const CampLine = ({ art, lines, camp, waits, onCamp }: { art: ReactNode; lines: readonly ReactNode[]; camp: string; waits: boolean; onCamp(): void }) => (
  <div className="flex flex-wrap items-center gap-3">
    {art}
    <p className="min-w-20 flex-1 text-small leading-snug font-bold text-muted-foreground">{lines.map((l, i) => l && <span key={i} className="block">{l}</span>)}</p>
    <CampKey waits={waits} onCamp={onCamp}>{camp}</CampKey>
  </div>
);
