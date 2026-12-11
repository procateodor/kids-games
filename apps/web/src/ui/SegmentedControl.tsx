import { useId, useRef, type KeyboardEvent } from 'react';
import clsx from 'clsx';
import css from './SegmentedControl.module.css';

/** `lang` marks a label written in another language (a language's own name, doc 22 §7.6). */
export interface SegmentOption<T extends string> { value: T; label: string; lang?: string }

/**
 * 2–4 exclusive options as a radio group; arrow keys move (doc 12 §A.6). In a form (the Settings sheet, doc 04 §C.2)
 * the label is shown above the options and an optional helper below; on the stage the label is the accessible name only.
 */
export function SegmentedControl<T extends string>({ value, options, onChange, label, unit = 'px', showLabel = false, helper }: {
  value: T; options: SegmentOption<T>[]; onChange: (v: T) => void; label: string; unit?: 'px' | 'stage';
  showLabel?: boolean; helper?: string;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    onChange(options[n]!.value);
    refs.current[n]?.focus();
  };
  const group = (
    <div role="radiogroup" aria-label={showLabel ? undefined : label} aria-labelledby={showLabel ? `${id}-l` : undefined}
      aria-describedby={helper ? `${id}-h` : undefined} className={clsx(css.group, unit === 'stage' && css.stage)}>
      {options.map((o, i) => (
        <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio"
          aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1}
          lang={o.lang} className={css.option} onClick={() => onChange(o.value)} onKeyDown={(e) => move(e, i)}>
          {o.label}
        </button>
      ))}
    </div>
  );
  if (!showLabel && !helper) return group;
  return (
    <div className={css.field}>
      {showLabel && <span id={`${id}-l`} className={css.label}>{label}</span>}
      {group}
      {helper && <span id={`${id}-h`} className={css.helper}>{helper}</span>}
    </div>
  );
}
