import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { ProblemPage } from '@/ui/ProblemPage';

/**
 * An address that leads nowhere (D-102, in the library's look since D-176): Martinel thinking, one sentence, a line and
 * the way back to the games. No red, no code number; the sentence takes focus.
 */
export function NotFound() {
  const { t } = useTranslation(['shell', 'common']);
  const navigate = useNavigate();
  useDocumentTitle(t('seo.notFound'));
  return <ProblemPage pose="think" title={t('error.notFound')} lead={t('error.notFoundLead')}
    actions={[{ label: t('common:back.games'), icon: <ArrowLeft strokeWidth={3} />, onAction: () => navigate('/jocuri/'), primary: true }]} />;
}
