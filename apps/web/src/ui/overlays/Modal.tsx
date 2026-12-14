import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { IconButton } from '../Button';
import { useAdultScope } from '../adult/AdultScope';
import { useOpener } from './useOpener';
import css from './Modal.module.css';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  size?: 'default' | 'wide';
  dismissible?: boolean;
  role?: 'dialog' | 'alertdialog';
  children: ReactNode;
  footer?: ReactNode;
  /** A short label over the title, the landing's overline (D-102): „Setări”, „Pentru profesor”. */
  overline?: string;
}

/**
 * Blocking dialog (doc 12 §A.4) on Radix Dialog (D-118), the primitive under the sheets (vaul), so dialogs and sheets
 * share one stack: a confirmation opened from a sheet sits above it, takes focus and closes without closing the sheet.
 * Focus is contained and goes back to what opened it; the background is hidden from assistive technology and does not
 * scroll. An element with `autoFocus` (an alert's „Renunță”) keeps the first focus. Paper: its close button is the flat
 * quiet icon button at the tap size (D-105).
 */
export function Modal({ open, onClose, title, size = 'default', dismissible = true, role = 'dialog', children, footer, overline }: ModalProps) {
  const { t } = useTranslation();
  // A dialog renders outside the page's tree: one opened in the adult area carries its mark (paper buttons, D-105).
  const adult = useAdultScope();
  const restore = useOpener(open);
  const keep = (e: Event) => { if (!dismissible) e.preventDefault(); };
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={css.overlay}>
          <Dialog.Content className={clsx(css.modal, size === 'wide' && css.wide)} role={role} data-adult={adult ? '' : undefined}
            aria-describedby={undefined} onEscapeKeyDown={keep} onPointerDownOutside={keep} onInteractOutside={keep} onCloseAutoFocus={restore}>
            <div className={css.dialog}>
              <header className={css.header}>
                <div className={css.heading}>
                  {overline && <p className={css.overline}>{overline}</p>}
                  <Dialog.Title className={css.title}>{title}</Dialog.Title>
                </div>
                {dismissible && <IconButton icon="close" aria-label={t('dialog.close')} onClick={onClose} />}
              </header>
              <div className={css.body}>{children}</div>
              {footer && <footer className={css.footer}>{footer}</footer>}
            </div>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** A sheet's props; the sheet itself is a vaul drawer (overlays/Drawer, D-117). */
export interface SheetProps extends Omit<ModalProps, 'size' | 'role'> { side?: 'auto' | 'right' | 'bottom' }

export default Modal;
