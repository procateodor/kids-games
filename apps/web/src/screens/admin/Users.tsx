import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { adminEndSessions, adminUser, adminUsers } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { RevealEmail } from './RevealEmail';
import { StaffOnly } from './StaffOnly';
import css from './admin.module.css';

/**
 * „Utilizatori” (doc 22 §10): find an adult by part of their address or name, see what is needed to help them, end
 * their sessions. Addresses are masked; opening a person's record is written to the audit log by the server.
 */
export function Users() {
  const { t, i18n } = useTranslation('account');
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const query = params.get('q') ?? '';
  const id = params.get('id');
  const list = useQuery({ queryKey: ['admin', 'users', query], queryFn: () => adminUsers(query), enabled: query.length >= 2, retry: false });
  const detail = useQuery({ queryKey: ['admin', 'user', id], queryFn: () => adminUser(id!), enabled: !!id, retry: false });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));
  const search = (e: FormEvent) => { e.preventDefault(); if (q.trim().length >= 2) setParams({ q: q.trim() }); };
  const end = async () => {
    setFailure(null); setNews(null);
    try { const r = await adminEndSessions(id!); setNews(t('admin.users.ended', { n: r.ended })); await detail.refetch(); } catch (e) { setFailure(failureOf(e)); }
  };
  const d = detail.data;
  return (
    <StaffOnly title={t('admin.users.title')}>
      <ErrorBanner failure={failure ?? (list.error ? failureOf(list.error) : detail.error ? failureOf(detail.error) : null)} />
      {news && <StatusBanner>{news}</StatusBanner>}
      <form className={css.row} onSubmit={search} role="search" aria-label={t('admin.users.search')}>
        <TextField type="search" label={t('admin.users.search')} helper={t('admin.users.searchHelper')} value={q} onChange={setQ} maxLength={120} />
        <Button type="submit" variant="secondary">{t('admin.licences.find')}</Button>
      </form>
      {list.data && (list.data.users.length ? (
        <table className={css.table}>
          <thead><tr><th scope="col">{t('admin.users.name')}</th><th scope="col">{t('admin.users.email')}</th><th scope="col">{t('admin.users.created')}</th><th scope="col"><span className="visually-hidden">{t('admin.users.open')}</span></th></tr></thead>
          <tbody>
            {list.data.users.map((u) => (
              <tr key={u.id} data-testid="admin-user">
                <td>{u.name}{u.staff ? ` · ${t('admin.users.staff')}` : ''}</td><td>{u.email}</td><td>{fmt(u.createdAt)}</td>
                <td><Button variant="quiet" onClick={() => setParams({ q: query, id: u.id })}>{t('admin.users.open')}</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p>{t('admin.users.none')}</p>)}
      {d && (
        <section className={css.detail} aria-labelledby="user-detail" data-testid="admin-user-detail">
          <h2 id="user-detail">{d.name}</h2>
          <dl>
            <dt>{t('admin.users.email')}</dt><dd><RevealEmail masked={d.email} type="user" id={d.id} /></dd>
            <dt>{t('admin.users.created')}</dt><dd>{fmt(d.createdAt)}</dd>
            <dt>{t('admin.users.verified')}</dt><dd>{d.emailVerified ? t('admin.yes') : t('admin.no')}</dd>
            <dt>{t('admin.users.twoFactor')}</dt><dd>{d.twoFactor ? t('admin.yes') : t('admin.no')}</dd>
            <dt>{t('admin.users.plan')}</dt><dd>{t(`plans.names.${d.plan as 'free'}`)}</dd>
            <dt>{t('admin.users.counts')}</dt><dd>{t('admin.users.countsValue', { classes: d.classes, children: d.children, devices: d.devices, sessions: d.sessions })}</dd>
            <dt>{t('admin.users.schools')}</dt><dd>{d.schools.length ? d.schools.map((s) => `${s.name} (${s.role})`).join(', ') : '—'}</dd>
            <dt>{t('admin.users.privacy')}</dt><dd>{d.privacy.length ? d.privacy.map((p) => `${t(`admin.privacy.kinds.${p.kind}`)}: ${t(`admin.privacy.statuses.${p.status}`)}`).join(', ') : '—'}</dd>
          </dl>
          <div className={css.row}>
            <Button variant="secondary" disabled={!d.sessions} onClick={() => void end()}>{t('admin.users.endSessions')}</Button>
          </div>
        </section>
      )}
    </StaffOnly>
  );
}
