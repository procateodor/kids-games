import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import css from './RotatePrompt.module.css';

const Q = '(orientation: portrait) and (max-width: 599px)';
const sub = (cb: () => void) => { const m = window.matchMedia?.(Q); m?.addEventListener?.('change', cb); return () => m?.removeEventListener?.('change', cb); };

/** Phone held in portrait on the Play route (doc 04 §5.4). */
export function RotatePrompt() {
  const { t } = useTranslation('shell');
  const portrait = useSyncExternalStore(sub, () => !!window.matchMedia?.(Q).matches, () => false);
  if (!portrait) return null;
  return (
    <div className={css.prompt} role="alert">
      <svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true"><rect x="30" y="14" width="36" height="64" rx="8" fill="none" stroke="currentColor" strokeWidth="5" /><path d="M78 40a28 28 0 0 1-6 26" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /></svg>
      <h1 className={css.title}>{t('rotate.title')}</h1>
      <p className={css.body}>{t('rotate.body')}</p>
    </div>
  );
}
