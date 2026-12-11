import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { refreshEntitlements } from '@/platform/entitlements/renew';
import { grants, useEntitlements } from '@/platform/entitlements/store';
import { StatusBanner } from '@/ui/adult/ErrorBanner';
import { SUBSCRIPTION_KEY } from './Plans';
import css from './account.module.css';

const TRIES = 10;
const EVERY_MS = 3000;

/**
 * Back from the provider's checkout (`/planuri/gata`, Phase 18): the payment is confirmed by the provider's event, not
 * by this page, so it asks for the statement a few times until the plan shows. A slow confirmation is not an error.
 */
export function CheckoutReturn() {
  const { t } = useTranslation('account');
  const qc = useQueryClient();
  const plus = useEntitlements((s) => grants(s.data, 'content.plus'));
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (plus || tries >= TRIES) { void qc.invalidateQueries({ queryKey: SUBSCRIPTION_KEY }); return; }
    const id = window.setTimeout(() => { void refreshEntitlements().finally(() => setTries((n) => n + 1)); }, tries === 0 ? 0 : EVERY_MS);
    return () => window.clearTimeout(id);
  }, [plus, tries, qc]);
  return (
    <>
      <h1 className={css.title}>{t('checkoutReturn.title')}</h1>
      <div aria-live="polite" data-testid="checkout-return" data-done={plus ? 'true' : 'false'}>
        {plus ? <StatusBanner>{t('checkoutReturn.done')}</StatusBanner>
          : tries >= TRIES ? <StatusBanner tone="info">{t('checkoutReturn.slow')}</StatusBanner>
            : <p>{t('checkoutReturn.waiting')}</p>}
      </div>
      <ul className={css.links}>
        <li><Link className={css.link} to="/cont/abonament">{t('checkoutReturn.subscription')}</Link></li>
        <li><Link className={css.link} to="/jocuri">{t('checkoutReturn.back')}</Link></li>
      </ul>
    </>
  );
}
