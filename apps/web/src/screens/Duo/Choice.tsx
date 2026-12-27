import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@poiana/ui';
import { SIDE } from './lily';
import type { Side } from './match';

/**
 * One of a few, as keys with a picture each (a group of radio buttons: Tab comes to the chosen one, the arrows move the
 * choice), in the colours of the player who chooses.
 */
export function Choice<T extends string>({ side, label, options, value, onChoose, start, className, style }: {
  side: Side; label: string; options: ReadonlyArray<{ id: T; name: string; picture: ReactNode }>; value: T; onChoose(id: T): void; 
  /** A controller's first push on the page lands here. */
  start?: boolean; className?: string; style?: CSSProperties;
}) {
  const keys = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const to = (i + step + options.length) % options.length;
    onChoose(options[to]!.id);
    keys.current[to]?.focus({ preventScroll: true });
  };
  return (
    <div role="radiogroup" aria-label={label} className={className} style={style}>
      {options.map((o, i) => {
        const on = o.id === value;
        return (
          <button key={o.id} ref={(el) => { keys.current[i] = el; }} type="button" role="radio" aria-checked={on} aria-label={o.name} title={o.name} tabIndex={on ? 0 : -1} data-choice={o.id} data-pad-start={start && on ? '' : undefined}
            onClick={() => onChoose(o.id)} onKeyDown={(e) => onKey(e, i)}
            className={cn('chosen-key grid h-[48px] min-w-0 cursor-pointer place-items-center rounded-2xl border-2 border-b-4 transition-[background-color,border-color,translate] duration-150 ease-out active:translate-y-0.5',
              on ? [SIDE[side].edge, SIDE[side].soft] : 'border-border-strong bg-card hover:bg-muted')}>
            <span aria-hidden className={cn('pointer-events-none grid place-items-center transition-[scale] duration-200 ease-(--ease-spring)', on && 'scale-110')}>{o.picture}</span>
          </button>
        );
      })}
    </div>
  );
}
