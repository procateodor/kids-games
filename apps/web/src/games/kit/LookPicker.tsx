import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { GoalBar, StarIcon, cn } from '@poiana/ui';
import { drawnAs, newAmong, noLongerNew, type Look } from './looks';
import { SHELL_STRINGS } from './strings';
import type { Locale } from './types';

export interface LookPickerProps {
  title: string;
  locale: Locale;
  looks: readonly Look[];
  look: string;
  /** The stars won so far in the game. */
  stars: number;
  /** A look's small picture on its key. */
  swatch(id: string): ReactNode;
  /** What a closed look says („Se deschide la 12 stele”), when the game says it its own way. */
  locked?(stars: number): string;
  onPick(id: string): void;
  className?: string;
}

/**
 * The looks as keys in a row, one of them chosen (a group of radio buttons: Tab comes to the chosen one, the arrows
 * move the choice among the open ones), and under them the next one to win: the stars it still takes, and a bar that
 * ends in it. A closed look keeps its colours, paler, with a lock and the stars it asks for, and is read out with them;
 * a tap on it shows how far that one is.
 */
export function LookPicker({ title, locale, looks, look, stars, swatch, locked, onPick, className = 'short:hidden' }: LookPickerProps) {
  const id = useId();
  const keys = useRef<Array<HTMLButtonElement | null>>([]);
  const [asked, setAsked] = useState<string | null>(null);
  const [isNew, setNew] = useState(() => newAmong(looks));
  // (after every render, as the picture may be of the rocket in use)
  useEffect(() => drawnAs(looks, swatch));
  const aim = looks.find((l) => l.id === asked && l.stars > stars) ?? looks.find((l) => l.stars > stars);
  const w = SHELL_STRINGS[locale].newLook;
  const opens = locked ?? w.opens;
  const line = aim ? w.left(aim.stars - stars, aim) : w.all;
  const pick = (to: string) => {
    setAsked(null);
    if (isNew && to !== isNew) { noLongerNew(looks); setNew(undefined); }
    onPick(to);
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    for (let n = 1; n <= looks.length; n++) {
      const to = (i + step * n + looks.length * n) % looks.length;
      if (looks[to]!.stars > stars) continue;
      pick(looks[to]!.id);
      keys.current[to]?.focus({ preventScroll: true });
      return;
    }
  };
  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-2', className)}>
      <p id={id} className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase low:sr-only">{title}</p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
        {looks.map((l, i) => {
          const on = l.id === look;
          const shut = l.stars > stars;
          return (
            <span key={l.id} className="relative">
              <button ref={(el) => { keys.current[i] = el; }} type="button" role="radio" aria-checked={on} aria-disabled={shut || undefined}
                aria-label={shut ? `${l.name[locale]}. ${opens(l.stars)}` : l.id === isNew ? `${l.name[locale]}. ${w.fresh}` : l.name[locale]} title={l.name[locale]}
                tabIndex={on ? 0 : -1} data-look={l.id} onClick={() => { if (shut) setAsked(l.id); else pick(l.id); }} onKeyDown={(e) => onKey(e, i)}
                className={cn('grid size-14 low:size-12 shrink-0 cursor-pointer place-items-center rounded-2xl border-2 border-b-4 transition-[background-color,border-color,translate] duration-150 ease-out active:translate-y-0.5 active:border-b-2',
                  on ? 'border-blue-300 bg-info-soft' : !shut ? 'border-border-strong bg-card hover:bg-muted' : cn('border-dashed bg-muted', l === aim ? 'border-gold-500' : 'border-border-strong'))}>
                <span aria-hidden className={cn('pointer-events-none grid size-9 place-items-center low:size-8 [&>svg]:size-9 low:[&>svg]:size-8', shut && (l === aim ? 'opacity-80' : 'opacity-50'))}>{swatch(l.id)}</span>
              </button>
              {shut ? (
                <span aria-hidden className="pointer-events-none absolute -right-1.5 -bottom-2 inline-flex h-5 items-center gap-0.5 whitespace-nowrap rounded-full bg-card px-1 text-[calc(var(--text-xs)*11/12)] leading-none font-black text-heading shadow-[0_0_0_2px_var(--border)] [&_svg]:size-3">
                  <Lock className="stroke-[3] text-muted-foreground" />{l.stars}<StarIcon />
                </span>
              ) : l.id === isNew && (
                <span aria-hidden className="pointer-events-none absolute -right-1.5 -bottom-2 inline-flex h-5 items-center rounded-full bg-super-soft px-1.5 text-[calc(var(--text-xs)*11/12)] leading-none font-black text-super-text shadow-[0_0_0_2px_var(--card)]">{w.fresh}</span>
              )}
            </span>
          );
        })}
      </div>
      <div data-next-look={aim?.id ?? ''} className="mt-1.5 grid grid-cols-[minmax(0,1fr)] gap-0.5">
        <p aria-live="polite" className="text-small leading-snug font-bold text-foreground low:text-caption">{line}</p>
        {aim && (
          // (for the eye: the line has said it, and on a small phone it says it alone)
          <div aria-hidden className="low:hidden"><GoalBar size="sm" value={stars} max={aim.stars} label="" end={<span className="relative -ml-1.5 grid size-8 place-items-center [&>svg]:size-8">{swatch(aim.id)}</span>} /></div>
        )}
      </div>
    </div>
  );
}
