import type { ReactNode } from 'react';
import { Dialog, Heading, Modal as AriaModal, ModalOverlay } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { IconButton } from '../Button';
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
}

/** Blocking dialog on the primitives library: focus contained and returned, background inert (doc 12 §A.4). */
export function Modal({ open, onClose, title, size = 'default', dismissible = true, role = 'dialog', children, footer }: ModalProps) {
  return (
    <Surface kind="modal" open={open} onClose={onClose} title={title} dismissible={dismissible} role={role} footer={footer}
      className={clsx(css.modal, size === 'wide' && css.wide)}>
      {children}
    </Surface>
  );
}

export interface SheetProps extends Omit<ModalProps, 'size' | 'role'> { side?: 'auto' | 'right' | 'bottom' }

/** Edge-attached panel: right on wide screens, bottom otherwise when `side` is auto (doc 12 §A.4). */
export function Sheet({ side = 'auto', ...props }: SheetProps) {
  return (
    <Surface kind="sheet" {...props} role="dialog" className={clsx(css.sheet, css[`side-${side}`])}>
      {props.children}
    </Surface>
  );
}

function Surface({ kind, open, onClose, title, dismissible = true, role, footer, className, children }: Omit<ModalProps, 'size'> & {
  kind: 'modal' | 'sheet'; className: string;
}) {
  const { t } = useTranslation();
  return (
    <ModalOverlay isOpen={open} onOpenChange={(o) => { if (!o) onClose(); }} isDismissable={dismissible}
      isKeyboardDismissDisabled={!dismissible} className={clsx(css.overlay, kind === 'sheet' && css.sheetOverlay)}>
      <AriaModal className={className}>
        <Dialog role={role} className={css.dialog}>
          <header className={css.header}>
            <Heading slot="title" className={css.title}>{title}</Heading>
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
