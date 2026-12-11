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

/** Any namespace not bundled is loaded on demand (English always, Romanian for lazy namespaces). */
const lazy = resourcesToBackend((lng: string, ns: string) =>
  lng === 'ro' ? Promise.resolve(roResources[ns as keyof typeof roResources] ?? {}) : import(`./locales/en/${ns}.json`),
);

/**
 * Creates the one i18next instance. No language detector: the language is never guessed from the
 * browser (doc 19 §6); the caller passes the stored setting, or Romanian on a first run.
 */
/** `extra` is for development tools only (the pseudo-locale's post-processor); it never changes the language rules. */
export async function createI18n(locale: Locale = DEFAULT_LOCALE, plugins: Module[] = [], extra: Pick<InitOptions, 'postProcess'> = {}): Promise<I18n> {
  const instance = i18next.createInstance();
  instance.use(lazy);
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
