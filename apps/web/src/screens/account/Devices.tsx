import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import type { DeviceSummary } from '@poiana/shared';
import { fetchDevices, NetworkError, revokeDevice } from '@/platform/api/client';
import { useSession } from '@/platform/session/sessionStore';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { DeviceList } from '@/ui/adult/DeviceList';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { Modal } from '@/ui/overlays/Modal';
import { failureOf } from './failure';
import css from './account.module.css';

export const DEVICES_KEY = ['devices'] as const;

/** „Dispozitive” (doc 13 Phase 16): the boards paired to this adult's classes; disconnecting one ends its session. */
export function Devices() {
  const { t, i18n } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const list = useQuery({ queryKey: DEVICES_KEY, queryFn: fetchDevices, retry: false, enabled: signedIn });
  const [revoking, setRevoking] = useState<DeviceSummary | null>(null);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));
  const confirm = async () => {
    if (!revoking) return;
    setFailure(null); setNews(null);
    try { await revokeDevice(revoking.id); setNews(t('devices.revoked', { name: revoking.name })); await list.refetch(); } catch (e) { setFailure(failureOf(e)); }
    setRevoking(null);
  };
  return (
    <>
      <h1 className={css.title}>{t('devices.title')}</h1>
      <p className={css.intro}>{t('devices.intro')}</p>
      <ErrorBanner failure={list.error instanceof NetworkError ? 'network' : failure} />
      {news && <StatusBanner>{news}</StatusBanner>}
      <section className={css.section} aria-labelledby="dev-list">
        <h2 id="dev-list" className={css.sectionTitle}>{t('devices.list')}</h2>
        {list.isPending ? <p className={css.note}>{t('classes.loading')}</p> : <DeviceList devices={list.data?.devices ?? []} onRevoke={setRevoking} format={fmt} />}
        <p><Link className={css.link} to="/cont/asociaza">{t('devices.add')}</Link></p>
        <p className={css.note}>{t('devices.howTo')}</p>
      </section>
      <Modal open={!!revoking} onClose={() => setRevoking(null)} role="alertdialog" title={t('devices.revokeTitle', { name: revoking?.name ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setRevoking(null)}>{t('classes.cancel')}</Button><Button variant="destructive" onClick={() => void confirm()}>{t('devices.revoke')}</Button></>}>
        <p>{t('devices.revokeBody')}</p>
      </Modal>
    </>
  );
}
