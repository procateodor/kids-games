import { isRouteErrorResponse, useLocation, useNavigate, useRouteError } from 'react-router';
import { useEffect, useLayoutEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, RotateCw } from 'lucide-react';
import { ProblemPage } from '@/ui/ProblemPage';

/**
 * Uncaught error in a screen, or an unknown route (doc 04 §C.3), in the library's look (D-176). The error is announced
 * as an event; only the platform build's error reporting listens, for a signed-in adult (platform/errors). Anonymous
 * mode sends nothing. Without the internet it says that a page's code could not come, and the page opens by itself once
 * the net is back.
 */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const offline = !notFound && navigator.onLine === false;
  useEffect(() => {
    if (!notFound) { console.error(error); window.dispatchEvent(new CustomEvent('poiana:error', { detail: error })); }
  }, [error, notFound]);
  // (before the page is painted, and with a look at the net as it is now: one that came back in between was never heard of)
  useLayoutEffect(() => {
    if (!offline) return;
    const again = () => location.reload();
    if (navigator.onLine) { again(); return; }
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [offline]);
  const games = { label: t('common:back.games'), icon: <ArrowLeft strokeWidth={3} /> };
  if (notFound) {
    return <ProblemPage pose="think" title={t('error.notFound')} lead={t('error.notFoundLead')}
      actions={[{ ...games, onAction: () => navigate('/jocuri/'), primary: true }]} />;
  }
  if (offline) {
    return <ProblemPage key={pathname} pose="think" alert title={t('error.offline')} lead={t('error.offlineLead')}
      actions={[{ ...games, onAction: () => navigate('/jocuri/'), primary: true }]} />;
  }
  // after a crash the keys reload the whole page: the app's state may be what broke
  return <ProblemPage pose="surprised" alert title={t('error.crash')} lead={t('error.crashLead')}
    actions={[
      { label: t('error.reload'), icon: <RotateCw />, onAction: () => location.reload(), primary: true },
      { ...games, onAction: () => { location.href = `${import.meta.env.BASE_URL}jocuri/`; } },
    ]} />;
}
