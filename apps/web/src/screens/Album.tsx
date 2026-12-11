import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/ui/EmptyState';

/** Sticker album: built in Phase 10 (doc 04 §8.1). */
export function Album() {
  const { t } = useTranslation('shell');
  return <EmptyState text={t('nav.album')} />;
}
