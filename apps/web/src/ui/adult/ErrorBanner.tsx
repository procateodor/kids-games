import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthFailure } from '@/platform/session/authApi';
import { Banner } from '../Banner';

/**
 * Doc 22 §7: an API failure shown as a sentence for people, mapped from its code; never the server's own text, a
 * status number or a request id. Announced at once (`role="alert"`). `message` shows a sentence of the page's own
 * instead (a wrong pairing code, a missing choice); `as="span"` keeps it inside a line of text.
 */
export function ErrorBanner({ failure, message, as }: { failure?: AuthFailure | null; message?: ReactNode; as?: 'div' | 'span' }) {
  const { t } = useTranslation('account');
  if (!message && !failure) return null;
  return (
    <Banner tone="error" as={as} data-testid="error-banner" data-failure={message ? undefined : failure ?? undefined}>
      {message ?? t(`errors.${failure!}`)}
    </Banner>
  );
}

/** A confirmation or a piece of news after an action; polite announcement. */
export function StatusBanner({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'info' }) {
  return <Banner tone={tone} role="status" data-testid="status-banner">{children}</Banner>;
}
