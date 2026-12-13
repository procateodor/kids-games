import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { adminReveal } from '@/platform/api/client';
import { Button } from '@/ui/Button';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import css from './admin.module.css';

/** A masked address and, for staff who need it, „Arată adresa”: the server writes the reveal to the audit log first. */
export function RevealEmail({ masked, type, id }: { masked: string; type: 'user' | 'school_request'; id: string | null }) {
  const { t } = useTranslation('account');
  const [shown, setShown] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  if (shown) return <span data-testid="revealed-email">{shown}</span>;
  return (
    <span className={css.reveal}>
      <span data-testid="masked-email">{masked}</span>
      {id && (
        <Button variant="quiet" onClick={() => { setFailed(false); adminReveal(type, id).then((r) => setShown(r.email), () => setFailed(true)); }}>
          {t('admin.reveal')}
        </Button>
      )}
      {failed && <ErrorBanner as="span" failure="unknown" />}
    </span>
  );
}
