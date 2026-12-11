import { Checkbox } from 'react-aria-components';
import { Icon } from '../icons/Icon';
import css from './adult.module.css';

/**
 * A document the adult accepts at sign-up (doc 22 §7, doc 21 §4). Never ticked in advance. The documents themselves
 * are the product owner's and a specialist's; until they exist the note says so (D-070).
 */
export function ConsentCheckbox({ label, note, checked, onChange, error, name }: {
  label: string; note?: string; checked: boolean; onChange: (v: boolean) => void; error?: string; name: string;
}) {
  const errorId = `${name}-error`;
  return (
    <div>
      <Checkbox className={css.check} isSelected={checked} onChange={onChange} isInvalid={!!error} name={name}
        aria-describedby={error ? errorId : undefined}>
        <span className={css.box} aria-hidden="true">{checked && <Icon name="check" size={20} />}</span>
        <span className={css.checkText}>
          <span>{label}</span>
          {note && <span className={css.note}>{note}</span>}
        </span>
      </Checkbox>
      {error && <p id={errorId} className={css.fieldError}>{error}</p>}
    </div>
  );
}
