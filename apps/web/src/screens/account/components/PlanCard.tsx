import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { PRICE_TBD, type BillingInterval, type Plan } from '@poiana/shared';
import { Card } from '@/ui/Card';
import { Icon } from '@/ui/icons/Icon';
import css from './components.module.css';

/** A price as the provider returns it (minor units), formatted for the interface language (doc 19 §4). */
export function formatPrice(amount: number, currency: string, language: string) {
  return new Intl.NumberFormat(language === 'en' ? 'en-GB' : 'ro-RO', { style: 'currency', currency: currency.toUpperCase() }).format(amount / 100);
}

export interface PlanPrice { amount: number | null; currency: string | null; interval: BillingInterval }

/**
 * One plan on `/planuri` (doc 22 §7). It names what the plan opens, never what code checks: the capabilities are
 * described in words. The price comes from the provider; until it exists, „Preț de stabilit”. When a plan can be
 * bought, the total, the renewal period and how to cancel stand before the button (doc 13 Phase 18 §10). A paper Card;
 * the current plan is marked by the violet chip (and a violet frame), the chosen-option look (D-105).
 */
export function PlanCard({ plan, current, price, action }: { plan: Plan; current?: boolean; price?: PlanPrice; action?: ReactNode }) {
  const { t, i18n } = useTranslation('account');
  const amount = price?.amount != null && price.currency ? formatPrice(price.amount, price.currency, i18n.language) : null;
  return (
    <Card as="article" className={css.card} data-current={current ? 'true' : undefined} data-testid={`plan-${plan.id}`} aria-labelledby={`plan-${plan.id}-name`}>
      <h3 id={`plan-${plan.id}-name`} className={css.cardTitle}>{t(`plans.names.${plan.id}`)}</h3>
      {current && <p className={css.current}><Icon name="check" size={16} />{t('plans.current')}</p>}
      <p className={css.cardNote}>{t(plan.licence ? 'plans.forSchool' : 'plans.forAdult')}</p>
      <ul className={css.features}>
        {plan.capabilities.map((c) => <li key={c}>{t(`plans.capabilities.${c}`)}</li>)}
        <li>{t('plans.capabilities.base')}</li>
      </ul>
      {plan.id === 'free' ? <p className={css.price}>{t('plans.free')}</p>
        : plan.licence ? <p className={css.price}>{t('plans.byOffer')}</p>
          : amount && price ? (
            <div className={css.terms} data-testid={`price-${plan.id}`}>
              <p className={css.price}>{t(`plans.per.${price.interval}`, { amount })}</p>
              <p className={css.cardNote}>{t(`plans.renews.${price.interval}`, { amount })}</p>
              <p className={css.cardNote}>{t('plans.howToCancel')}</p>
            </div>
          ) : <p className={css.price}>{plan.price === PRICE_TBD ? t('plans.priceTbd') : plan.price}</p>}
      {plan.proposal && <p className={css.cardNote}>{t('plans.proposal')}</p>}
      {action}
    </Card>
  );
}
