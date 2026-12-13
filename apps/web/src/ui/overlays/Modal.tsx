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

export interface SheetProps extends Omit<ModalProps, 'size' | 'role'> { side?: 'auto' | 'right' | 'bottom' }

/**
 * Edge-attached panel: right on wide screens, bottom otherwise when `side` is auto (doc 12 §A.4). A bottom sheet shows a
 * grab handle (decorative: it closes with the close button, Escape or a tap on the scrim).
 */
export function Sheet({ side = 'auto', ...props }: SheetProps) {
  return (
    <Surface kind="sheet" {...props} role="dialog" className={clsx(css.sheet, css[`side-${side}`])}>
      {props.children}
    </Surface>
  );
}

function Surface({ kind, open, onClose, title, dismissible = true, role, footer, overline, className, children }: Omit<ModalProps, 'size'> & {
  kind: 'modal' | 'sheet'; className: string;
}) {
  const { t } = useTranslation();
  // A dialog renders outside the page's tree: one opened in the adult area carries its mark (paper buttons, D-105).
  const adult = useAdultScope();
  return (
    <ModalOverlay isOpen={open} onOpenChange={(o) => { if (!o) onClose(); }} isDismissable={dismissible}
      isKeyboardDismissDisabled={!dismissible} className={clsx(css.overlay, kind === 'sheet' && css.sheetOverlay)}>
      <AriaModal className={className} data-adult={adult ? '' : undefined}>
        <Dialog role={role} className={css.dialog}>
          {kind === 'sheet' && <span className={css.handle} aria-hidden="true" />}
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
