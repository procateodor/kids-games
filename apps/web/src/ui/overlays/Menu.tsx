import type { ReactNode } from 'react';
import { Button as AriaButton, Menu as AriaMenu, MenuItem, MenuTrigger, Popover } from 'react-aria-components';
import { buttonClass, type ButtonVariant } from '../Button';
import { Icon, type IconName } from '../icons/Icon';
import css from './Menu.module.css';

export interface MenuItemSpec { id: string; label: ReactNode; lang?: string; selected?: boolean }

/**
 * Menu button on the primitives library (doc 20 §4.4). The trigger is a paper button (flat, D-105) of the small size,
 * 44 px on the adult pages, the tap size on a child's screen (`[data-shell]`) and in classroom mode; the chosen item is
 * the violet chip.
 */
export function Menu({ label, ariaLabel, icon, items, onAction, variant = 'quiet' }: {
  label: ReactNode; ariaLabel?: string; icon?: IconName; items: MenuItemSpec[]; onAction: (id: string) => void; variant?: ButtonVariant;
}) {
  return (
    <MenuTrigger>
      <AriaButton className={`${buttonClass(variant, 'sm')} ${css.trigger}`} aria-label={ariaLabel}>
        {icon && <Icon name={icon} size={20} />}
        <span className={css.label}>{label}</span>
        <Icon name="chevron-down" size={18} />
      </AriaButton>
      <Popover className={css.popover} placement="bottom end">
        <AriaMenu className={css.menu} onAction={(k) => onAction(String(k))}>
          {items.map((i) => (
            <MenuItem key={i.id} id={i.id} className={css.item} lang={i.lang} data-chosen={i.selected ? '' : undefined}>
              <span>{i.label}</span>
              {i.selected && <Icon name="check" size={18} />}
            </MenuItem>
          ))}
        </AriaMenu>
      </Popover>
    </MenuTrigger>
  );
}
export default Menu;
