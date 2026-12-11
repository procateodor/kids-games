import { useRef, type KeyboardEvent } from 'react';
import css from './Tabs.module.css';

/** Pill tabs with roving tabindex, arrows and Home/End (doc 12 §A.6). Panels belong to the caller. */
export function Tabs<T extends string | number>({ value, tabs, onChange, label, idPrefix, panelId }: {
  value: T; tabs: { value: T; label: string }[]; onChange: (v: T) => void; label: string; idPrefix: string;
  /** The id of the panel the tabs control; give it to the panel element. */
  panelId?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent, i: number) => {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const n = (map[e.key]! + tabs.length) % tabs.length;
    onChange(tabs[n]!.value);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={css.list}>
      {tabs.map((t, i) => (
        <button key={String(t.value)} ref={(el) => { refs.current[i] = el; }} type="button" role="tab"
          id={`${idPrefix}-tab-${i}`} aria-controls={panelId} aria-selected={t.value === value}
          tabIndex={t.value === value ? 0 : -1} className={css.tab} onClick={() => onChange(t.value)} onKeyDown={(e) => key(e, i)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
