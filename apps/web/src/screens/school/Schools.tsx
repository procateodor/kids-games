import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate } from 'react-router';
import { ApiError, fetchOrgs, NetworkError } from '@/platform/api/client';
import { createSchool, type AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { failureOf } from '../account/failure';
import { schoolForm } from '../account/forms';
import css from '../account/account.module.css';

export const ORGS_KEY = ['orgs'] as const;

/** „Școala mea” (doc 13 Phase 16, doc 17 §5): the schools this adult belongs to, and a new one. */
export function Schools() {
  const { t } = useTranslation('account');
  const navigate = useNavigate();
  const signedIn = useSession((s) => !!s.profile);
  const list = useQuery({ queryKey: ORGS_KEY, queryFn: fetchOrgs, retry: false, enabled: signedIn });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [limit, setLimit] = useState(false);
  const form = useForm({ resolver: zodResolver(schoolForm), defaultValues: { name: '' } });
  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  const unverified = list.error instanceof ApiError && list.error.code === 'auth.unverified';
  const orgs = list.data?.orgs ?? [];
  const onCreate = form.handleSubmit(async (v) => {
    setFailure(null); setLimit(false);
    try { const s = await createSchool(v.name); await list.refetch(); navigate(`/scoala/${s.id}`); } catch (e) {
      const f = failureOf(e);
      if (f === 'unknown') setLimit(true); else setFailure(f);
    }
  });
  return (
    <>
      <h1 className={css.title}>{t('school.title')}</h1>
      <p className={css.intro}>{t('school.intro')}</p>
      <ErrorBanner failure={list.error instanceof NetworkError ? 'network' : failure} />
      {unverified ? <StatusBanner tone="info">{t('classes.unverified')}</StatusBanner> : (
        <>
          <section className={css.section} aria-labelledby="sch-list">
            <h2 id="sch-list" className={css.sectionTitle}>{t('school.list')}</h2>
            {list.isPending && <p className={css.note}>{t('classes.loading')}</p>}
            {list.isSuccess && orgs.length === 0 && <p className={css.note}>{t('school.none')}</p>}
            <ul className={css.sessions}>
              {orgs.map((o) => (
                <li key={o.id} className={css.session} data-testid="school-row">
                  <span><strong>{o.name}</strong> · {t(`school.roles.${o.role}`)}</span>
                  <Link className={css.link} to={`/scoala/${o.id}`} aria-label={t('school.openNamed', { name: o.name })}>{t('school.open')}</Link>
                </li>
              ))}
            </ul>
          </section>
          <section className={css.section} aria-labelledby="sch-new">
            <h2 id="sch-new" className={css.sectionTitle}>{t('school.new')}</h2>
            <p className={css.note}>{t('school.newNote')}</p>
            {limit && <p className={css.note} data-testid="school-limit">{t('school.limit')}</p>}
            <form className={css.form} onSubmit={(e) => void onCreate(e)} noValidate>
              <FormTextField control={form.control} name="name" label={t('school.name')} maxLength={80} autoComplete="organization" />
              <div><Button type="submit" disabled={form.formState.isSubmitting}>{t('school.create')}</Button></div>
            </form>
          </section>
        </>
      )}
    </>
  );
}
