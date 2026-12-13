import { Fragment, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import tabs from './Tabs.module.css';
import css from './SegmentedControl.module.css';

/**
 * `lang` marks a label written in another language (a language's own name, doc 22 §7.6). `icon` is a small glyph before
 * the words (the theme's sun and moon, a friend's head; decorative). `detail` is a second line under the label.
 */
export interface SegmentOption<T extends string> { value: T; label: string; lang?: string; icon?: ReactNode; detail?: string }

/**
 * 2–4 exclusive options as a radio group; arrow keys move (doc 12 §A.6). It looks like Tabs (one capsule, the chosen
 * option the violet chip; D-104) because to a child it is the same thing, a row of choices; its role is a radio group,
 * because a filter or a setting has no tab panel. In a form (the Settings sheet, doc 04 §C.2) the label is shown above
 * the options and an optional helper below; elsewhere the label is the accessible name only. Options are at least
 * `--tap-min` (56 px; 72 in classroom mode), equal in width (`fit`: as wide as their words, like tabs); words never
 * hyphenate (D-102); four options on a screen under 420 px wide sit in a 2 × 2 grid. `material`: paper on a page,
 * glass over scenery. `unit="stage"`: sized in stage units, on the game's stage.
 */
export function SegmentedControl<T extends string>({ value, options, onChange, label, unit = 'px', showLabel = false, helper, layout = 'row', width = 'equal', material = 'paper', fill = 'never', className }: {
  value: T; options: SegmentOption<T>[]; onChange: (v: T) => void; label: string; unit?: 'px' | 'stage';
  showLabel?: boolean; helper?: string;
  /** `stacked`: each option's glyph above its words. */
  layout?: 'row' | 'stacked';
  width?: 'equal' | 'fit';
  /** `inset`: the grouped track (D-108): one sunken capsule, flat options, the chosen one a violet chip (a setting). */
  material?: 'paper' | 'glass' | 'inset';
  /** `phone` (with `width="fit"`): under 600 px the options fill the width in equal parts. */
  fill?: 'never' | 'phone';
  /** On the option group (the capsule). */
  className?: string;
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
      aria-describedby={helper ? `${id}-h` : undefined} data-count={options.length}
      className={clsx(tabs.tabs, material === 'glass' && tabs.glass, material === 'inset' && tabs.inset, width === 'equal' && tabs.equal, layout === 'stacked' && tabs.stacked, fill === 'phone' && tabs.fillPhone,
        css.group, unit === 'stage' && css.stage, className)}>
      {options.map((o, i) => (
        <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio"
          aria-checked={o.value === value} tabIndex={o.value === value ? 0 : -1}
          lang={o.lang} className={tabs.tab} onClick={() => onChange(o.value)} onKeyDown={(e) => move(e, i)}>
          {o.icon && <span className={tabs.glyph} aria-hidden="true">{o.icon}</span>}
          <span className={tabs.words}>
            <span className={tabs.label}>{o.label}</span>
            {o.detail && <>{' '}<span className={tabs.detail}>{o.detail.split(' · ').map((d, k) => <Fragment key={d}>{k > 0 && ' · '}<span className={tabs.nowrap}>{d}</span></Fragment>)}</span></>}
          </span>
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
