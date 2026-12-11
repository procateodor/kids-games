import { useTranslation } from 'react-i18next';
import { PRICE_TBD, type Plan } from '@poiana/shared';
import css from './components.module.css';

/**
 * One plan on `/planuri` (doc 22 §7). It names what the plan opens, never what code checks: the capabilities are
 * described in words. The price stays „Preț de stabilit” until Phase 18 decides it; there is no button that buys.
 */
export function PlanCard({ plan, current }: { plan: Plan; current?: boolean }) {
  const { t } = useTranslation('account');
  return (
    <article className={css.card} data-current={current ? 'true' : undefined} data-testid={`plan-${plan.id}`} aria-labelledby={`plan-${plan.id}-name`}>
      <h3 id={`plan-${plan.id}-name`} className={css.cardTitle}>{t(`plans.names.${plan.id}`)}</h3>
      {current && <p className={css.current}>{t('plans.current')}</p>}
      <p className={css.cardNote}>{t(plan.licence ? 'plans.forSchool' : 'plans.forAdult')}</p>
      <ul className={css.features}>
        {plan.capabilities.map((c) => <li key={c}>{t(`plans.capabilities.${c}`)}</li>)}
        <li>{t('plans.capabilities.base')}</li>
      </ul>
      <p className={css.price}>{plan.price === PRICE_TBD ? t('plans.priceTbd') : plan.price}</p>
      {plan.proposal && <p className={css.cardNote}>{t('plans.proposal')}</p>}
    </article>
  );
}
