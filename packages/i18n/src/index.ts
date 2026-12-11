import i18next, { type i18n as I18n, type InitOptions, type Module } from 'i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { DEFAULT_LOCALE, type Locale } from '@poiana/shared';
import roCommon from './locales/ro/common.json';
import roShell from './locales/ro/shell.json';
import roLibrary from './locales/ro/library.json';
import roDetails from './locales/ro/details.json';
import roGame from './locales/ro/game.json';
import roGames from './locales/ro/games.json';
import roAlbum from './locales/ro/album.json';
import roTeacher from './locales/ro/teacher.json';

export const NAMESPACES = ['common', 'shell', 'library', 'details', 'game', 'games', 'album', 'teacher'] as const;
export type Namespace = (typeof NAMESPACES)[number];

/** Romanian is bundled (doc 19 §2): the first paint never waits for a catalogue. */
export const roResources = { common: roCommon, shell: roShell, library: roLibrary, details: roDetails, game: roGame, games: roGames, album: roAlbum, teacher: roTeacher } as const;

/** Loaders of namespaces outside the games' set, per language; the platform build passes `account` (doc 15 §3). */
export type LazyNamespaces = Record<string, Record<Locale, () => Promise<unknown>>>;

/**
 * Creates the one i18next instance. No language detector: the language is never guessed from the
 * browser (doc 19 §6); the caller passes the stored setting, or Romanian on a first run.
 */
/** `extra` is for development tools only (the pseudo-locale's post-processor); it never changes the language rules. */
export async function createI18n(locale: Locale = DEFAULT_LOCALE, plugins: Module[] = [], extra: Pick<InitOptions, 'postProcess'> = {}, more: LazyNamespaces = {}): Promise<I18n> {
  const instance = i18next.createInstance();
  // Romanian games namespaces are bundled; English ones load on demand; any other namespace only if the caller gave its
  // loader (the adult area's, in the platform build). The platform catalogues live in locales/*/platform/, outside
  // the pattern below, so the games-only build carries none of them.
  instance.use(resourcesToBackend((lng: string, ns: string) => {
    if (more[ns]) return more[ns][lng as Locale]?.() ?? Promise.resolve({});
    return lng === 'ro' ? Promise.resolve(roResources[ns as keyof typeof roResources] ?? {}) : import(`./locales/en/${ns}.json`);
  }));
  for (const p of plugins) instance.use(p);
  await instance.init({
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: ['ro', 'en'],
    ns: [...NAMESPACES],
    defaultNS: 'common',
    resources: { ro: roResources },
    partialBundledLanguages: true,
    interpolation: { escapeValue: false },
    returnNull: false,
    ...extra,
  });
  return instance;
}

export type { I18n };
