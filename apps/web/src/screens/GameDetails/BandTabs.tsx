import { Fragment, useRef, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import glass from '@/ui/scenery/glass.module.css';
import css from '../GameDetails.module.css';

/**
 * The age bands as a glass segmented control on the details cap (D-102, app plan §2 Game details): tabs with roving
 * tabindex, arrows, Home and End (doc 12 §A.6). Each tab shows its band's name over its ages and level
 * count; the whole is the tab's accessible name. The panel (`panelId`) belongs to the caller. The detail breaks only after
 * its „·” („3–6 ani ·” / „7 niveluri”), never inside a part, so a phone's half-width tab wraps instead of clipping.
 */
export function BandTabs({ value, tabs, onChange, label, idPrefix, panelId }: {
  value: number; tabs: { label: string; detail: string; glyph?: ReactNode }[]; onChange(v: number): void;
  label: string; idPrefix: string; panelId: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent, i: number) => {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = (map[e.key]! + tabs.length) % tabs.length;
    onChange(n);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={clsx(glass.glass, css.tabs)}>
      {tabs.map((t, i) => (
        <button key={t.label} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${idPrefix}-tab-${i}`}
          aria-controls={panelId} aria-selected={i === value} tabIndex={i === value ? 0 : -1}
          className={css.tab} onClick={() => onChange(i)} onKeyDown={(e) => key(e, i)}>
          {t.glyph && <span className={css.tabGlyph} aria-hidden="true">{t.glyph}</span>}
          <span className={css.tabWords}><span className={css.tabLabel}>{t.label}</span> <span className={css.tabDetail}>{t.detail.split(' · ').map((d, k) => <Fragment key={d}>{k > 0 && ' · '}<span className={css.nowrap}>{d}</span></Fragment>)}</span></span>
        </button>
      ))}
    </div>
  );
}
