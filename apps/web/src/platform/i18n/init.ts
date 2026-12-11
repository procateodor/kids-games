import { initReactI18next } from 'react-i18next';
import { createI18n, type I18n, type LazyNamespaces } from '@poiana/i18n';
import type { Locale } from '@poiana/shared';
import { DEV_TOOLS } from '@/platform/devTools';
import { initPseudo, pseudoProcessor } from './pseudo';

let instance: I18n | null = null;

/** The adult area's catalogue, platform build only: the games-only build has no reference to it (doc 15 §3). */
const PLATFORM_NAMESPACES: LazyNamespaces = import.meta.env.VITE_PLATFORM === 'on'
  ? { account: { ro: () => import('@poiana/i18n/locales/ro/platform/account.json'), en: () => import('@poiana/i18n/locales/en/platform/account.json') } }
  : {};

/** The app's one translation instance. Romanian is bundled; the language is never read from the browser (doc 19 §6). */
export async function initI18n(locale: Locale): Promise<I18n> {
  const pseudo = typeof location !== 'undefined' && initPseudo(location.search, DEV_TOOLS);
  instance = pseudo
    ? await createI18n(locale, [initReactI18next, pseudoProcessor], { postProcess: ['pseudo'] }, PLATFORM_NAMESPACES)
    : await createI18n(locale, [initReactI18next], {}, PLATFORM_NAMESPACES);
  document.documentElement.lang = locale;
  document.title = instance.t('common:app.title');
  return instance;
}

export function getI18n(): I18n {
  if (!instance) throw new Error('i18n not initialised');
  return instance;
}

/** Changes the interface language at once, without a reload, and keeps `<html lang>` in step (doc 19 §6.3). */
export async function changeLocale(locale: Locale): Promise<void> {
  await getI18n().changeLanguage(locale);
  document.documentElement.lang = locale;
  document.title = getI18n().t('common:app.title');
}
