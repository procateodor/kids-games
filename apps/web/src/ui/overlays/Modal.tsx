import type { ReactNode } from 'react';
import { Dialog, Heading, Modal as AriaModal, ModalOverlay } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { IconButton } from '../Button';
import { useAdultScope } from '../adult/AdultScope';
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
 * Blocking dialog on the primitives library: focus contained and returned, background inert (doc 12 §A.4). Paper: its
 * close button is the flat quiet icon button at the tap size (D-105).
 */
export function Modal({ open, onClose, title, size = 'default', dismissible = true, role = 'dialog', children, footer, overline }: ModalProps) {
  return (
    <Surface kind="modal" open={open} onClose={onClose} title={title} dismissible={dismissible} role={role} footer={footer} overline={overline}
      className={clsx(css.modal, size === 'wide' && css.wide)}>
      {children}
    </Surface>
  );
}

/** A sheet's props; the sheet itself is a vaul drawer (overlays/Drawer, D-117). */
export interface SheetProps extends Omit<ModalProps, 'size' | 'role'> { side?: 'auto' | 'right' | 'bottom' }

function Surface({ open, onClose, title, dismissible = true, role, footer, overline, className, children }: Omit<ModalProps, 'size'> & {
  kind: 'modal'; className: string;
}) {
  const { t } = useTranslation();
  // A dialog renders outside the page's tree: one opened in the adult area carries its mark (paper buttons, D-105).
  const adult = useAdultScope();
  return (
    <ModalOverlay isOpen={open} onOpenChange={(o) => { if (!o) onClose(); }} isDismissable={dismissible}
      isKeyboardDismissDisabled={!dismissible} className={css.overlay}>
      <AriaModal className={className} data-adult={adult ? '' : undefined}>
        <Dialog role={role} className={css.dialog}>
          <header className={css.header}>
            <div className={css.heading}>
              {overline && <p className={css.overline}>{overline}</p>}
              <Heading slot="title" className={css.title}>{title}</Heading>
            </div>
            {dismissible && <IconButton icon="close" aria-label={t('dialog.close')} onClick={onClose} />}
          </header>
          <div className={css.body}>{children}</div>
          {footer && <footer className={css.footer}>{footer}</footer>}
        </Dialog>
      </AriaModal>
    </ModalOverlay>
  );
}
export default Modal;
