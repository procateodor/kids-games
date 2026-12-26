import type { ReactNode } from 'react';
import { cn } from '@poiana/ui';

/**
 * One number of the progress as a flat tile: its sign at the left, the value over its name (on a phone the name has
 * a row of its own under both). The name and the value stay direct children of the tile, as a definition list asks; the name's
 * box is taken out of the layout (`contents`) so its sign and its words can sit in the tile's own grid. Under 360 px the
 * tiles, their gaps and their name's letter spacing are a little tighter, so „NIVELURI” and a six-figure record fit a
 * 320 px phone whole (D-176: they were cut to „NIVELU…”).
 * The tiles are of one width unless a number needs more.
 * (Written in rem: a rule in px stands before `max-sm`, which then wins.)
 */
/** „18/192”: what is there stands out, of how many it is stays in the background (the owner's note, D-240). */
export function OutOf({ n, of }: { n: number; of: number }) {
  return <>{n}<span className="text-muted-foreground">/{of}</span></>;
}

/** `spoken`: the whole number for screen readers when `value` is shown short („12,5 K”, D-176). `slim`: one of three on a phone. */
export function Fact({ icon, label, value, spoken, slim = false }: { icon: ReactNode; label: string; value: ReactNode; spoken?: string; slim?: boolean }) {
  return (
    <div className={cn('grid min-w-max grow basis-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-2xl bg-muted px-4 py-3 max-sm:gap-x-2 max-sm:gap-y-1 max-sm:px-3 max-[22.4rem]:px-2.5', slim && 'max-sm:gap-x-1 max-sm:px-2.5 max-[22.4rem]:gap-x-1 max-[22.4rem]:px-2')}>
      <dt className="contents">
        <span aria-hidden className={cn('col-start-1 row-span-2 row-start-1 max-sm:row-span-1 [&_svg]:size-8 [&_svg]:shrink-0 max-sm:[&_svg]:size-7', slim && 'max-sm:[&_svg]:size-6 max-[22.4rem]:[&_svg]:size-5')}>{icon}</span>
        {/* (on a phone the icon stands before its number, and the word has the row under both to itself) */}
        <span className="col-start-2 row-start-2 truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase max-sm:col-span-2 max-sm:col-start-1 max-[22.4rem]:tracking-[0.02em]">{label}</span>
      </dt>
      <dd className={cn('col-start-2 row-start-1 self-end text-h3 leading-none font-black tabular-nums text-heading max-sm:self-center max-[22.4rem]:text-body', slim && 'max-sm:text-body-lg max-[22.4rem]:text-small')}>{spoken ? <><span aria-hidden>{value}</span><span className="sr-only">{spoken}</span></> : value}</dd>
    </div>
  );
}
