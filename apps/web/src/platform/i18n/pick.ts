import type { Locale } from '@poiana/shared';
import { pseudoEnabled, pseudoize } from './pseudo';

export type LocalizedText = Record<Locale, string>;

/** Content text (levels, games) in the interface language; Romanian when the other is missing (doc 19 §5). */
export const pick = (text: LocalizedText, locale: Locale): string => {
  const s = text[locale] || text.ro;
  return pseudoEnabled() ? pseudoize(s) : s;
};
