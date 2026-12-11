import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { LOOKUP_KEYS, PAID_PLANS, PLAN_IDS, PLANS, TRIAL, type BillingInterval, type Locale } from '@poiana/shared';
import { ApiError, fetchBillingPlans, fetchSubscription, startCheckoutCall } from '@/platform/api/client';
import { PRE_CONTRACT } from '@/platform/legal/preContract';
import { ChoiceList } from '@/ui/adult/ChoiceList';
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

export const BILLING_PLANS_KEY = ['billing-plans'] as const;
export const SUBSCRIPTION_KEY = ['subscription'] as const;
const LIVE = ['pending', 'active', 'canceling', 'past_due'];

/**
 * „Planuri” (doc 13 Phases 17–18, doc 22 §3), behind the adult gate: what each plan opens, the plan this account has
 * now, the trial, the offline pack, and the prices the provider holds, monthly or yearly. „Abonează-te” leaves for the
 * provider's own checkout page only when the `checkout` switch is on, the adult has a verified address and no
 * subscription, and the pre-contract text exists. Monthly is shown first; nothing is pre-selected to cost more, and
 * there is no countdown or urgency (Phase 18 §11). The plans are proposals (DECISIONS.md D-084, D-089).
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
  const [params] = useSearchParams();
  const [interval, setInterval] = useState<BillingInterval>('month');
  const [leaving, setLeaving] = useState(false);
  const prices = useQuery({ queryKey: BILLING_PLANS_KEY, queryFn: fetchBillingPlans, retry: false });
  const sub = useQuery({ queryKey: SUBSCRIPTION_KEY, queryFn: fetchSubscription, retry: false, enabled: signedIn });
  const live = !!sub.data?.subscription && LIVE.includes(sub.data.subscription.state);
  const preContract = PRE_CONTRACT[(i18n.language === 'en' ? 'en' : 'ro') as Locale];
  const canBuy = signedIn && !!me.data?.emailVerified && !!prices.data?.checkout && !live && !!preContract;
  const priceOf = (plan: string) => prices.data?.prices.find((p) => p.plan === plan && p.interval === interval);
  const onBuy = async (plan: (typeof PAID_PLANS)[number]) => {
    setFailure(null); setLeaving(true);
    try { window.location.assign((await startCheckoutCall(LOOKUP_KEYS[plan][interval])).url); } catch (e) { setFailure(failureOf(e)); setLeaving(false); }
  };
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
      {params.get('anulat') === '1' && <StatusBanner tone="info">{t('plans.canceled')}</StatusBanner>}
      {used && <StatusBanner tone="info">{t('plans.trialUsed')}</StatusBanner>}
      {started && <StatusBanner>{t('plans.trialStarted', { date: trialEnds ? fmt(trialEnds) : '' })}</StatusBanner>}

      {(signedIn || paired) && (
        <section className={css.section} aria-labelledby="plans-now">
          <h2 id="plans-now" className={css.sectionTitle}>{t('plans.now')}</h2>
          <p data-testid="plans-current">{paired && !signedIn ? t('plans.board') : trialEnds ? t('plans.onTrial', { date: fmt(trialEnds) }) : t(`plans.names.${plan}`)}</p>
          {data && <p className={css.note}>{t('plans.validUntil', { date: fmt(data.claims.exp) })}</p>}
          {signedIn && sub.data?.subscription && <Link className={css.link} to="/cont/abonament" data-testid="subscription-link">{t('plans.manage')}</Link>}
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
        <ChoiceList name="interval" columns legend={t('plans.interval')} value={interval} onChange={setInterval}
          choices={[{ value: 'month', label: t('plans.monthly') }, { value: 'year', label: t('plans.yearly') }]} />
        <div className={cards.cards}>
          {PLAN_IDS.map((id) => {
            const p = priceOf(id);
            const buyable = canBuy && (PAID_PLANS as readonly string[]).includes(id) && p?.amount != null;
            return (
              <PlanCard key={id} plan={PLANS[id]} current={(signedIn || paired) && !trialEnds && id === plan}
                price={p ? { amount: p.amount, currency: p.currency, interval } : undefined}
                action={buyable ? (
                  <>
                    <div className={cards.preContract} data-testid="pre-contract">{preContract}</div>
                    <Button variant="primary" data-testid={`buy-${id}`} disabled={leaving} onClick={() => void onBuy(id as (typeof PAID_PLANS)[number])}>{t('plans.buy')}</Button>
                  </>
                ) : undefined} />
            );
          })}
        </div>
        <p className={css.note}>{prices.data?.checkout && preContract ? t('plans.providerNote') : t('plans.noPurchase')}</p>
      </section>

      <section className={css.section} aria-labelledby="plans-school">
        <h2 id="plans-school" className={css.sectionTitle}>{t('plans.schoolTitle')}</h2>
        <p>{t('plans.schoolBody')}</p>
        <Link className={css.link} to="/planuri/scoala" data-testid="school-request-link">{t('plans.schoolLink')}</Link>
      </section>
    </>
  );
}
