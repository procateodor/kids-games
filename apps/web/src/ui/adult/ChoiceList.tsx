import { useId, type ReactNode } from 'react';
import css from './adult.module.css';

export interface Choice<T extends string> { value: T; label: string; detail?: string; media?: ReactNode }

/** One choice among a few, as native radio buttons with a visible legend (doc 22 §7): classes, avatars, roles. */
export function ChoiceList<T extends string>({ legend, choices, value, onChange, columns = false, name }: {
  legend: string; choices: Choice<T>[]; value: T | null; onChange: (v: T) => void; columns?: boolean; name?: string;
}) {
  const id = useId();
  return (
    <fieldset className={css.choices} data-columns={columns || undefined}>
      <legend className={css.legend}>{legend}</legend>
      {choices.map((c) => (
        <label key={c.value} className={css.choice}>
          <input type="radio" name={name ?? id} value={c.value} checked={value === c.value} onChange={() => onChange(c.value)} />
          {c.media}
          <span className={css.choiceText}><span>{c.label}</span>{c.detail && <span className={css.note}>{c.detail}</span>}</span>
        </label>
      ))}
    </fieldset>
  );
}
