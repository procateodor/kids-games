import { useTranslation } from 'react-i18next';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { Icon } from './icons/Icon';
import glass from './scenery/glass.module.css';
import css from './OfflineBadge.module.css';

/** Offline status chip in the library header (doc 04 §C.1, doc 11 §A.6): preparing, ready, or nothing. */
export function OfflineBadge() {
  const { t } = useTranslation('shell');
  const state = useOfflineStore((s) => s.state);
  if (state !== 'preparing' && state !== 'ready') return null;
  return (
    <span className={`${glass.glass} ${css.badge}`} data-state={state} data-testid="offline-badge" role="status">
      {state === 'preparing' ? <span className={css.ring} aria-hidden="true" /> : <span className={css.icon} aria-hidden="true"><Icon name="offline-ready" size={18} /></span>}
      {/* Below 1280 px the chip keeps only its icon so the header fits; the words stay for screen readers. */}
      <span className={css.text}>{state === 'ready' ? t('offline.ready') : t('offline.preparing')}</span>
    </span>
  );
}
