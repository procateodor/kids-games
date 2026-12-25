import type { Locale } from '@poiana/shared';
import type { CharacterId } from '@poiana/ui';

/** The friends' names, the same in both languages; a child without a character of their own yet goes by the friend chosen for them. */
export const NAMES = { tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori' } as Record<CharacterId, string>;

export const CINE_PATH = '/cine/';
export const CONT_PATH = '/cont';
/** Where an adult deletes what a child has won, behind the gate (Fresh.tsx). */
export const FRESH_PATH = '/cont/progres';

/** The few words on the children's pages. Nothing here speaks of an account: that starts behind the gate. */
export const WHO_WORDS: Record<Locale, {
  title: string; adults: string; games: string; now: string; key: (name: string) => string;
  offline: string; storage: string; gone: string;
}> = {
  ro: {
    title: 'Cine se joacă?', adults: 'Pentru adulți', games: 'Înapoi la jocuri', now: 'se joacă acum', key: (n) => `Cine se joacă? Acum: ${n}`,
    offline: 'Acum nu e internet, așa că nu putem schimba. Vă puteți juca mai departe aici.',
    storage: 'Dispozitivul nu mai are loc. Rămânem aici, ca să nu se piardă nimic. Cheamă un adult.',
    gone: 'Copilul acesta nu mai este aici. Alege din nou.',
  },
  en: {
    title: 'Who is playing?', adults: 'For adults', games: 'Back to the games', now: 'playing now', key: (n) => `Who is playing? Now: ${n}`,
    offline: 'There is no internet right now, so we cannot change over. You can go on playing here.',
    storage: 'The device has no room left. We stay here, so that nothing is lost. Call a grown-up.',
    gone: 'This child is not here any more. Choose again.',
  },
};
