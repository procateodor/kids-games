import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SCHOOL_ROLES } from '@poiana/shared';
import { ApiError, sendSchoolRequest } from '@/platform/api/client';
import { useSession } from '@/platform/session/sessionStore';
import { useMe } from '@/platform/session/useMe';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { TextField } from '@/ui/forms/TextField';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { TextLink } from '@/ui/TextLink';
import { failureOf } from './failure';
import css from './account.module.css';

type Role = (typeof SCHOOL_ROLES)[number];
type Field = 'school' | 'city' | 'contactName' | 'teachers';

/**
 * „Cere o ofertă pentru școală” (`/planuri/scoala`, doc 22 §3): a school's licence is offered and invoiced by people,
 * so this form only tells them who to write to. The answer goes to the signed-in adult's own address, which is not
 * typed again. Behind the adult gate, for a verified adult.
 */
export function SchoolRequest() {
  const { t } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const me = useMe(signedIn);
  const [v, setV] = useState({ school: '', city: '', contactName: '', teachers: '', message: '' });
  const [role, setRole] = useState<Role>('teacher');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'tooMany'>('idle');

  if (!signedIn) {
    return (<><h1 className={css.title}>{t('schoolRequest.title')}</h1>
      <TextLink to="/cont/autentificare?inapoi=/planuri/scoala">{t('schoolRequest.signIn')}</TextLink></>);
  }
  const set = (k: keyof typeof v) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const teachers = Number(v.teachers);
    const next: Partial<Record<Field, string>> = {};
    for (const k of ['school', 'city', 'contactName'] as const) if (v[k].trim().length < 2) next[k] = t('schoolRequest.required');
    if (!Number.isInteger(teachers) || teachers < 1 || teachers > 500) next.teachers = t('schoolRequest.teachersInvalid');
    setErrors(next);
    if (Object.keys(next).length) return;
    setFailure(null); setState('sending');
    try {
      await sendSchoolRequest({ school: v.school.trim(), city: v.city.trim(), contactName: v.contactName.trim(), role, teachers, message: v.message.trim() });
      setState('sent');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'limit.reached') setState('tooMany');
      else { setFailure(failureOf(err)); setState('idle'); }
    }
  };
  return (
    <>
      <h1 className={css.title}>{t('schoolRequest.title')}</h1>
      <p className={css.intro}>{t('schoolRequest.intro', { email: me.data?.email ?? '' })}</p>
      <ErrorBanner failure={failure} />
      {state === 'sent' ? <StatusBanner>{t('schoolRequest.sent')}</StatusBanner>
        : state === 'tooMany' ? <StatusBanner tone="info">{t('schoolRequest.tooMany')}</StatusBanner>
          : me.data && !me.data.emailVerified ? <p className={css.note}>{t('schoolRequest.verify')}</p> : (
            <Card surface="warm">
              <form className={css.form} onSubmit={(e) => void submit(e)} noValidate aria-label={t('schoolRequest.title')}>
                <TextField label={t('schoolRequest.school')} value={v.school} onChange={set('school')} maxLength={120} error={errors.school} />
                <TextField label={t('schoolRequest.city')} value={v.city} onChange={set('city')} maxLength={80} error={errors.city} />
                <TextField label={t('schoolRequest.contactName')} value={v.contactName} onChange={set('contactName')} maxLength={80} error={errors.contactName} autoComplete="name" />
                <ChoiceList name="role" legend={t('schoolRequest.role')} value={role} onChange={setRole}
                  choices={SCHOOL_ROLES.map((r) => ({ value: r, label: t(`schoolRequest.roles.${r}`) }))} />
                <TextField label={t('schoolRequest.teachers')} value={v.teachers} onChange={set('teachers')} maxLength={3} error={errors.teachers} />
                <TextField label={t('schoolRequest.message')} value={v.message} onChange={set('message')} maxLength={1000} />
                <div><Button type="submit" variant="primary" disabled={state === 'sending'}>{t('schoolRequest.send')}</Button></div>
              </form>
            </Card>
          )}
      <TextLink to="/planuri">{t('subscription.plansLink')}</TextLink>
    </>
  );
}
