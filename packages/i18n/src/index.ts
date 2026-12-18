import i18next, { type i18n as I18n, type InitOptions, type Module } from 'i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { DEFAULT_LOCALE, type Locale } from '@poiana/shared';
import roCommon from './locales/ro/common.json';
import roShell from './locales/ro/shell.json';
import roGames from './locales/ro/games.json';
import type roLibrary from './locales/ro/library.json';
import type roDetails from './locales/ro/details.json';
import type roGame from './locales/ro/game.json';
import type roAlbum from './locales/ro/album.json';
import type roTeacher from './locales/ro/teacher.json';

export const NAMESPACES = ['common', 'shell', 'library', 'details', 'game', 'games', 'album', 'teacher'] as const;
export type Namespace = (typeof NAMESPACES)[number];

/**
 * The Romanian catalogues the landing needs are bundled (doc 19 §2): its first paint never waits for one. The others
 * (the screens behind the landing: games, game page, album, progress, play) load with their screen, as every English
 * catalogue does (D-121: the first bundle stays within its budget as the games grow).
 */
export const EAGER_NAMESPACES = ['common', 'shell', 'games'] as const satisfies readonly Namespace[];
export const LAZY_NAMESPACES = ['library', 'details', 'game', 'album', 'teacher'] as const satisfies readonly Namespace[];
export const roResources = { common: roCommon, shell: roShell, games: roGames } as const;
/** Every games catalogue's shape (for typed keys), bundled or not. */
export type RoResources = typeof roResources & {
  library: typeof roLibrary; details: typeof roDetails; game: typeof roGame; album: typeof roAlbum; teacher: typeof roTeacher;
};

/** Loaders of namespaces outside the games' set, per language; the platform build passes `account` (doc 15 §3). */
export type LazyNamespaces = Record<string, Record<Locale, () => Promise<unknown>>>;

/**
 * Creates the one i18next instance. No language detector: the language is never guessed from the
 * browser (doc 19 §6); the caller passes the stored setting, or Romanian on a first run.
 */
/** `extra` is for development tools only (the pseudo-locale's post-processor); it never changes the language rules. */
/** `preload`: the namespaces loaded before the instance is ready (all by default; the app passes the landing's). */
export async function createI18n(locale: Locale = DEFAULT_LOCALE, plugins: Module[] = [], extra: Pick<InitOptions, 'postProcess'> = {}, more: LazyNamespaces = {}, preload: readonly string[] = NAMESPACES): Promise<I18n> {
  const instance = i18next.createInstance();
  // Romanian games namespaces are bundled; English ones load on demand; any other namespace only if the caller gave its
  // loader (the adult area's, in the platform build). The platform catalogues live in locales/*/platform/, outside
  // the pattern below, so the games-only build carries none of them.
  instance.use(resourcesToBackend((lng: string, ns: string) => {
    if (more[ns]) return more[ns][lng as Locale]?.() ?? Promise.resolve({});
    if (lng !== 'ro') return import(`./locales/en/${ns}.json`);
    const bundled = roResources[ns as keyof typeof roResources];
    return bundled ? Promise.resolve(bundled) : import(`./locales/ro/${ns}.json`);
  }));
  for (const p of plugins) instance.use(p);
  await instance.init({
    lng: locale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: ['ro', 'en'],
    ns: [...preload],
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
