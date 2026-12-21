import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { ProblemPage } from '@/ui/ProblemPage';

/**
 * Uncaught error in a screen, or an unknown route (doc 04 §C.3), in the library's look (D-176). The error is announced
 * as an event; only the platform build's error reporting listens, for a signed-in adult (platform/errors). Anonymous
 * mode sends nothing.
 */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  useEffect(() => {
    if (!notFound) { console.error(error); window.dispatchEvent(new CustomEvent('poiana:error', { detail: error })); }
  }, [error, notFound]);
  if (notFound) {
    return <ProblemPage pose="think" title={t('error.notFound')} lead={t('error.notFoundLead')}
      actions={[{ label: t('common:back.games'), icon: <ArrowLeft />, onAction: () => navigate('/jocuri/'), primary: true }]} />;
  }
  // after a crash the keys reload the whole page: the app's state may be what broke
  return <ProblemPage pose="surprised" alert title={t('error.crash')} lead={t('error.crashLead')}
    actions={[
      { label: t('error.reload'), icon: <RotateCw />, onAction: () => location.reload(), primary: true },
      { label: t('common:back.games'), icon: <ArrowLeft />, onAction: () => { location.href = `${import.meta.env.BASE_URL}jocuri/`; } },
    ]} />;
}
