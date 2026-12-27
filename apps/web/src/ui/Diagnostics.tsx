import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePerf } from '@/platform/perf/perf';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { BUILD } from '@/platform/version/build';
import css from './SettingsSheet.module.css';

/**
 * The hidden diagnostics panel of doc 11 §D.4, shown in Settings after `?diag=1`: what a teacher can read out or
 * photograph for support. It only reads this device; nothing is sent anywhere. In the platform build it also asks the
 * app's own `/api` for its release (one request, own origin); the `off` build contains no API code at all (doc 15 §3).
 */
const ApiStatus = import.meta.env.VITE_PLATFORM === 'on' ? lazy(() => import('@/platform/api/ApiStatus')) : null;

export function Diagnostics() {
  const { t } = useTranslation('shell');
  const perf = usePerf();
  const offline = useOfflineStore((o) => o.state);
  const [size, setSize] = useState(() => `${window.innerWidth} × ${window.innerHeight}`);
  useEffect(() => {
    const on = () => setSize(`${window.innerWidth} × ${window.innerHeight}`);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const offlineText = offline === 'ready' ? t('offline.readyWords') : offline === 'preparing' ? t('offline.preparing') : offline === 'unavailable' ? t('offline.unavailable') : '—';
  const rows: Array<[string, string, string]> = [
    ['browser', t('diag.browser'), navigator.userAgent],
    ['viewport', t('diag.viewport'), size],
    ['dpr', t('diag.pixelRatio'), String(Math.round(window.devicePixelRatio * 100) / 100)],
    ['fps', t('diag.fps'), perf.sampledFps === null ? t('diag.notMeasured') : String(perf.sampledFps)],
    ['perf', t('diag.perf'), perf.mode === 'low' ? t('diag.perfLow') : t('diag.perfNormal')],
    ['offline', t('diag.offline'), offlineText],
    ['build', t('diag.build'), BUILD],
  ];
  return (
    <section aria-labelledby="set-diag" data-testid="diagnostics">
      <h3 id="set-diag" className={css.heading}>{t('diag.title')}</h3>
      <p className={css.helper}>{t('diag.intro')}</p>
      <dl className={css.diag}>
        {rows.map(([id, label, value]) => (
          <div key={id} data-diag={id}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
        {ApiStatus && <Suspense fallback={null}><ApiStatus /></Suspense>}
      </dl>
    </section>
  );
}
