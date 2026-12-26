import { cn } from '@poiana/ui';
import { LilyRow } from './art';
import { INK } from './lily';
import { LILIES, type Side } from './match';
import type { DuoStrings } from './strings';

/** The end of a turn, however it came: „Gata!”, and the lilies it opened. */
export function Done({ lilies, side, s, still }: { lilies: number; side: Side; s: DuoStrings; still: boolean }) {
  return (
    <div role="status" data-duo-done={lilies} className="pointer-events-none absolute inset-0 z-30 grid place-items-center p-6">
      <div className={cn('slab-border grid w-full max-w-[20rem] grid-cols-[minmax(0,1fr)] justify-items-center gap-1 rounded-3xl bg-card px-4 pt-3 pb-4 text-center', !still && 'animate-pop')} style={{ borderColor: INK[side].face }}>
        <p className="text-h1 font-black text-heading">{lilies >= LILIES ? s.allFive : s.over}</p>
        <LilyRow n={lilies} of={LILIES} side={side} still={still} />
        <span className="sr-only">{s.liliesOf(lilies, LILIES)}</span>
      </div>
    </div>
  );
}
/** The colour of whoever plays, round their screen or their half of it. */
export const Frame = ({ side }: { side: Side }) => (
  <div aria-hidden data-duo-frame={side} className="pointer-events-none absolute inset-0 z-20 rounded-[18px] border-[5px] shadow-[0_0_0_40px_var(--ring)]" style={{ borderColor: INK[side].face, '--ring': INK[side].face } as React.CSSProperties} />
);
