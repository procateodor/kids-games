import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { deletePack, downloadPack, packStatus, PackError, type PackStatus } from '@/platform/entitlements/offlinePack';
import { Button } from '@/ui/Button';
import { ProgressBar } from '@/ui/Progress';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import css from './components.module.css';

/**
 * „Descarcă pentru offline” (doc 18 §6, doc 22 §7): saves every plus level on this device, so a class can play them
 * without internet while the plan is valid. Shows progress, the saved state with its date, and removal.
 */
export function OfflinePackButton({ format }: { format(at: number): string }) {
  const { t } = useTranslation('account');
  const [status, setStatus] = useState<PackStatus | null>(() => packStatus());
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<PackError['reason'] | null>(null);
  const download = async () => {
    setError(null); setProgress({ done: 0, total: 0 });
    try { setStatus(await downloadPack((done, total) => setProgress({ done, total }))); } catch (e) {
      setError(e instanceof PackError ? e.reason : 'network');
    }
    setProgress(null);
  };
  const remove = async () => { await deletePack(); setStatus(null); };
  return (
    <div className={css.pack} data-testid="offline-pack">
      {status && !progress && <p role="status" data-testid="pack-saved">{t('pack.saved', { n: status.levels, date: format(status.at) })}</p>}
      {progress && <p role="status">{progress.total ? t('pack.progress', { done: progress.done, total: progress.total }) : t('pack.starting')}</p>}
      {progress && progress.total > 0 && <ProgressBar value={progress.done} max={progress.total} label={t('pack.download')} />}
      {error && <ErrorBanner message={t(`pack.errors.${error}`)} />}
      <div className={css.row}>
        <Button variant="secondary" icon="offline-ready" disabled={!!progress} onClick={() => void download()}>
          {t(status ? 'pack.update' : 'pack.download')}
        </Button>
        {status && !progress && <Button variant="quiet" onClick={() => void remove()}>{t('pack.remove')}</Button>}
      </div>
    </div>
  );
}
