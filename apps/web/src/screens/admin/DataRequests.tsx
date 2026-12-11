import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PRIVACY_REQUEST_STATUSES, type PrivacyRequestStatus } from '@poiana/shared';
import { adminPrivacyRequests } from '@/platform/api/client';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { StaffOnly } from './StaffOnly';
import account from '../account/account.module.css';
import css from './admin.module.css';

/**
 * „Cereri privind datele” (doc 22 §10): exports and deletions as they run by themselves. Staff watch them; they do not
 * carry them out, and they never see an export's content.
 */
export function DataRequests() {
  const { t, i18n } = useTranslation('account');
  const [status, setStatus] = useState<PrivacyRequestStatus>('scheduled');
  const q = useQuery({ queryKey: ['admin', 'privacy', status], queryFn: () => adminPrivacyRequests(status), retry: false });
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));
  return (
    <StaffOnly title={t('admin.privacy.title')}>
      <ErrorBanner failure={q.error ? failureOf(q.error) : null} />
      <ChoiceList name="status" columns legend={t('admin.privacy.filter')} value={status} onChange={setStatus}
        choices={PRIVACY_REQUEST_STATUSES.map((s) => ({ value: s, label: t(`admin.privacy.statuses.${s}`) }))} />
      {q.data && (q.data.requests.length ? (
        <table className={css.table}>
          <thead><tr><th scope="col">{t('admin.privacy.kind')}</th><th scope="col">{t('admin.users.name')}</th><th scope="col">{t('admin.privacy.asked')}</th><th scope="col">{t('admin.privacy.due')}</th></tr></thead>
          <tbody>
            {q.data.requests.map((r) => (
              <tr key={r.id} data-testid="admin-privacy-request">
                <td>{t(`admin.privacy.kinds.${r.kind}`)}</td>
                <td>{r.userId ? <Link className={account.link} to={`/admin/utilizatori?id=${encodeURIComponent(r.userId)}`}>{r.userName}</Link> : t('admin.privacy.erased')}</td>
                <td>{fmt(r.createdAt)}</td><td>{r.dueAt ? fmt(r.dueAt) : r.completedAt ? fmt(r.completedAt) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>{t('admin.requests.empty')}</p>)}
    </StaffOnly>
  );
}
