// Plain data, also read by astro.config.mjs for the sitemap's language alternates.
import type { Lang } from './i18n';

/** The site's pages, with the path of each in both languages (doc 22 §9). */
export const PAGES = {
  home: { ro: '/', en: '/en/' },
  games: { ro: '/jocuri/', en: '/en/games/' },
  schools: { ro: '/scoli/', en: '/en/schools/' },
  parents: { ro: '/parinti/', en: '/en/parents/' },
  privacy: { ro: '/confidentialitate/', en: '/en/privacy/' },
  terms: { ro: '/termeni/', en: '/en/terms/' },
} as const satisfies Record<string, Record<Lang, string>>;
