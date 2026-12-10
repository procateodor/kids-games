import { useTranslation } from 'react-i18next';
import type { Locale } from '@poiana/shared';
import { changeLocale } from '@/platform/i18n/init';
import css from './App.module.css';

/** Phase 1 page: proves both font families, Romanian glyphs and the two catalogues. */
export function App() {
  const { t, i18n } = useTranslation();
  const other: Locale = i18n.language === 'en' ? 'ro' : 'en';
  return (
    <main className={css.page}>
      <h1 className={css.title}>{t('app.name')}</h1>
      <p className={css.text}>{t('app.tagline')}</p>
      <p className={css.text}>{t('app.letters')}</p>
      <button type="button" className={css.button} onClick={() => void changeLocale(other)} lang={other}>
        {t(`language.${other}`)}
      </button>
    </main>
  );
}
