import { useState, useSyncExternalStore } from 'react';
import { Drawer as Vaul } from 'vaul';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { IconButton } from '../Button';
import { useAdultScope } from '../adult/AdultScope';
import type { SheetProps } from './Modal';
import './vaul.css';
import base from './Modal.module.css';
import css from './Drawer.module.css';

export type { SheetProps };

const WIDE = '(min-width: 1024px)';
const subscribe = (cb: () => void) => { const mq = matchMedia(WIDE); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb); };
const useWide = () => useSyncExternalStore(subscribe, () => matchMedia(WIDE).matches, () => true);

/**
 * Edge-attached panel as a vaul drawer (D-117): right on wide screens, bottom otherwise when `side` is auto (doc 12
 * §A.4). A bottom sheet can be dragged shut by its handle or anywhere on its paper; it also closes with the close
 * button, Escape or a tap on the scrim (not when `dismissible` is false). Focus is contained and returned (Radix
 * Dialog, under vaul). Loaded only when a sheet opens (ui/lazy `LazySheet`, the settings sheet).
 */
export function Sheet({ open, onClose, title, dismissible = true, children, footer, overline, side = 'auto' }: SheetProps) {
  const { t } = useTranslation();
  const wide = useWide();
  // A sheet renders outside the page's tree: one opened in the adult area carries its mark (paper buttons, D-105).
  const adult = useAdultScope();
  const direction = side === 'bottom' || (side === 'auto' && !wide) ? 'bottom' : 'right';
  // Focus goes back to what opened the sheet, as with every dialog: Radix returns it only to its own trigger, and our
  // sheets are opened by the app's buttons (the sheet mounts as it opens, so the opener still has focus here).
  // Read on the first render, before Radix moves focus into the sheet (child effects run before ours).
  const [opener] = useState(() => (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null));
  return (
    <Vaul.Root open={open} onOpenChange={(o) => { if (!o) onClose(); }} direction={direction} dismissible={dismissible} repositionInputs={false}
      autoFocus /* focus moves into the sheet and returns on close, as with every dialog (vaul leaves it off by default) */>
      <Vaul.Portal>
        <Vaul.Overlay className={css.overlay} />
        <Vaul.Content className={clsx(css.sheet, css[direction])} data-adult={adult ? '' : undefined} aria-describedby={undefined} data-testid="sheet"
          onCloseAutoFocus={(e) => { if (opener?.isConnected) { e.preventDefault(); opener.focus(); } }}>
          <div className={clsx(base.dialog, css.dialogTop)}>
            {direction === 'bottom' && <span className={clsx(base.handle, css.handle)} aria-hidden="true" />}
            <header className={base.header}>
              <div className={base.heading}>
                {overline && <p className={base.overline}>{overline}</p>}
                <Vaul.Title className={base.title}>{title}</Vaul.Title>
              </div>
              {dismissible && <IconButton icon="close" aria-label={t('dialog.close')} onClick={onClose} />}
            </header>
            <div className={base.body}>{children}</div>
            {footer && <footer className={base.footer}>{footer}</footer>}
          </div>
        </Vaul.Content>
      </Vaul.Portal>
    </Vaul.Root>
  );
}
export default Sheet;
