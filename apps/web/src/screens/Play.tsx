import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/ui/Button';

/** Placeholder until Phase 4 wires GameHost (doc 13 Phase 3, task 9). */
export function Play() {
  const { gameId, levelId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <main style={{ padding: 32 }} data-testid="play-placeholder">
      <h1 style={{ font: 'var(--type-h1)' }}>{levelId}</h1>
      <Button icon="back" variant="quiet" onClick={() => navigate(`/jocuri/${gameId}`)}>{t('back.levels')}</Button>
    </main>
  );
}
