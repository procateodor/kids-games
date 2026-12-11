import ro from '@poiana/i18n/locales/ro/platform/emails.json' with { type: 'json' };
import en from '@poiana/i18n/locales/en/platform/emails.json' with { type: 'json' };

export type Locale = 'ro' | 'en';
type Catalogue = typeof ro;
const CATALOGUES: Record<Locale, Catalogue> = { ro, en };

/** `t('verify.subject')` in one language, with `{{name}}` placeholders filled. A missing key throws: no silent gaps. */
export function translator(locale: Locale) {
  const cat = CATALOGUES[locale];
  return (key: string, values: Record<string, string | number> = {}): string => {
    const raw = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], cat);
    if (typeof raw !== 'string') throw new Error(`emails: no text for ${locale}:${key}`);
    return raw.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => {
      if (!(name in values)) throw new Error(`emails: ${key} needs {{${name}}}`);
      return String(values[name]);
    });
  };
}
