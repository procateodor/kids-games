import { useTranslation } from 'react-i18next';
import { isLocale, type Locale } from '@poiana/shared';
import { pick, type LocalizedText } from './pick';

/** The interface language, and a picker for content text in it (doc 19 §5). */
export function useLocale(): { locale: Locale; p: (t: LocalizedText) => string } {
  const { i18n } = useTranslation();
  const locale: Locale = isLocale(i18n.language) ? i18n.language : 'ro';
  return { locale, p: (t) => pick(t, locale) };
}
