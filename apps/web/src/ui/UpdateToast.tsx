import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { useToasts } from './toastStore';

/** Where a waiting version may be offered: the library, a game's details and the progress page (doc 04 §C.3). */
const OFFER = /^\/(jocuri(\/[^/]+)?|progres)\/?$/;
let later = false;

/**
 * „Este disponibilă o versiune nouă.” with „Actualizează”: never during play; the flag is kept and the toast
 * appears on return to the library (doc 11 §A.3). „Mai târziu” hides it for the session; the new worker then waits
 * for the next launch.
 */
export function UpdateToast() {
  const { t } = useTranslation('shell');
  const { pathname } = useLocation();
  const available = useOfflineStore((s) => s.updateAvailable);
  const apply = useOfflineStore((s) => s.apply);
  useEffect(() => {
    const toasts = useToasts.getState();
    if (!available || later || !OFFER.test(pathname)) { toasts.dismissId('update'); return; }
    toasts.show({
      id: 'update', tone: 'info', text: t('update.available'), durationMs: null, dismissLabel: t('update.later'),
      action: { label: t('update.apply'), onAction: () => apply?.() },
      onDismiss: () => { later = true; },
    });
  }, [available, pathname, apply, t]);
  return null;
}
