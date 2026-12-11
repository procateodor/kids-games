import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminWebhooks } from '@/platform/api/client';
import { ChoiceList } from '@/ui/adult/ChoiceList';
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
        <table className={css.table}>
          <thead><tr><th scope="col">{t('admin.webhooks.received')}</th><th scope="col">{t('admin.webhooks.type')}</th><th scope="col">{t('admin.webhooks.processed')}</th><th scope="col">Id</th></tr></thead>
          <tbody>
            {q.data.events.map((e) => (
              <tr key={e.id} data-testid="webhook-event">
                <td>{fmt(e.receivedAt)}</td><td><span className={css.code}>{e.type}</span></td>
                <td>{e.processedAt ? fmt(e.processedAt) : t('admin.webhooks.notYet')}</td><td><span className={css.code}>{e.id}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>{t('admin.webhooks.empty')}</p>)}
    </StaffOnly>
  );
}
