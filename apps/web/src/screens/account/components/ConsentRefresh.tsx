import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { acceptConsentCall, fetchConsents } from '@/platform/api/client';
import { useBootstrap } from '@/platform/api/useBootstrap';
import { Button } from '@/ui/Button';
import { ConsentCheckbox } from '@/ui/adult/ConsentCheckbox';
import css from './components.module.css';

type Doc = 'terms' | 'privacy';

/**
 * When the texts in force change (`bootstrap.legal`, doc 21 §4), an adult who accepted an older version is asked
 * again, on the account's first page, before anything else. Children never see it: it lives in the adult area.
 * Nothing is asked while the versions are unset (D-066, D-070).
 */
export function ConsentRefresh() {
  const { t } = useTranslation('account');
  const boot = useBootstrap();
  const consents = useQuery({ queryKey: ['me', 'consents'], queryFn: fetchConsents, retry: false });
  const [ticked, setTicked] = useState<Record<Doc, boolean>>({ terms: false, privacy: false });
  const [error, setError] = useState(false);
  if (!boot.data || !consents.data) return null;
  const inForce: Record<Doc, string | null> = { terms: boot.data.legal.termsVersion, privacy: boot.data.legal.privacyVersion };
  const accepted = Object.fromEntries(consents.data.consents.map((c) => [c.document, c.version])) as Partial<Record<Doc, string>>;
  const stale = (['terms', 'privacy'] as const).filter((d) => inForce[d] && accepted[d] !== inForce[d]);
  if (!stale.length) return null;
  const accept = async () => {
    if (stale.some((d) => !ticked[d])) { setError(true); return; }
    for (const d of stale) await acceptConsentCall(d);
    await consents.refetch();
  };
  return (
    <section className={css.danger} aria-labelledby="consent-refresh" data-testid="consent-refresh">
      <h2 id="consent-refresh">{t('consentRefresh.title')}</h2>
      <p>{t('consentRefresh.body')}</p>
      {stale.map((d) => (
        <ConsentCheckbox key={d} name={`refresh-${d}`} checked={ticked[d]} onChange={(v) => setTicked((s) => ({ ...s, [d]: v }))}
          label={t(d === 'terms' ? 'create.acceptTerms' : 'create.acceptPrivacy')} error={error && !ticked[d] ? t('errors.accept') : undefined} />
      ))}
      <div><Button variant="primary" onClick={() => void accept()}>{t('consentRefresh.accept')}</Button></div>
    </section>
  );
}
