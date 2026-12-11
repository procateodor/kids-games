import { useId } from 'react';
import css from './Slider.module.css';

/** Volume: a native range in steps of 10; `onCommit` fires once on release (doc 12 §A.6). Values are 0–100. */
export function Slider({ value, onChange, onCommit, label }: {
  value: number; onChange: (v: number) => void; onCommit?: () => void; label: string;
}) {
  const id = useId();
  return (
    <div className={css.row}>
      <label htmlFor={id} className={css.label}>{label}</label>
      <input id={id} className={css.input} type="range" min={0} max={100} step={10} value={value}
        onChange={(e) => onChange(Number(e.target.value))} onPointerUp={onCommit} onKeyUp={onCommit} />
      <output htmlFor={id} className={css.value}>{value}</output>
    </div>
  );
}
