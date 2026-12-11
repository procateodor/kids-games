import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import type { PrivacyRequestView } from '@poiana/shared';
import { cancelDeletionCall, exportDownloadUrl, fetchPrivacyRequests, requestDeletionCall, requestExportCall } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { useMe } from '@/platform/session/useMe';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { DangerZone } from './components/DangerZone';
import { failureOf } from './failure';
import css from './account.module.css';

export const PRIVACY_KEY = ['privacy', 'requests'] as const;

/**
 * „Datele mele” (`/cont/date`, doc 22 §4, Phase 19): the adult's own export, downloaded from here only, and the
 * deletion of the account, with its grace period and a way to cancel it. Nothing to write to anyone.
 */
export function MyData() {
  const { t, i18n } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const me = useMe(signedIn);
  const q = useQuery({ queryKey: PRIVACY_KEY, queryFn: fetchPrivacyRequests, enabled: signedIn, retry: false,
    refetchInterval: (query) => (query.state.data?.requests.some((r) => r.status === 'pending') ? 5000 : false) });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  if (!signedIn) return <Navigate to="/cont/autentificare?inapoi=/cont/date" replace />;
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'long' }).format(new Date(d));
  const kb = (n: number) => new Intl.NumberFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { maximumFractionDigits: 0 }).format(Math.max(1, Math.round(n / 1024)));
  const requests = q.data?.requests ?? [];
  const exports = requests.filter((r) => r.kind === 'export');
  const scheduled = requests.find((r) => r.kind === 'delete' && r.status === 'scheduled');
  const run = async (f: () => Promise<unknown>, done: string) => {
    setFailure(null); setNews(null);
    try { await f(); setNews(done); await q.refetch(); return true; } catch (e) { setFailure(failureOf(e)); return false; }
  };
  const line = (r: PrivacyRequestView) => {
    if (r.status === 'ready' && r.expiresAt) {
      return <>{t('privacy.export.ready', { date: fmt(r.expiresAt) })} <a className={css.link} href={exportDownloadUrl(r.id)} download data-testid="export-download">{t('privacy.export.download', { size: kb(r.size ?? 0) })}</a></>;
    }
    return t(`privacy.export.status.${r.status === 'pending' ? 'pending' : 'gone'}`, { date: fmt(r.createdAt) });
  };
  return (
    <>
      <h1 className={css.title}>{t('privacy.title')}</h1>
      <p className={css.intro}>{t('privacy.intro')}</p>
      <ErrorBanner failure={failure ?? (q.error ? failureOf(q.error) : null)} />
      {news && <StatusBanner>{news}</StatusBanner>}
      {scheduled && (
        <section className={css.section} aria-labelledby="del-scheduled" data-testid="deletion-scheduled">
          <h2 id="del-scheduled" className={css.sectionTitle}>{t('privacy.delete.scheduledTitle')}</h2>
          <p>{t('privacy.delete.scheduled', { date: fmt(scheduled.dueAt!) })}</p>
          <div><Button variant="primary" onClick={() => void run(cancelDeletionCall, t('privacy.delete.cancelled'))} data-testid="cancel-deletion">{t('privacy.delete.cancel')}</Button></div>
        </section>
      )}
      <section className={css.section} aria-labelledby="exp-title">
        <h2 id="exp-title" className={css.sectionTitle}>{t('privacy.export.title')}</h2>
        <p className={css.note}>{t('privacy.export.explain')}</p>
        <div><Button variant="secondary" disabled={exports.some((r) => r.status === 'pending')} onClick={() => void run(requestExportCall, t('privacy.export.asked'))} data-testid="request-export">
          {t('privacy.export.ask')}
        </Button></div>
        {exports.length > 0 && <ul className={css.links} data-testid="export-list">{exports.map((r) => <li key={r.id} data-status={r.status}>{line(r)}</li>)}</ul>}
      </section>
      {!scheduled && me.data && (
        <DangerZone email={me.data.email} onConfirm={(email) => run(() => requestDeletionCall(email), t('privacy.delete.asked'))} />
      )}
      <Link className={css.link} to="/cont">{t('privacy.back')}</Link>
    </>
  );
}
