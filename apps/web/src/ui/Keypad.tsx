import clsx from 'clsx';
import { Icon } from './icons/Icon';
import css from './Keypad.module.css';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export interface KeypadProps {
  /** Names the group of keys („Cifre”). */
  label: string;
  onDigit(digit: string): void;
  onDelete(): void;
  onEnter(): void;
  /** Every key off (the adult gate while it is locked). */
  disabled?: boolean;
  /** Delete and enter stay off while there is nothing to delete or send. */
  canDelete?: boolean;
  canEnter?: boolean;
  /** The icon keys' accessible names (and tooltips). */
  deleteLabel: string;
  enterLabel: string;
  className?: string;
}

/**
 * A 3 × 4 keypad of 72 px slab keys (D-102): 1–9, then delete, 0 and enter; enter is the action colour. Each digit
 * key is named by its digit, the icon keys by their labels. Used by the adult gate, where no text field may appear on
 * a surface a child can see (doc 11 B.2); the physical keyboard is the caller's to wire.
 */
export function Keypad({ label, onDigit, onDelete, onEnter, disabled, canDelete = true, canEnter = true, deleteLabel, enterLabel, className }: KeypadProps) {
  return (
    <div className={clsx(css.keypad, className)} role="group" aria-label={label}>
      {DIGITS.map((d) => (
        <button key={d} type="button" className={css.key} disabled={disabled} onClick={() => onDigit(d)}>{d}</button>
      ))}
      <button type="button" className={css.key} data-kind="delete" onClick={onDelete} disabled={disabled || !canDelete}
        aria-label={deleteLabel} title={deleteLabel}><Icon name="back" size={30} /></button>
      <button type="button" className={css.key} disabled={disabled} onClick={() => onDigit('0')}>0</button>
      <button type="button" className={css.key} data-kind="confirm" onClick={onEnter} disabled={disabled || !canEnter}
        aria-label={enterLabel} title={enterLabel}><Icon name="check" size={32} /></button>
    </div>
  );
}
