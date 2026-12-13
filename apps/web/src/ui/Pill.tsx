import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import { SectionLink } from './SectionLink';
import css from './Pill.module.css';

/**
 * The frosted pill over scenery (D-098, D-102): one glass capsule holding options. The landing's theme and language
 * pickers, the main navigation, „Mod clasă” and Settings are all made of it, so every control in the header is the
 * same material: a dense white frost, a bright hairline, dark text; the chosen option a solid violet chip.
 *
 * - `PillGroup`: the capsule. `label` names the group for screen readers; `lead` is a decorative icon before the
 *   options (the language pill's globe); `as="nav"` makes it a navigation landmark.
 * - `PillButton`: an option. Text, icon, or both; `pressed` marks the chosen one (`aria-pressed`). Icon-only needs
 *   an `aria-label`.
 * - `PillLink`: a navigation option; the current section is the chip (`aria-current="page"`).
 * - `PillSwitch`: an on/off option (`role="switch"`), drawn as a chosen option when on.
 *
 * `size`: `md` is the landing hero's 44 px; `lg` is the app's child-size target (`--tap-min`, 56 px, 72 in classroom
 * mode). Set it on the group; the options inherit it.
 */
export type PillSize = 'md' | 'lg';

export interface PillGroupProps {
  label: string;
  children: ReactNode;
  lead?: IconName;
  as?: 'div' | 'nav';
  size?: PillSize;
  className?: string;
  /** Test ids and the landing's share-image markers (`data-og-hide`). */
  [data: `data-${string}`]: string | undefined;
}

export function PillGroup({ label, children, lead, as = 'div', size = 'md', className, ...rest }: PillGroupProps) {
  const Tag = as;
  return (
    <Tag className={clsx(css.pill, css[size], className)} role={as === 'div' ? 'group' : undefined} aria-label={label} {...rest}>
      {lead && <Icon name={lead} size={22} className={css.lead} />}
      {children}
    </Tag>
  );
}

export interface PillButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon?: IconName;
  pressed?: boolean;
  children?: ReactNode;
}

export const PillButton = forwardRef<HTMLButtonElement, PillButtonProps>(function PillButton(
  { icon, pressed, children, className, type = 'button', ...rest }, ref,
) {
  return (
    <button ref={ref} type={type} className={clsx(css.option, children ? css.text : css.icon, className)} aria-pressed={pressed} {...rest}>
      {icon && <Icon name={icon} size={children ? 18 : 24} />}
      {children}
    </button>
  );
});

export function PillLink({ to, icon, children, className, onClick }: { to: string; icon?: IconName; children: ReactNode; className?: string; onClick?(): void }) {
  return (
    <SectionLink to={to} className={clsx(css.option, css.text, className)} onClick={onClick}>
      {icon && <Icon name={icon} size={18} className={css.linkIcon} />}
      <span>{children}</span>
    </SectionLink>
  );
}

export interface PillSwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onChange'> {
  checked: boolean;
  onChange(next: boolean): void;
  icon?: IconName;
  /** The visible words; with `compact` they become the accessible name only. */
  label: string;
  compact?: boolean;
}

export function PillSwitch({ checked, onChange, icon, label, compact, className, ...rest }: PillSwitchProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={compact ? label : undefined}
      className={clsx(css.option, compact ? css.icon : css.text, className)} onClick={() => onChange(!checked)} {...rest}>
      {icon && <Icon name={icon} size={compact ? 24 : 20} />}
      {!compact && <span>{label}</span>}
    </button>
  );
}
