import { useTranslation } from 'react-i18next';
import { useLocale } from '@/platform/i18n/useLocale';
import css from './CompetencyText.module.css';

/**
 * A competence's wording (doc 19 §5.5). Romanian: the official text, verbatim, in „…”. English: our gloss, labelled
 * „unofficial translation”, with the official Romanian text one tap away (`lang="ro"`). Never edited, never mixed up.
 */
export function CompetencyText({ text, gloss }: { text: string; gloss: string }) {
  const { t } = useTranslation('common');
  const { locale } = useLocale();
  if (locale === 'ro') return <q lang="ro" className={css.text}>{text}</q>;
  return (
    <div className={css.wrap}>
      <p className={css.gloss}><q>{gloss}</q> <span className={css.label}>({t('curriculum.unofficialGloss')})</span></p>
      <details className={css.official}>
        <summary>{t('curriculum.officialText')}</summary>
        <q lang="ro" className={css.text}>{text}</q>
      </details>
    </div>
  );
}
