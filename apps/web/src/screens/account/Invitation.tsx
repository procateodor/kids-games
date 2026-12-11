import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { acceptInvitation, AuthError, getInvitation, rejectInvitation, type AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from './failure';
import css from './account.module.css';

/**
 * An invitation into a school (doc 13 Phase 16), opened from its e-mail: accept or decline. The invited address must be
 * the signed-in account's, verified; the library checks both.
 */
export function Invitation() {
  const { t } = useTranslation('account');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get('id') ?? '';
  const signedIn = useSession((s) => !!s.profile);
  const inv = useQuery({ queryKey: ['invitation', id], queryFn: () => getInvitation(id), retry: false, enabled: signedIn && !!id });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [declined, setDeclined] = useState(false);
  if (!signedIn) return <Navigate to={`/cont/autentificare?inapoi=${encodeURIComponent(`/cont/invitatie?id=${id}`)}`} replace />;
  const gone = !id || (inv.error instanceof AuthError && inv.error.failure !== 'network');
  const answer = async (yes: boolean) => {
    setFailure(null);
    try {
      if (yes) { await acceptInvitation(id); navigate(`/scoala/${inv.data?.organizationId ?? ''}`, { replace: true }); }
      else { await rejectInvitation(id); setDeclined(true); }
    } catch (e) { setFailure(failureOf(e)); }
  };
  return (
    <>
      <h1 className={css.title}>{t('invitation.title')}</h1>
      <ErrorBanner failure={inv.error && !gone ? 'network' : failure} />
      {inv.isPending && !!id && <p className={css.note}>{t('classes.loading')}</p>}
      {gone && <StatusBanner tone="info">{t('invitation.gone')}</StatusBanner>}
      {declined && <StatusBanner tone="info">{t('invitation.declined')}</StatusBanner>}
      {inv.data && !declined && (
        <section className={css.section} aria-labelledby="inv-q">
          <h2 id="inv-q" className={css.sectionTitle}>{inv.data.organizationName}</h2>
          <p>{t('invitation.body', { school: inv.data.organizationName, role: t(`school.roles.${inv.data.role === 'admin' ? 'admin' : 'teacher'}`) })}</p>
          <p className={css.note}>{t('invitation.note')}</p>
          <div className={css.row}>
            <Button onClick={() => void answer(true)}>{t('invitation.accept')}</Button>
            <Button variant="quiet" onClick={() => void answer(false)}>{t('invitation.decline')}</Button>
          </div>
        </section>
      )}
      <p><Link className={css.link} to="/cont">{t('home.title')}</Link></p>
    </>
  );
}
