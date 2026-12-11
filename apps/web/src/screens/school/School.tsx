import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ApiError, createOrgClass, fetchOrg, NetworkError } from '@/platform/api/client';
import { cancelInvitation, inviteMember, leaveSchool, removeMember, updateMemberRole, type AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { InviteDialog } from '@/ui/adult/InviteDialog';
import { MemberTable } from '@/ui/adult/MemberTable';
import { Modal } from '@/ui/overlays/Modal';
import { failureOf } from '../account/failure';
import { classForm } from '../account/forms';
import css from '../account/account.module.css';

type Member = NonNullable<Awaited<ReturnType<typeof fetchOrg>>>['members'][number];

/**
 * One school (doc 13 Phase 16, doc 17 §5): members and their roles, pending invitations, the school's classes and its
 * licence (none until Phase 17). Owners and admins manage; a teacher sees the classes and colleagues' names only.
 */
export function School() {
  const { t, i18n } = useTranslation('account');
  const { orgId = '' } = useParams();
  const navigate = useNavigate();
  const profile = useSession((s) => s.profile);
  const org = useQuery({ queryKey: ['org', orgId], queryFn: () => fetchOrg(orgId), retry: false, enabled: !!profile });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [leaving, setLeaving] = useState(false);
  const create = useForm({ resolver: zodResolver(classForm), defaultValues: { name: '' } });
  if (!profile) return <Navigate to="/cont/autentificare" replace />;
  if (org.error instanceof ApiError && (org.error.status === 404 || org.error.status === 403)) return <Navigate to="/scoala" replace />;
  const o = org.data;
  const manage = o?.role === 'owner' || o?.role === 'admin';
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setFailure(null); setNews(null);
    try { await fn(); await org.refetch(); setNews(done); return true; } catch (e) { setFailure(failureOf(e)); return false; }
  };
  const onCreate = create.handleSubmit(async (v) => { if (await act(() => createOrgClass(orgId, v.name), t('classes.created', { name: v.name }))) create.reset(); });

  return (
    <>
      <p><Link className={css.link} to="/scoala">{t('school.back')}</Link></p>
      <h1 className={css.title}>{o?.name ?? t('school.title')}</h1>
      {o && <p className={css.intro} data-testid="school-role">{t('school.yourRole', { role: t(`school.roles.${o.role}`) })}</p>}
      <ErrorBanner failure={org.error instanceof NetworkError ? 'network' : failure} />
      {news && <StatusBanner>{news}</StatusBanner>}
      {org.isPending && <p className={css.note}>{t('classes.loading')}</p>}
      {o && (
        <>
          <section className={css.section} aria-labelledby="sch-classes">
            <h2 id="sch-classes" className={css.sectionTitle}>{t('school.classes')}</h2>
            {o.classes.length === 0 ? <p className={css.note}>{t('school.noClasses')}</p> : (
              <ul className={css.sessions}>
                {o.classes.filter((c) => !c.archived).map((c) => (
                  <li key={c.id} className={css.session} data-testid="school-class">
                    <span><strong>{c.name}</strong><br /><span className={css.note}>{t('classes.levels', { count: c.levelsCompleted })}</span></span>
                  </li>
                ))}
              </ul>
            )}
            <p className={css.note}>{t('school.classesNote')} <Link className={css.link} to="/cont/clase">{t('home.classesLink')}</Link></p>
            {manage && (
              <form className={css.form} onSubmit={(e) => void onCreate(e)} noValidate>
                <FormTextField control={create.control} name="name" label={t('school.newClass')} helper={t('classes.nameHelper')} maxLength={30} />
                <div><Button type="submit" variant="secondary" disabled={create.formState.isSubmitting}>{t('classes.create')}</Button></div>
              </form>
            )}
          </section>

          <section className={css.section} aria-labelledby="sch-members">
            <h2 id="sch-members" className={css.sectionTitle}>{t('school.members')}</h2>
            <MemberTable members={o.members} manage={manage} selfId={profile.id}
              onRole={(m, role) => void act(() => updateMemberRole(orgId, m.id, role), t('school.roleChanged', { name: m.name }))}
              onRemove={setRemoving} />
            {manage && <div><Button variant="secondary" onClick={() => setInviting(true)}>{t('school.invite')}</Button></div>}
          </section>

          {manage && (
            <section className={css.section} aria-labelledby="sch-invites">
              <h2 id="sch-invites" className={css.sectionTitle}>{t('school.invitations')}</h2>
              {o.invitations.length === 0 ? <p className={css.note}>{t('school.noInvitations')}</p> : (
                <ul className={css.sessions}>
                  {o.invitations.map((i) => (
                    <li key={i.id} className={css.session} data-testid="invitation-row">
                      <span>{i.email} · {t(`school.roles.${i.role}`)}<br /><span className={css.note}>{t('school.expires', { date: fmt(i.expiresAt) })}</span></span>
                      <Button size="sm" variant="quiet" aria-label={t('school.cancelInviteNamed', { email: i.email })}
                        onClick={() => void act(() => cancelInvitation(i.id), t('school.inviteCancelled'))}>{t('school.cancelInvite')}</Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className={css.section} aria-labelledby="sch-licence">
            <h2 id="sch-licence" className={css.sectionTitle}>{t('school.licence')}</h2>
            <p className={css.note} data-testid="school-licence">{t('school.licenceNone')}</p>
          </section>

          {o.role !== 'owner' && (
            <section className={css.section} aria-labelledby="sch-leave">
              <h2 id="sch-leave" className={css.sectionTitle}>{t('school.leave')}</h2>
              <p className={css.note}>{t('school.leaveNote')}</p>
              <div><Button variant="secondary" onClick={() => setLeaving(true)}>{t('school.leave')}</Button></div>
            </section>
          )}
        </>
      )}
      <InviteDialog open={inviting} onClose={() => setInviting(false)}
        onInvite={(v) => act(() => inviteMember(orgId, v.email, v.role), t('school.invited', { email: v.email }))} />
      <Modal open={!!removing} onClose={() => setRemoving(null)} role="alertdialog" title={t('school.removeTitle', { name: removing?.name ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setRemoving(null)}>{t('classes.cancel')}</Button>
          <Button variant="destructive" onClick={() => { const m = removing; setRemoving(null); if (m) void act(() => removeMember(orgId, m.id), t('school.removed', { name: m.name })); }}>{t('school.remove')}</Button></>}>
        <p>{t('school.removeBody')}</p>
      </Modal>
      <Modal open={leaving} onClose={() => setLeaving(false)} role="alertdialog" title={t('school.leaveTitle', { name: o?.name ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setLeaving(false)}>{t('classes.cancel')}</Button>
          <Button variant="destructive" onClick={() => { setLeaving(false); void leaveSchool(orgId).then(() => navigate('/scoala', { replace: true }), (e: unknown) => setFailure(failureOf(e))); }}>{t('school.leave')}</Button></>}>
        <p>{t('school.leaveBody')}</p>
      </Modal>
    </>
  );
}
