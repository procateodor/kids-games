import { useState } from 'react';

const active = () => (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement ? document.activeElement : null);

/**
 * The element that had focus when a dialog opened, read as it opens (before the dialog moves focus inside), so focus
 * can go back to it on close (D-118): Radix returns focus only to its own trigger, and our dialogs are opened by the
 * app's buttons. `restore` is the dialogs' `onCloseAutoFocus`.
 */
export function useOpener(open: boolean) {
  const [opener, setOpener] = useState<HTMLElement | null>(() => (open ? active() : null));
  const [was, setWas] = useState(open);
  if (open !== was) {
    // adjusting state while rendering, as the prop changes: this runs before the dialog's own focus effects
    setWas(open);
    if (open) setOpener(active());
  }
  const restore = (e: Event) => { if (opener?.isConnected) { e.preventDefault(); opener.focus(); } };
  return restore;
}
