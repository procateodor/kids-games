import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PRIVACY_REQUEST_STATUSES, type PrivacyRequestStatus } from '@poiana/shared';
import { adminPrivacyRequests } from '@/platform/api/client';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { DataTable } from '@/ui/DataTable';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { TextLink } from '@/ui/TextLink';
import { failureOf } from '../account/failure';
import { StaffOnly } from './StaffOnly';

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
        <DataTable label={t('admin.privacy.title')} verticalAlign="top" rows={q.data.requests} rowKey={(r) => r.id}
          rowProps={() => ({ 'data-testid': 'admin-privacy-request' })}
          columns={[
            { id: 'kind', header: t('admin.privacy.kind'), cell: (r) => t(`admin.privacy.kinds.${r.kind}`) },
            { id: 'name', header: t('admin.users.name'), cell: (r) => (r.userId
              ? <TextLink to={`/admin/utilizatori?id=${encodeURIComponent(r.userId)}`}>{r.userName}</TextLink> : t('admin.privacy.erased')) },
            { id: 'asked', header: t('admin.privacy.asked'), cell: (r) => fmt(r.createdAt) },
            { id: 'due', header: t('admin.privacy.due'), cell: (r) => (r.dueAt ? fmt(r.dueAt) : r.completedAt ? fmt(r.completedAt) : '—') },
          ]} />
      ) : <p>{t('admin.requests.empty')}</p>)}
    </StaffOnly>
  );
}
