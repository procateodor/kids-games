import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { fetchSubscription, NetworkError, openPortalCall } from '@/platform/api/client';
import { useSession } from '@/platform/session/sessionStore';
import type { AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { failureOf } from './failure';
import { SUBSCRIPTION_KEY } from './Plans';
import css from './account.module.css';

/**
 * „Abonamentul meu” (doc 22 §3, Phase 18): the plan, its state and dates as our record holds them, and the provider's
 * portal for the card, the invoices and cancelling. Nothing about the card is ever shown or stored here.
 */
export function Subscription() {
  const { t, i18n } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const q = useQuery({ queryKey: SUBSCRIPTION_KEY, queryFn: fetchSubscription, retry: false, enabled: signedIn });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [leaving, setLeaving] = useState(false);
  if (!signedIn) return <Navigate to="/cont/autentificare?inapoi=/cont/abonament" replace />;
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'long' }).format(new Date(d));
  const s = q.data?.subscription;
  const portal = async () => {
    setFailure(null); setLeaving(true);
    try { window.location.assign((await openPortalCall()).url); } catch (e) { setFailure(failureOf(e)); setLeaving(false); }
  };
  return (
    <>
      <h1 className={css.title}>{t('subscription.title')}</h1>
      <ErrorBanner failure={q.error instanceof NetworkError ? 'network' : failure} />
      {q.isPending ? <p className={css.note}>{t('classes.loading')}</p> : !s ? (
        <section className={css.section} aria-labelledby="sub-none">
          <h2 id="sub-none" className={css.sectionTitle}>{t('subscription.none')}</h2>
          <Link className={css.link} to="/planuri">{t('subscription.plansLink')}</Link>
        </section>
      ) : (
        <section className={css.section} aria-labelledby="sub-plan" data-testid="subscription" data-state={s.state}>
          <h2 id="sub-plan" className={css.sectionTitle}>{t('subscription.line', { plan: t(`plans.names.${s.plan}`), interval: t(`subscription.interval.${s.interval}`) })}</h2>
          <p data-testid="subscription-state">{t(`subscription.states.${s.state}`, { date: s.accessUntil ? fmt(s.accessUntil) : '' })}</p>
          {s.state === 'active' && <p className={css.note}>{t('subscription.renews', { date: fmt(s.currentPeriodEnd) })}</p>}
          {s.portal && (
            <div className={css.row}>
              <Button variant="secondary" disabled={leaving} onClick={() => void portal()} data-testid="open-portal">{t('subscription.portal')}</Button>
              <span className={css.note}>{t('subscription.portalNote')}</span>
            </div>
          )}
          <Link className={css.link} to="/planuri">{t('subscription.plansLink')}</Link>
        </section>
      )}
    </>
  );
}
