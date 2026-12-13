import { Fragment, useRef, type KeyboardEvent, type ReactNode } from 'react';
import clsx from 'clsx';
import glass from './scenery/glass.module.css';
import css from './Tabs.module.css';

export interface TabItem { label: string; detail?: string; glyph?: ReactNode }

/**
 * Tabs (doc 12 §A.6): a tablist with roving tabindex, arrows, Home and End; the selected tab a violet chip. Each tab
 * may show a glyph and a detail line under its label (the game page's age bands: „3–6 ani · 7 niveluri”); the detail
 * breaks only after a „·”, never inside a part. `material`: `glass` over scenery (a page cap), `paper` on a page.
 * The panel (`panelId`, with `aria-labelledby` = `${idPrefix}-tab-${value}`) belongs to the caller.
 */
export function Tabs({ value, items, onChange, label, idPrefix, panelId, material = 'glass', fill = 'never', className }: {
  value: number; items: TabItem[]; onChange(v: number): void; label: string; idPrefix: string; panelId: string;
  material?: 'glass' | 'paper';
  /** `phone`: under 600 px the tabs fill the width in equal parts and their words wrap; under 360 px the glyphs go. */
  fill?: 'never' | 'phone';
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent, i: number) => {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = (map[e.key]! + items.length) % items.length;
    onChange(n);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={clsx(css.tabs, material === 'glass' ? glass.glass : css.paper, fill === 'phone' && css.fillPhone, className)}>
      {items.map((t, i) => (
        <button key={t.label} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`${idPrefix}-tab-${i}`}
          aria-controls={panelId} aria-selected={i === value} tabIndex={i === value ? 0 : -1}
          className={css.tab} onClick={() => onChange(i)} onKeyDown={(e) => key(e, i)}>
          {t.glyph && <span className={css.glyph} aria-hidden="true">{t.glyph}</span>}
          <span className={css.words}>
            <span className={css.label}>{t.label}</span>
            {t.detail && <>{' '}<span className={css.detail}>{t.detail.split(' · ').map((d, k) => <Fragment key={d}>{k > 0 && ' · '}<span className={css.nowrap}>{d}</span></Fragment>)}</span></>}
          </span>
        </button>
      ))}
    </div>
  );
}
