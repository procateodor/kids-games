import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useSearchParams } from 'react-router';
import { ApiError, approvePairing, fetchClasses, fetchChildren } from '@/platform/api/client';
import { useSession } from '@/platform/session/sessionStore';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { CLASSES_KEY } from './Classes';
import { DEVICES_KEY } from './Devices';
import { failureOf } from './failure';
import { pairForm } from './forms';
import css from './account.module.css';

/**
 * Approving a board on the adult's phone (doc 13 Phase 16): the code from the board (or its QR code), the class or
 * child profile it plays for, and a name to recognise it by in „Dispozitive”.
 */
export function Pair() {
  const { t } = useTranslation('account');
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const signedIn = useSession((s) => !!s.profile);
  const classes = useQuery({ queryKey: CLASSES_KEY, queryFn: fetchClasses, retry: false, enabled: signedIn });
  const children = useQuery({ queryKey: ['children'], queryFn: fetchChildren, retry: false, enabled: signedIn });
  const [target, setTarget] = useState<string | null>(null);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [problem, setProblem] = useState<'code' | 'target' | null>(null);
  const [paired, setPaired] = useState<{ name: string; className: string } | null>(null);
  const form = useForm({ resolver: zodResolver(pairForm), defaultValues: { code: (params.get('cod') ?? '').toUpperCase().slice(0, 6), name: '' } });

  if (!signedIn) return <Navigate to={`/cont/autentificare`} replace />;
  const unverified = classes.error instanceof ApiError && classes.error.code === 'auth.unverified';
  const targets = [
    ...(classes.data?.classes ?? []).filter((c) => !c.archived).map((c) => ({ value: c.id, label: c.name, detail: c.org ? t('classes.ofSchool', { school: c.org.name }) : undefined })),
    ...(children.data?.children ?? []).map((c) => ({ value: c.id, label: c.nickname, detail: t('pair.childProfile') })),
  ];

  const onSubmit = form.handleSubmit(async (v) => {
    setFailure(null); setProblem(null);
    if (!target) { setProblem('target'); return; }
    try {
      const d = await approvePairing({ code: v.code, classId: target, name: v.name });
      setPaired({ name: d.name, className: d.className });
      form.reset({ code: '', name: '' });
      void qc.invalidateQueries({ queryKey: DEVICES_KEY });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setProblem('code');
      else setFailure(failureOf(e));
    }
  });

  return (
    <>
      <h1 className={css.title}>{t('pair.title')}</h1>
      <p className={css.intro}>{t('pair.intro')}</p>
      <ErrorBanner failure={failure} />
      {paired && <StatusBanner>{t('pair.done', { name: paired.name, className: paired.className })}</StatusBanner>}
      {problem && <div role="alert" className={css.problem}>{t(problem === 'code' ? 'pair.badCode' : 'pair.noTarget')}</div>}
      {unverified ? <StatusBanner tone="info">{t('classes.unverified')}</StatusBanner> : (
        <form className={css.form} onSubmit={(e) => void onSubmit(e)} noValidate>
          <FormTextField control={form.control} name="code" label={t('pair.code')} helper={t('pair.codeHelper')} maxLength={7} autoComplete="off" />
          {classes.isSuccess && targets.length === 0
            ? <p className={css.note}>{t('pair.noClasses')} <Link className={css.link} to="/cont/clase">{t('home.classesLink')}</Link></p>
            : <ChoiceList legend={t('pair.target')} value={target} onChange={setTarget} choices={targets} />}
          <FormTextField control={form.control} name="name" label={t('pair.deviceName')} helper={t('pair.deviceNameHelper')} maxLength={40} autoComplete="off" />
          <div><Button type="submit" disabled={form.formState.isSubmitting}>{t('pair.approve')}</Button></div>
        </form>
      )}
      <p><Link className={css.link} to="/cont/dispozitive">{t('devices.title')}</Link></p>
    </>
  );
}
