import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToasts } from './toastStore';
import { Button } from './Button';
import { Icon } from './icons/Icon';
import css from './Toast.module.css';

/** One visible toast at a time, the rest queued (doc 12 §A.5). Not rendered while `paused` (the Play route). */
export function ToastHost({ paused = false }: { paused?: boolean }) {
  const { t } = useTranslation();
  const toast = useToasts((s) => s.queue[0]);
  const dismiss = useToasts((s) => s.dismiss);
  const [hover, setHover] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const duration = toast ? (toast.action ? null : toast.durationMs === undefined ? 5000 : toast.durationMs) : null;

  useEffect(() => {
    if (!toast || paused || hover || duration === null) return;
    timer.current = setTimeout(() => dismiss(toast.key), duration);
    return () => clearTimeout(timer.current);
  }, [toast, paused, hover, duration, dismiss]);

  return (
    <div className={css.region} role="status" aria-live="polite">
      {toast && !paused && (
        <div key={toast.key} className={css.toast} data-tone={toast.tone ?? 'neutral'}
          onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
          onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
          <span className={css.text}>{toast.text}</span>
          {toast.action && (
            <Button size="sm" onClick={() => { toast.action!.onAction(); dismiss(toast.key); }}>{toast.action.label}</Button>
          )}
          <button type="button" className={css.close} aria-label={toast.dismissLabel ?? t('toast.dismiss')} onClick={() => { toast.onDismiss?.(); dismiss(toast.key); }}>
            <Icon name="close" size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
