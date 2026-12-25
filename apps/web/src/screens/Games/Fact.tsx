import type { ReactNode } from 'react';

/**
 * One number of the progress as a flat tile: its sign at the left, the value over its name (on a phone the three stand
 * one under another). The name and the value stay direct children of the tile, as a definition list asks; the name's
 * box is taken out of the layout (`contents`) so its sign and its words can sit in the tile's own grid. Under 360 px the
 * tiles, their gaps and their name's letter spacing are a little tighter, so „NIVELURI” and a six-figure record fit a
 * 320 px phone whole (D-176: they were cut to „NIVELU…”).
 */
/** `spoken`: the whole number for screen readers when `value` is shown short („12,5 K”, D-176). */
export function Fact({ icon, label, value, spoken }: { icon: ReactNode; label: string; value: string; spoken?: string }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-2xl bg-muted px-4 py-3 max-sm:grid-cols-1 max-sm:gap-y-1 max-sm:px-3 max-[359px]:px-2.5">
      <dt className="contents">
        <span aria-hidden className="col-start-1 row-span-2 row-start-1 max-sm:row-span-1 [&_svg]:size-8 [&_svg]:shrink-0 max-sm:[&_svg]:size-7">{icon}</span>
        <span className="col-start-2 row-start-2 truncate text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase max-sm:col-start-1 max-sm:row-start-3 max-[359px]:tracking-[0.02em]">{label}</span>
      </dt>
      <dd className="col-start-2 row-start-1 self-end text-h3 leading-none font-black tabular-nums text-heading max-sm:col-start-1 max-sm:row-start-2 max-[359px]:text-body">{spoken ? <><span aria-hidden>{value}</span><span className="sr-only">{spoken}</span></> : value}</dd>
    </div>
  );
}
