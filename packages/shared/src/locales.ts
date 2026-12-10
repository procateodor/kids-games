/** Interface and content languages: Romanian is the default, English the second (doc 19). */
export const LOCALES = ['ro', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ro';
export const isLocale = (v: unknown): v is Locale => v === 'ro' || v === 'en';
/** BCP 47 tags used for formatting and for `<html lang>` sub-tags where a region matters. */
export const INTL_TAG: Record<Locale, string> = { ro: 'ro-RO', en: 'en-GB' };
