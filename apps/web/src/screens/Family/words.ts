import type { Locale } from '@poiana/shared';
import type { CharacterId } from '@poiana/ui';

/** The friends' names, the same in both languages; a child without a character of their own yet goes by the friend chosen for them. */
export const NAMES = { tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori' } as Record<CharacterId, string>;

export const CINE_PATH = '/cine/';
export const CONT_PATH = '/cont';

/** The few words on the children's pages. Nothing here speaks of an account: that starts behind the gate. */
export const WHO_WORDS: Record<Locale, {
  title: string; adults: string; games: string; now: string; key: (name: string) => string;
  offline: string; storage: string; gone: string;
  /** „Șterge progresul” in the settings, where several children play: only this one's goes. */
  reset: { title: string; body: string };
}> = {
  ro: {
    title: 'Cine se joacă?', adults: 'Pentru adulți', games: 'Înapoi la jocuri', now: 'se joacă acum', key: (n) => `Cine se joacă? Acum: ${n}`,
    offline: 'Acum nu e internet, așa că nu putem schimba. Vă puteți juca mai departe aici.',
    storage: 'Dispozitivul nu mai are loc. Cheamă un adult.',
    gone: 'Copilul acesta nu mai este aici. Alege din nou.',
    reset: { title: 'Ștergeți ce a strâns copilul care se joacă acum?', body: 'Se pierd nivelurile, stelele, pietrele prețioase și tot ce a strâns în taberele jocurilor. Ceilalți copii nu pierd nimic. Ștergerea nu poate fi anulată.' },
  },
  en: {
    title: 'Who is playing?', adults: 'For adults', games: 'Back to the games', now: 'playing now', key: (n) => `Who is playing? Now: ${n}`,
    offline: 'There is no internet right now, so we cannot change over. You can go on playing here.',
    storage: 'The device has no room left. Call a grown-up.',
    gone: 'This child is not here any more. Choose again.',
    reset: { title: 'Delete what the child playing now has won?', body: 'The levels, the stars, the gems and everything gathered in the games’ camps are lost. The other children lose nothing. This cannot be undone.' },
  },
};
