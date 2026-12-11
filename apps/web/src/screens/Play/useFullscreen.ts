import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useFullscreenState } from '@/ui/useFullscreenState';
import { showToast } from '@/ui/toastStore';
import { FULLSCREEN_FAILED } from '@/platform/launch';

export type FullscreenStatus = 'on' | 'off' | 'unavailable';

/** The teacher bar's fullscreen control (doc 10 §3.3): hidden where `fullscreenEnabled` is false. */
export function useFullscreen(): { status: FullscreenStatus; toggle(): void } {
  const { on, enabled, toggle } = useFullscreenState();
  return { status: !enabled ? 'unavailable' : on ? 'on' : 'off', toggle };
}

/** Once per session, back in the shell after a refused request: „Ecranul complet nu a pornit…” (doc 04 §10.4). */
export function useFullscreenFailedToast(): void {
  const { t } = useTranslation('shell');
  useEffect(() => {
    if (sessionStorage.getItem(FULLSCREEN_FAILED) !== '1') return;
    sessionStorage.setItem(FULLSCREEN_FAILED, 'shown');
    showToast({ text: t('fullscreenFailed') });
  }, [t]);
}
