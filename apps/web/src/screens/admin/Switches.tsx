import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FLAG_KEYS, type FeatureFlags } from '@poiana/shared';
import { adminSetSwitches, adminSwitches } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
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
        <table className={css.table}>
          <thead><tr><th scope="col">{t('admin.switches.name')}</th><th scope="col">{t('admin.switches.state')}</th><th scope="col"><span className="visually-hidden">{t('admin.switches.change')}</span></th></tr></thead>
          <tbody>
            {FLAG_KEYS.map((k) => (
              <tr key={k} data-testid={`switch-${k}`} data-on={q.data.flags[k] ? 'true' : 'false'}>
                <th scope="row"><span className={css.code}>{k}</span><div>{t(`admin.switches.about.${k}`)}</div></th>
                <td>{q.data.flags[k] ? t('admin.switches.on') : t('admin.switches.off')}</td>
                <td><Button variant="secondary" onClick={() => setPending({ key: k, to: !q.data.flags[k] })}>{q.data.flags[k] ? t('admin.switches.turnOff') : t('admin.switches.turnOn')}</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Modal open={!!pending} onClose={() => setPending(null)} role="alertdialog" title={t('admin.switches.confirmTitle', { name: pending?.key ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setPending(null)}>{t('classes.cancel')}</Button>
          <Button variant="destructive" onClick={() => void apply()} data-testid="confirm-switch">{pending?.to ? t('admin.switches.turnOn') : t('admin.switches.turnOff')}</Button></>}>
        <p>{pending ? t(`admin.switches.about.${pending.key}`) : ''}</p>
      </Modal>
    </StaffOnly>
  );
}
