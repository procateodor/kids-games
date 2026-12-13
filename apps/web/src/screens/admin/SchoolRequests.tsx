import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { SCHOOL_REQUEST_STATUSES, type SchoolRequestStatus } from '@poiana/shared';
import { adminRequests, adminSetRequest } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { RevealEmail } from './RevealEmail';
import { StaffOnly } from './StaffOnly';
import css from './admin.module.css';

/** „Cereri de la școli” (doc 22 §10): what schools asked for, by state; from here a licence is created. */
export function SchoolRequests() {
  const { t, i18n } = useTranslation('account');
  const navigate = useNavigate();
  const [status, setStatus] = useState<SchoolRequestStatus>('new');
  const q = useQuery({ queryKey: ['admin', 'requests', status], queryFn: () => adminRequests(status), retry: false });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));
  const move = async (id: string, to: SchoolRequestStatus) => {
    setFailure(null);
    try { await adminSetRequest(id, to); await q.refetch(); } catch (e) { setFailure(failureOf(e)); }
  };
  return (
    <StaffOnly title={t('admin.requests.title')}>
      <ErrorBanner failure={failure ?? (q.error ? failureOf(q.error) : null)} />
      <ChoiceList name="status" columns legend={t('admin.requests.filter')} value={status} onChange={setStatus}
        choices={SCHOOL_REQUEST_STATUSES.map((s) => ({ value: s, label: t(`admin.requests.statuses.${s}`) }))} />
      {q.data && !q.data.requests.length && <p>{t('admin.requests.empty')}</p>}
      <ul className={css.list}>
        {q.data?.requests.map((r) => (
          <Card as="li" key={r.id} className={css.item} data-testid="school-request">
            <h3>{r.school}, {r.city}</h3>
            <p>{r.contactName} ({t(`schoolRequest.roles.${r.role}`)}) · <RevealEmail masked={r.email} type="school_request" id={r.id} /></p>
            <p>{t('admin.requests.teachers', { n: r.teachers })}</p>
            {r.message && <p>{r.message}</p>}
            <p className={css.meta}>{t('admin.requests.received', { date: fmt(r.createdAt) })} · {t(`admin.requests.statuses.${r.status}`)}</p>
            <div className={css.row}>
              {r.status === 'new' && <Button variant="secondary" onClick={() => void move(r.id, 'in_progress')}>{t('admin.requests.take')}</Button>}
              {(r.status === 'new' || r.status === 'in_progress') && (
                <>
                  <Button variant="primary" onClick={() => navigate(`/admin/licente?cerere=${encodeURIComponent(r.id)}&scoala=${encodeURIComponent(r.school)}`)}>{t('admin.requests.licence')}</Button>
                  <Button variant="quiet" onClick={() => void move(r.id, 'declined')}>{t('admin.requests.decline')}</Button>
                </>
              )}
            </div>
          </Card>
        ))}
      </ul>
    </StaffOnly>
  );
}
