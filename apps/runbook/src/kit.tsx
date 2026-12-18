import type { ReactNode } from 'react';
import { cn } from '@poiana/ui';

/** A runbook section: an anchor, a title, what the part is for, then its demos. */
export function Section({ id, title, description, children }: { id: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    // off screen, a section skips style, layout and paint (content-visibility), so a theme switch only restyles what is visible
    <section id={id} className="scroll-mt-24 border-b-2 border-border py-12 [contain-intrinsic-size:auto_1200px] [content-visibility:auto] first:pt-4 last:border-b-0">
      <h2 className="text-h1 font-black tracking-tight">{title}</h2>
      {description && <p className="mt-2 max-w-3xl text-body text-muted-foreground">{description}</p>}
      <div className="mt-8 grid grid-cols-1 gap-8">{children}</div>
    </section>
  );
}

/** One demo: a small caption over a stage that shows the component, on the page's background. */
export function Demo({ label, note, children, className, stage = 'plain' }: { label: string; note?: ReactNode; children: ReactNode; className?: string; stage?: 'plain' | 'muted' | 'grid' }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground">{label}</h3>
        {note && <p className="text-caption text-subtle">{note}</p>}
      </div>
      {/* a grid stage starts its rows at the top, so cells of different heights line up */}
      <div className={cn('flex min-w-0 flex-wrap items-center gap-4 rounded-2xl p-5', /(^|\s)grid(\s|$)/.test(className ?? '') && 'items-start', stage === 'muted' && 'bg-muted', stage === 'grid' && 'slab-border bg-card', className)}>
        {children}
      </div>
    </div>
  );
}

/** A labelled cell inside a demo (a state, a size, a variant). */
export function Cell({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid justify-items-center gap-2', className)}>
      {children}
      <span className="text-caption font-bold text-subtle">{label}</span>
    </div>
  );
}

/** A theme's colours as three overlapping dots (the brand theme picker). */
export function Swatches({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="flex -space-x-1.5">
      {colors.map((c) => <span key={c} className="size-4 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)] ring-2 ring-card" style={{ backgroundColor: c }} />)}
    </span>
  );
}
