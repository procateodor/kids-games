import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FLAG_KEYS, type FeatureFlags } from '@poiana/shared';
import { adminSetSwitches, adminSwitches } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { DataTable } from '@/ui/DataTable';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { Modal } from '@/ui/overlays/Modal';
import { failureOf } from '../account/failure';
import { StaffOnly } from './StaffOnly';
import css from './admin.module.css';

/**
 * „Comutatoare” (doc 16 §3.2, doc 22 §10.9): each feature switch, what it does, and a change confirmed in a dialog.
 * Every process reads the change within 30 seconds; the server writes it to the audit log.
 */
export function Switches() {
  const { t } = useTranslation('account');
  const q = useQuery({ queryKey: ['admin', 'switches'], queryFn: adminSwitches, retry: false });
  const [pending, setPending] = useState<{ key: keyof FeatureFlags; to: boolean } | null>(null);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const apply = async () => {
    if (!pending) return;
    setFailure(null); setNews(null);
    try { await adminSetSwitches({ [pending.key]: pending.to }); setNews(t('admin.switches.changed')); await q.refetch(); } catch (e) { setFailure(failureOf(e)); }
    setPending(null);
  };
  return (
    <StaffOnly title={t('admin.switches.title')}>
      <ErrorBanner failure={failure ?? (q.error ? failureOf(q.error) : null)} />
      {news && <StatusBanner>{news}</StatusBanner>}
      {q.data && (
        <DataTable label={t('admin.switches.title')} verticalAlign="top" rows={FLAG_KEYS} rowKey={(k) => k}
          rowProps={(k) => ({ 'data-testid': `switch-${k}`, 'data-on': q.data.flags[k] ? 'true' : 'false' })}
          columns={[
            { id: 'name', header: t('admin.switches.name'), rowHeader: true, cell: (k) => <><span className={css.code}>{k}</span><div>{t(`admin.switches.about.${k}`)}</div></> },
            { id: 'state', header: t('admin.switches.state'), cell: (k) => (q.data.flags[k] ? t('admin.switches.on') : t('admin.switches.off')) },
            { id: 'change', header: t('admin.switches.change'), hiddenHeader: true, cell: (k) => (
              <Button variant="secondary" onClick={() => setPending({ key: k, to: !q.data.flags[k] })}>{q.data.flags[k] ? t('admin.switches.turnOff') : t('admin.switches.turnOn')}</Button>
            ) },
          ]} />
      )}
      <Modal open={!!pending} onClose={() => setPending(null)} role="alertdialog" title={t('admin.switches.confirmTitle', { name: pending?.key ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setPending(null)}>{t('classes.cancel')}</Button>
          <Button variant="destructive" onClick={() => void apply()} data-testid="confirm-switch">{pending?.to ? t('admin.switches.turnOn') : t('admin.switches.turnOff')}</Button></>}>
        <p>{pending ? t(`admin.switches.about.${pending.key}`) : ''}</p>
      </Modal>
    </StaffOnly>
  );
}
