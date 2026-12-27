import { createElement, useEffect } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { RefreshCw } from 'lucide-react';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { useToasts } from './toastStore';

/** Where it may be said: the library, a game's details and the progress page (doc 04 §C.3). */
const OFFER = /^\/(jocuri(\/[^/]+)?|progres)\/?$/;

/**
 * A newer version needs no press any more: the page moves to it by itself (D-279). What is left to say is that this one is
 * older than the server of the accounts accepts (`update.required`), as a notification card (ui/Toast, D-151): never during
 * play, and again on every return to the library until a newer one has come.
 */
export function UpdateToast() {
  const { t } = useTranslation('shell');
  const { pathname } = useLocation();
  const outdated = useOfflineStore((s) => s.outdated);
  const apply = useOfflineStore((s) => s.apply);
  useEffect(() => {
    const toasts = useToasts.getState();
    if (!outdated || !OFFER.test(pathname)) { toasts.dismissId('update'); return; }
    toasts.show({
      id: 'update', tone: 'info', icon: createElement(RefreshCw, { 'aria-hidden': true }), durationMs: null, dismissLabel: t('update.later'),
      text: t('update.required'),
      action: { label: t('update.apply'), onAction: () => (apply ? apply() : location.reload()) },
    });
  }, [outdated, pathname, apply, t]);
  return null;
}
