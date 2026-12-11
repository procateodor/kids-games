import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import type { LicenceView } from '@poiana/shared';
import { adminChangeLicence, adminCreateLicence, adminLicences, adminOrgs } from '@/platform/api/client';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { ChoiceList } from '@/ui/adult/ChoiceList';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { Modal } from '@/ui/overlays/Modal';
import { failureOf } from '../account/failure';
import { StaffOnly, validDay } from './StaffOnly';
import account from '../account/account.module.css';
import css from './admin.module.css';

/**
 * „Licențe” (doc 18 §8, doc 22 §10): after a school's invoice, staff create its licence; its members get the school
 * plan at their next refresh. A licence can be given a new last day or revoked; each change goes to the audit log.
 */
export function Licences() {
  const { t, i18n } = useTranslation('account');
  const [params] = useSearchParams();
  const list = useQuery({ queryKey: ['admin', 'licences'], queryFn: adminLicences, retry: false });
  const [q, setQ] = useState(params.get('scoala') ?? '');
  const [orgs, setOrgs] = useState<{ id: string; name: string }[] | null>(null);
  const [orgId, setOrgId] = useState('');
  const [form, setForm] = useState({ startsOn: '', endsOn: '', reference: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<LicenceView | null>(null);
  const [ends, setEnds] = useState<Record<string, string>>({});
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(new Date(d).getTime() - 1));

  const search = async () => { setFailure(null); try { setOrgs((await adminOrgs(q.trim())).orgs); } catch (e) { setFailure(failureOf(e)); } };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!orgId) next.org = t('admin.licences.pickSchool');
    if (!validDay(form.startsOn)) next.startsOn = t('admin.invalidDate');
    if (!validDay(form.endsOn)) next.endsOn = t('admin.invalidDate');
    else if (validDay(form.startsOn) && form.endsOn <= form.startsOn) next.endsOn = t('admin.licences.endAfterStart');
    if (!form.reference.trim()) next.reference = t('schoolRequest.required');
    setErrors(next);
    if (Object.keys(next).length) return;
    setFailure(null); setNews(null);
    try {
      const l = await adminCreateLicence({ orgId, ...form, reference: form.reference.trim(), ...(params.get('cerere') ? { requestId: params.get('cerere')! } : {}) });
      setNews(t('admin.licences.created', { school: l.orgName }));
      setForm({ startsOn: '', endsOn: '', reference: '' }); setOrgId(''); setOrgs(null);
      await list.refetch();
    } catch (err) { setFailure(failureOf(err)); }
  };
  const change = async (l: LicenceView, body: { endsOn?: string; revoke?: true }) => {
    setFailure(null); setNews(null);
    try { await adminChangeLicence(l.id, body); setNews(t('admin.licences.changed')); await list.refetch(); } catch (err) { setFailure(failureOf(err)); }
    setRevoking(null);
  };
  return (
    <StaffOnly title={t('admin.licences.title')}>
      <ErrorBanner failure={failure ?? (list.error ? failureOf(list.error) : null)} />
      {news && <StatusBanner>{news}</StatusBanner>}
      <section className={account.section} aria-labelledby="lic-new">
        <h2 id="lic-new" className={account.sectionTitle}>{t('admin.licences.new')}</h2>
        <div className={css.row}>
          <TextField type="search" label={t('admin.licences.search')} value={q} onChange={setQ} maxLength={80} />
          <Button variant="secondary" onClick={() => void search()}>{t('admin.licences.find')}</Button>
        </div>
        {orgs && (orgs.length ? (
          <ChoiceList name="org" legend={t('admin.licences.school')} value={orgId} onChange={setOrgId} choices={orgs.map((o) => ({ value: o.id, label: o.name }))} />
        ) : <p>{t('admin.licences.noResults')}</p>)}
        {errors.org && <p className={css.meta} role="alert">{errors.org}</p>}
        <form className={account.form} onSubmit={(e) => void create(e)} noValidate aria-label={t('admin.licences.new')}>
          <TextField label={t('admin.licences.startsOn')} helper={t('admin.dateHelper')} value={form.startsOn} onChange={(v) => setForm((f) => ({ ...f, startsOn: v }))} maxLength={10} error={errors.startsOn} />
          <TextField label={t('admin.licences.endsOn')} helper={t('admin.dateHelper')} value={form.endsOn} onChange={(v) => setForm((f) => ({ ...f, endsOn: v }))} maxLength={10} error={errors.endsOn} />
          <TextField label={t('admin.licences.reference')} value={form.reference} onChange={(v) => setForm((f) => ({ ...f, reference: v }))} maxLength={80} error={errors.reference} />
          <div><Button type="submit" variant="primary">{t('admin.licences.create')}</Button></div>
        </form>
      </section>
      <section className={account.section} aria-labelledby="lic-list">
        <h2 id="lic-list" className={account.sectionTitle}>{t('admin.licences.list')}</h2>
        {list.data && !list.data.licences.length && <p>{t('admin.licences.empty')}</p>}
        <ul className={css.list}>
          {list.data?.licences.map((l) => (
            <li key={l.id} className={css.item} data-testid="licence">
              <h3>{l.orgName}</h3>
              <p>{t('admin.licences.period', { from: fmt(new Date(new Date(l.startsAt).getTime() + 1).toISOString()), to: fmt(l.endsAt) })} · {l.reference}</p>
              {l.revokedAt ? <p className={css.meta}>{t('admin.licences.revoked')}</p> : (
                <div className={css.row}>
                  <TextField label={t('admin.licences.newEnd')} helper={t('admin.dateHelper')} value={ends[l.id] ?? ''} onChange={(v) => setEnds((o) => ({ ...o, [l.id]: v }))} maxLength={10} />
                  <Button variant="secondary" disabled={!validDay(ends[l.id] ?? '')} onClick={() => void change(l, { endsOn: ends[l.id] })}>{t('admin.save')}</Button>
                  <Button variant="quiet" onClick={() => setRevoking(l)}>{t('admin.licences.revoke')}</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
      <Modal open={!!revoking} onClose={() => setRevoking(null)} role="alertdialog" title={t('admin.licences.revokeTitle', { school: revoking?.orgName ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setRevoking(null)}>{t('classes.cancel')}</Button>
          <Button variant="destructive" onClick={() => revoking && void change(revoking, { revoke: true })}>{t('admin.licences.revoke')}</Button></>}>
        <p>{t('admin.licences.revokeBody')}</p>
      </Modal>
    </StaffOnly>
  );
}
