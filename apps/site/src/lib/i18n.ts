// The site's strings live in packages/i18n (doc 19 §7), checked for ro/en parity by its catalogue test.
import ro from '@poiana/i18n/locales/ro/site/site.json';
import en from '@poiana/i18n/locales/en/site/site.json';
import { PAGES } from './pages';

export type Lang = 'ro' | 'en';
export type Strings = typeof ro;
export const LANGS: readonly Lang[] = ['ro', 'en'];

const CATALOGUES: Record<Lang, Strings> = { ro, en };
export const strings = (lang: Lang): Strings => CATALOGUES[lang];

export { PAGES };
export type PageId = keyof typeof PAGES;

export const other = (lang: Lang): Lang => (lang === 'ro' ? 'en' : 'ro');

/** Where the app is served. Unset until the domains are decided (DECISIONS D-094). */
export const APP_URL = (import.meta.env.PUBLIC_APP_URL as string | undefined) ?? '/app/';

/** The app's address. Romanian is its default; it never guesses the language, so an English visitor
 * switches it once in the app's settings. */
export const appLink = (): string => APP_URL;
