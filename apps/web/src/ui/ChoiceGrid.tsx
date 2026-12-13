import { useId, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './ChoiceGrid.module.css';

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  /** A glyph in the option's round slot (an icon name, or a node: a friend's head). */
  icon?: IconName | ReactNode;
  /** A quieter second line. */
  detail?: string;
  lang?: string;
}

type Single<T extends string> = { multiple?: false; value: T; onChange: (v: T) => void };
type Multiple<T extends string> = { multiple: true; value: T[]; onChange: (v: T[]) => void };

/**
 * A tabular selection (D-109): options as tiles in a grid, each a whole-row target with an optional icon slot, its
 * words (never squeezed: a column is at least `minWidth`, and a narrow box adds rows, not lines), and an indicator at
 * the end: a radio dot (`multiple` off: a radio group, arrow keys move and choose) or a check box (`multiple`: each
 * option a checkbox). Flat, with a line: a selection is a state, not an action; the chosen tile is the violet tint
 * with a violet line and the filled indicator. `columns`: a fixed count (1 for a list) or `auto` (as many as fit).
 */
export function ChoiceGrid<T extends string>(props: {
  label: string; options: ChoiceOption<T>[]; showLabel?: boolean; helper?: string;
  columns?: 'auto' | 1 | 2 | 3; minWidth?: string; className?: string;
  /** The radio dot or check box at the end (default on); off, the chosen tile shows by its tint and violet line alone. */
  indicator?: boolean;
} & (Single<T> | Multiple<T>)) {
  const { label, options, showLabel = true, helper, columns = 'auto', minWidth = '10rem', className, indicator = true } = props;
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const chosen = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);
  const pick = (v: T) => {
    if (props.multiple) props.onChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
    else props.onChange(v);
  };
  const move = (e: KeyboardEvent, i: number) => {
    if (props.multiple) return;
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    props.onChange(options[n]!.value);
    refs.current[n]?.focus();
  };
  return (
    <div className={clsx(css.field, className)}>
      {showLabel && <span id={`${id}-l`} className={css.label}>{label}</span>}
      <div role={props.multiple ? 'group' : 'radiogroup'} aria-label={showLabel ? undefined : label} aria-labelledby={showLabel ? `${id}-l` : undefined}
        aria-describedby={helper ? `${id}-h` : undefined} className={css.grid}
        style={{ '--_cols': columns === 'auto' ? undefined : columns, '--_min': minWidth } as CSSProperties} data-columns={columns}>
        {options.map((o, i) => {
          const on = chosen(o.value);
          const tabStop = props.multiple || on || (!options.some((x) => chosen(x.value)) && i === 0);
          return (
            <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role={props.multiple ? 'checkbox' : 'radio'} aria-checked={on}
              tabIndex={tabStop ? 0 : -1} lang={o.lang} className={clsx(css.option, o.icon && css.withIcon)} onClick={() => pick(o.value)} onKeyDown={(e) => move(e, i)}>
              {o.icon && <span className={css.slot} aria-hidden="true">{typeof o.icon === 'string' ? <Icon name={o.icon as IconName} size={20} /> : o.icon}</span>}
              <span className={css.words}>
                <span className={css.name}>{o.label}</span>
                {o.detail && <span className={css.detail}>{o.detail}</span>}
              </span>
              {indicator && <span className={props.multiple ? css.box : css.dot} aria-hidden="true">{props.multiple && <Icon name="check" size={16} />}</span>}
            </button>
          );
        })}
      </div>
      {helper && <span id={`${id}-h`} className={css.helper}>{helper}</span>}
    </div>
  );
}
