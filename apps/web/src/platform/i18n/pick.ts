import type { Locale } from '@poiana/shared';

export type LocalizedText = Record<Locale, string>;

/** Content text (levels, games) in the interface language; Romanian when the other is missing (doc 19 §5). */
export const pick = (text: LocalizedText, locale: Locale): string => text[locale] || text.ro;
