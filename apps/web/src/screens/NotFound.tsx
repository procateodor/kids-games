import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { SkyCap } from '@/ui/scenery/SkyCap';
import glass from '@/ui/scenery/glass.module.css';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import css from './NotFound.module.css';

/**
 * An address that leads nowhere (D-102): the whole screen is the glade, and on it a frosted plate with Martinel and his
 * map, one sentence and the way back to the games. No red, no code number; the sentence takes focus (ErrorPanel).
 */
export function NotFound() {
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  useDocumentTitle(t('seo.notFound'));
  return (
    <SkyCap variant="details" className={css.full}>
      <div className={`${glass.glass} ${glass.plate} ${css.plate}`}>
        <ErrorPanel heading tone="lost" art={<CharacterRenderer character="martinel" size={160} mouth="oh" />} message={t('error.notFound')}
          actions={[{ label: t('common:back.games'), onAction: () => navigate('/jocuri/'), primary: true }]} />
      </div>
    </SkyCap>
  );
}
