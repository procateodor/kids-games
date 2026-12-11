import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';

export function NotFound() {
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  return <ErrorPanel heading art={<CharacterRenderer character="martinel" size={160} mouth="oh" />} message={t('error.notFound')}
    actions={[{ label: t('common:back.games'), onAction: () => navigate('/jocuri'), primary: true }]} />;
}
