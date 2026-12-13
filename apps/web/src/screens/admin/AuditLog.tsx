import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { PAGE_SIZE } from '@poiana/shared';
import { adminAudit } from '@/platform/api/client';
import { Button } from '@/ui/Button';
import { DataTable } from '@/ui/DataTable';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { StaffOnly } from './StaffOnly';
import css from './admin.module.css';

/** „Jurnalul de audit” (doc 22 §10): every staff action, newest first, filtered by record when opened from one. */
export function AuditLog() {
  const { t, i18n } = useTranslation('account');
  const [params] = useSearchParams();
  const filter = { targetType: params.get('tip') ?? undefined, targetId: params.get('id') ?? undefined };
  const q = useInfiniteQuery({
    queryKey: ['admin', 'audit', filter], retry: false, initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => adminAudit({ ...filter, ...(pageParam ? { before: pageParam } : {}) }),
    getNextPageParam: (last) => (last.entries.length === PAGE_SIZE ? last.entries.at(-1)!.id : undefined),
  });
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));
  const entries = q.data?.pages.flatMap((p) => p.entries) ?? [];
  return (
    <StaffOnly title={t('admin.audit.title')}>
      <ErrorBanner failure={q.error ? failureOf(q.error) : null} />
      {q.data && (entries.length ? (
        <DataTable label={t('admin.audit.title')} verticalAlign="top" rows={entries} rowKey={(e) => e.id} rowProps={() => ({ 'data-testid': 'audit-entry' })}
          columns={[
            { id: 'at', header: t('admin.audit.at'), cell: (e) => fmt(e.at) },
            { id: 'who', header: t('admin.audit.who'), cell: (e) => e.actorName ?? t('admin.audit.system') },
            { id: 'action', header: t('admin.audit.action'), cell: (e) => <span className={css.code}>{e.action}</span> },
            { id: 'target', header: t('admin.audit.target'), cell: (e) => (
              <><span className={css.code}>{e.targetType}:{e.targetId}</span>{Object.keys(e.detail).length > 0 && <div className={css.code}>{JSON.stringify(e.detail)}</div>}</>
            ) },
          ]} />
      ) : <p>{t('admin.audit.empty')}</p>)}
      {q.hasNextPage && <div><Button variant="secondary" onClick={() => void q.fetchNextPage()}>{t('admin.more')}</Button></div>}
    </StaffOnly>
  );
}
