import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminWebhooks } from '@/platform/api/client';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { DataTable } from '@/ui/DataTable';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { StaffOnly } from './StaffOnly';
import css from './admin.module.css';

/** „Evenimente de plată” (doc 22 §10): the provider's events by id and type, and whether each was processed. Never a payload. */
export function Webhooks() {
  const { t, i18n } = useTranslation('account');
  const [which, setWhich] = useState<'all' | 'unprocessed'>('all');
  const q = useQuery({ queryKey: ['admin', 'webhooks', which], queryFn: () => adminWebhooks(which === 'unprocessed' ? { unprocessed: '1' } : {}), retry: false });
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(d));
  return (
    <StaffOnly title={t('admin.webhooks.title')}>
      <ErrorBanner failure={q.error ? failureOf(q.error) : null} />
      <ChoiceList name="which" columns legend={t('admin.webhooks.filter')} value={which} onChange={setWhich}
        choices={[{ value: 'all', label: t('admin.webhooks.all') }, { value: 'unprocessed', label: t('admin.webhooks.unprocessed') }]} />
      {q.data && (q.data.events.length ? (
        <DataTable label={t('admin.webhooks.title')} verticalAlign="top" rows={q.data.events} rowKey={(e) => e.id} rowProps={() => ({ 'data-testid': 'webhook-event' })}
          columns={[
            { id: 'received', header: t('admin.webhooks.received'), cell: (e) => fmt(e.receivedAt) },
            { id: 'type', header: t('admin.webhooks.type'), cell: (e) => <span className={css.code}>{e.type}</span> },
            { id: 'processed', header: t('admin.webhooks.processed'), cell: (e) => (e.processedAt ? fmt(e.processedAt) : t('admin.webhooks.notYet')) },
            { id: 'id', header: 'Id', cell: (e) => <span className={css.code}>{e.id}</span> },
          ]} />
      ) : <p>{t('admin.webhooks.empty')}</p>)}
    </StaffOnly>
  );
}
