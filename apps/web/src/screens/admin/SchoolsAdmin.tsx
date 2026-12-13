import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { adminSchool, adminSchools } from '@/platform/api/client';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { DataTable } from '@/ui/DataTable';
import { Panel } from '@/ui/Panel';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { RevealEmail } from './RevealEmail';
import { StaffOnly } from './StaffOnly';
import css from './admin.module.css';

/** „Școli” (doc 22 §10): schools by name, their people (addresses masked), classes and licences. */
export function SchoolsAdmin() {
  const { t, i18n } = useTranslation('account');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const query = params.get('q') ?? '';
  const id = params.get('id');
  const list = useQuery({ queryKey: ['admin', 'schools', query], queryFn: () => adminSchools(query), retry: false });
  const detail = useQuery({ queryKey: ['admin', 'school', id], queryFn: () => adminSchool(id!), enabled: !!id, retry: false });
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(d));
  const search = (e: FormEvent) => { e.preventDefault(); setParams(q.trim() ? { q: q.trim() } : {}); };
  const d = detail.data;
  return (
    <StaffOnly title={t('admin.schools.title')}>
      <ErrorBanner failure={list.error ? failureOf(list.error) : detail.error ? failureOf(detail.error) : null} />
      <form className={css.row} onSubmit={search} role="search" aria-label={t('admin.licences.search')}>
        <TextField type="search" label={t('admin.licences.search')} value={q} onChange={setQ} maxLength={120} />
        <Button type="submit" variant="secondary">{t('admin.licences.find')}</Button>
      </form>
      {list.data && (list.data.schools.length ? (
        <DataTable label={t('admin.schools.title')} verticalAlign="top" rows={list.data.schools} rowKey={(s) => s.id} rowProps={() => ({ 'data-testid': 'admin-school' })}
          columns={[
            { id: 'name', header: t('admin.licences.school'), cell: (s) => s.name },
            { id: 'members', header: t('admin.schools.members'), cell: (s) => s.members },
            { id: 'classes', header: t('admin.schools.classes'), cell: (s) => s.classes },
            { id: 'licence', header: t('admin.schools.licence'), cell: (s) => (s.licenceEndsAt ? t('admin.schools.until', { date: fmt(s.licenceEndsAt) }) : '—') },
            { id: 'open', header: t('admin.users.open'), hiddenHeader: true, cell: (s) => (
              <Button variant="quiet" onClick={() => setParams({ ...(query ? { q: query } : {}), id: s.id })}>{t('admin.users.open')}</Button>
            ) },
          ]} />
      ) : <p>{t('admin.licences.noResults')}</p>)}
      {d && (
        <Panel data-testid="admin-school-detail" title={d.name} className={css.detail}>
          <h3>{t('admin.schools.people')}</h3>
          <ul className={css.list}>{d.people.map((p) => <li key={p.userId}>{p.name} ({p.role}) · <RevealEmail masked={p.email} type="user" id={p.userId} /></li>)}</ul>
          <h3>{t('admin.licences.list')}</h3>
          {d.licences.length ? (
            <ul className={css.list}>{d.licences.map((l) => (
              <li key={l.id}>{t('admin.licences.period', { from: fmt(l.startsAt), to: fmt(new Date(new Date(l.endsAt).getTime() - 1).toISOString()) })} · {l.reference}{l.revokedAt ? ` · ${t('admin.licences.revoked')}` : ''}</li>
            ))}</ul>
          ) : <p>{t('admin.licences.empty')}</p>}
        </Panel>
      )}
    </StaffOnly>
  );
}
