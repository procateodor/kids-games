import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { createElement } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { useToasts } from './toastStore';

/** Where a waiting version may be offered: the library, a game's details and the progress page (doc 04 §C.3). */
const OFFER = /^\/(jocuri(\/[^/]+)?|progres)\/?$/;
let later = false;

/**
 * „Este disponibilă o versiune nouă.” with „Actualizează”, as a notification card in the app's own style (ui/Toast,
 * D-151): never during play; the flag is kept and the toast
 * appears on return to the library (doc 11 §A.3). „Mai târziu” hides it for the session; the new worker then waits
 * for the next launch. A build older than the API accepts says so instead (`update.required`).
 */
export function UpdateToast() {
  const { t } = useTranslation('shell');
  const { pathname } = useLocation();
  const available = useOfflineStore((s) => s.updateAvailable);
  const outdated = useOfflineStore((s) => s.outdated);
  const apply = useOfflineStore((s) => s.apply);
  useEffect(() => {
    const toasts = useToasts.getState();
    // An outdated build (platform/version) is offered again on every return to the library, even after „Mai târziu”.
    if (!(available || outdated) || (later && !outdated) || !OFFER.test(pathname)) { toasts.dismissId('update'); return; }
    toasts.show({
      id: 'update', tone: 'info', icon: createElement(RefreshCw, { 'aria-hidden': true }), durationMs: null, dismissLabel: t('update.later'),
      text: t(outdated ? 'update.required' : 'update.available'), detail: outdated ? undefined : t('update.detail'),
      // With no waiting worker yet, a reload fetches the new version through the worker's update check.
      action: { label: t('update.apply'), onAction: () => (apply ? apply() : location.reload()) },
      onDismiss: () => { later = true; },
    });
  }, [available, outdated, pathname, apply, t]);
  return null;
}
