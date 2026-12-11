import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, adminCreateGrant, adminGrants, adminRevokeGrant } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from '../account/failure';
import { RevealEmail } from './RevealEmail';
import { StaffOnly, validDay } from './StaffOnly';
import account from '../account/account.module.css';
import css from './admin.module.css';

/** „Acces acordat manual” (doc 22 §10): a plan for one adult until a day, with a reason kept in the audit log. */
export function Grants() {
  const { t, i18n } = useTranslation('account');
  const list = useQuery({ queryKey: ['admin', 'grants'], queryFn: adminGrants, retry: false });
  const [form, setForm] = useState({ email: '', endsOn: '', reason: '' });
  const [plan, setPlan] = useState<'family' | 'teacher'>('teacher');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(new Date(d).getTime() - 1));
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = t('errors.email');
    if (!validDay(form.endsOn)) next.endsOn = t('admin.invalidDate');
    if (form.reason.trim().length < 3) next.reason = t('schoolRequest.required');
    setErrors(next);
    if (Object.keys(next).length) return;
    setFailure(null); setNews(null);
    try {
      await adminCreateGrant({ email: form.email.trim(), plan, endsOn: form.endsOn, reason: form.reason.trim() });
      setNews(t('admin.grants.created', { email: form.email.trim() })); setForm({ email: '', endsOn: '', reason: '' });
      await list.refetch();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'not_found') setErrors({ email: t('admin.grants.noAccount') });
      else setFailure(failureOf(err));
    }
  };
  const revoke = async (id: string) => {
    setFailure(null);
    try { await adminRevokeGrant(id); await list.refetch(); } catch (err) { setFailure(failureOf(err)); }
  };
  return (
    <StaffOnly title={t('admin.grants.title')}>
      <p className={account.intro}>{t('admin.grants.intro')}</p>
      <ErrorBanner failure={failure ?? (list.error ? failureOf(list.error) : null)} />
      {news && <StatusBanner>{news}</StatusBanner>}
      <form className={`${account.section} ${account.form}`} onSubmit={(e) => void create(e)} noValidate aria-label={t('admin.grants.title')}>
        <TextField type="email" label={t('admin.grants.email')} value={form.email} onChange={set('email')} maxLength={254} error={errors.email} />
        <ChoiceList name="plan" legend={t('admin.grants.plan')} value={plan} onChange={setPlan}
          choices={(['family', 'teacher'] as const).map((p) => ({ value: p, label: t(`plans.names.${p}`) }))} />
        <TextField label={t('admin.grants.endsOn')} helper={t('admin.dateHelper')} value={form.endsOn} onChange={set('endsOn')} maxLength={10} error={errors.endsOn} />
        <TextField label={t('admin.grants.reason')} value={form.reason} onChange={set('reason')} maxLength={200} error={errors.reason} />
        <div><Button type="submit" variant="primary">{t('admin.grants.create')}</Button></div>
      </form>
      <section className={account.section} aria-labelledby="grants-list">
        <h2 id="grants-list" className={account.sectionTitle}>{t('admin.grants.list')}</h2>
        {list.data && !list.data.grants.length && <p>{t('admin.grants.empty')}</p>}
        <ul className={css.list}>
          {list.data?.grants.map((g) => (
            <li key={g.id} className={css.item} data-testid="grant">
              <h3><RevealEmail masked={g.email} type="user" id={g.userId} /> · {t(`plans.names.${g.plan as 'family' | 'teacher'}`)}</h3>
              <p>{g.endsAt ? t('admin.grants.until', { date: fmt(g.endsAt) }) : ''} · {g.note}</p>
              {g.revokedAt ? <p className={css.meta}>{t('admin.grants.revoked')}</p>
                : <div><Button variant="quiet" onClick={() => void revoke(g.id)}>{t('admin.grants.revoke')}</Button></div>}
            </li>
          ))}
        </ul>
      </section>
    </StaffOnly>
  );
}
