import { QueryClientProvider } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { queryClient } from './queryClient';
import { useBootstrap } from './useBootstrap';

function Row() {
  const { t } = useTranslation('shell');
  const q = useBootstrap();
  const value = q.isPending ? '…' : q.isError ? t('diag.apiDown') : t('diag.apiUp', { release: q.data.release });
  return <div><dt>{t('diag.api')}</dt><dd data-testid="diag-api">{value}</dd></div>;
}

/** The API row of the diagnostics block (`?diag=1`, an adult tool): the platform build's proof that `/api` answers. */
export default function ApiStatus() {
  return <QueryClientProvider client={queryClient}><Row /></QueryClientProvider>;
}
