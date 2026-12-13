import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';

/**
 * Uncaught error in a shell screen, or an unknown route (doc 04 §C.3). The error is announced as an event; only the
 * platform build's error reporting listens, for a signed-in adult (platform/errors). Anonymous mode sends nothing.
 */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  useEffect(() => {
    if (!notFound) { console.error(error); window.dispatchEvent(new CustomEvent('poiana:error', { detail: error })); }
  }, [error, notFound]);
  return (
    <ErrorPanel
      art={<CharacterRenderer character="martinel" size={160} mouth="oh" />}
      message={notFound ? t('error.notFound') : t('error.crash')}
      actions={notFound
        ? [{ label: t('common:back.games'), onAction: () => navigate('/jocuri/'), primary: true }]
        : [{ label: t('error.reload'), onAction: () => location.reload(), primary: true }, { label: t('common:back.games'), onAction: () => { location.href = `${import.meta.env.BASE_URL}jocuri/`; } }]}
    />
  );
}
