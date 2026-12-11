import { useTranslation } from 'react-i18next';
import { EmptyState } from '@/ui/EmptyState';

/** Progress report: built in Phase 10 (doc 04 §8.2). */
export function Progress() {
  const { t } = useTranslation('shell');
  return <EmptyState text={t('nav.progress')} />;
}
