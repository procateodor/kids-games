import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { storageStatus } from '@/platform/storage/safeStorage';
import { showToast } from './toastStore';

let fullShown = false;

/**
 * „Nu mai e loc pe dispozitiv…” (doc 04 §C.3): when a write failed, the toast waits until Play is left, and is shown
 * once; progress stays in memory for the session.
 */
export function StorageNotice() {
  const { t } = useTranslation('shell');
  const { pathname } = useLocation();
  useEffect(() => {
    if (fullShown || !storageStatus.writeFailed || pathname.startsWith('/joaca/')) return;
    fullShown = true;
    showToast({ id: 'storage-full', tone: 'warning', text: t('storage.full') });
  }, [pathname, t]);
  return null;
}
