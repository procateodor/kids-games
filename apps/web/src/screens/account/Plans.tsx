import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PLAN_IDS, PLANS, TRIAL } from '@poiana/shared';
import { ApiError } from '@/platform/api/client';
import { useEntitlements, grants } from '@/platform/entitlements/store';
import { refreshEntitlements, startTrial } from '@/platform/entitlements/renew';
import { useDevice } from '@/platform/session/deviceStore';
import { useSession } from '@/platform/session/sessionStore';
import { useMe } from '@/platform/session/useMe';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { PlanCard } from './components/PlanCard';
import { OfflinePackButton } from './components/OfflinePackButton';
import { failureOf } from './failure';
import type { AuthFailure } from '@/platform/session/authApi';
import css from './account.module.css';
import cards from './components/components.module.css';

/**
 * „Planuri” (doc 13 Phase 17 §5.6, doc 22 §3), behind the adult gate: what each plan opens, the plan this account has
 * now, the trial, and the offline pack. The plans and their contents are proposals and the prices are not decided
 * (DECISIONS.md D-084); there is no way to buy until Phase 18.
 */
export function Plans() {
  const { t, i18n } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const paired = useDevice((s) => !!s.device);
  const me = useMe(signedIn);
  const data = useEntitlements((s) => s.data);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const [used, setUsed] = useState(false);
  const fmt = (d: string | number) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));
  // The moment the page opened: the page is reopened, not ticked, when a statement expires.
  const [now] = useState(() => Date.now());
  const plan = data && data.claims.exp > now ? data.claims.plan : 'free';
  const plus = grants(data, 'content.plus', now);
  const trialEnds = data?.trial.endsAt && new Date(data.trial.endsAt).getTime() > now ? data.trial.endsAt : null;

  const onTrial = async () => {
    setFailure(null); setBusy(true);
    try { await startTrial(); setStarted(true); } catch (e) {
      if (e instanceof ApiError && e.code === 'limit.reached') { setUsed(true); void refreshEntitlements(); } else setFailure(failureOf(e));
    }
    setBusy(false);
  };

  return (
    <>
      <h1 className={css.title}>{t('plans.title')}</h1>
      <p className={css.intro}>{t('plans.intro')}</p>
      <ErrorBanner failure={failure} />
      {used && <StatusBanner tone="info">{t('plans.trialUsed')}</StatusBanner>}
      {started && <StatusBanner>{t('plans.trialStarted', { date: trialEnds ? fmt(trialEnds) : '' })}</StatusBanner>}

      {(signedIn || paired) && (
        <section className={css.section} aria-labelledby="plans-now">
          <h2 id="plans-now" className={css.sectionTitle}>{t('plans.now')}</h2>
          <p data-testid="plans-current">{paired && !signedIn ? t('plans.board') : trialEnds ? t('plans.onTrial', { date: fmt(trialEnds) }) : t(`plans.names.${plan}`)}</p>
          {data && <p className={css.note}>{t('plans.validUntil', { date: fmt(data.claims.exp) })}</p>}
        </section>
      )}

      {signedIn && data?.trial.available && !trialEnds && (
        <section className={css.section} aria-labelledby="plans-trial">
          <h2 id="plans-trial" className={css.sectionTitle}>{t('plans.trialTitle')}</h2>
          <p>{t('plans.trialBody', { days: TRIAL.days })}</p>
          {me.data && !me.data.emailVerified ? <p className={css.note}>{t('plans.trialVerify')}</p> : (
            <div><Button variant="secondary" data-testid="start-trial" disabled={busy} onClick={() => void onTrial()}>{t('plans.trialStart', { days: TRIAL.days })}</Button></div>
          )}
        </section>
      )}
      {!signedIn && !paired && (
        <p><Link className={css.link} to="/cont/autentificare?inapoi=/planuri">{t('plans.signIn')}</Link></p>
      )}

      {plus && (
        <section className={css.section} aria-labelledby="plans-pack">
          <h2 id="plans-pack" className={css.sectionTitle}>{t('pack.title')}</h2>
          <p className={css.note}>{t('pack.intro')}</p>
          <OfflinePackButton format={fmt} />
        </section>
      )}

      <section className={css.section} aria-labelledby="plans-list">
        <h2 id="plans-list" className={css.sectionTitle}>{t('plans.list')}</h2>
        <div className={cards.cards}>
          {PLAN_IDS.map((id) => <PlanCard key={id} plan={PLANS[id]} current={(signedIn || paired) && !trialEnds && id === plan} />)}
        </div>
        <p className={css.note}>{t('plans.noPurchase')}</p>
      </section>
    </>
  );
}
