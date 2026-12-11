import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../icons/Icon';
import type { AuthFailure } from '@/platform/session/authApi';
import css from './adult.module.css';

/**
 * Doc 22 §7: an API failure shown as a sentence for people, mapped from its code; never the server's own text, a
 * status number or a request id. Announced at once (`role="alert"`).
 */
export function ErrorBanner({ failure }: { failure: AuthFailure | null }) {
  const { t } = useTranslation('account');
  if (!failure) return null;
  return (
    <div role="alert" className={css.banner} data-tone="error" data-testid="error-banner" data-failure={failure}>
      <Icon name="warning" size={24} />
      <span>{t(`errors.${failure}`)}</span>
    </div>
  );
}

/** A confirmation or a piece of news after an action; polite announcement. */
export function StatusBanner({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'info' }) {
  return (
    <div role="status" className={css.banner} data-tone={tone} data-testid="status-banner">
      <Icon name={tone === 'success' ? 'check' : 'info'} size={24} />
      <span>{children}</span>
    </div>
  );
}
