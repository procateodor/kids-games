import type { Locale } from '@poiana/shared';
import type { CharacterId } from '@poiana/ui';

/** The friends' names, the same in both languages; a child without a character of their own yet goes by the friend chosen for them. */
export const NAMES = { tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori' } as Record<CharacterId, string>;

export const CINE_PATH = '/cine/';
/** The step for a new child: an address of its own, so the browser's way back leaves it. */
export const NEW_PATH = '/cine/nou/';
export const CONT_PATH = '/cont';
/** Where an adult deletes what a child has won, behind the gate (Fresh.tsx). */
export const FRESH_PATH = '/cont/progres';

/** The few words on the children's pages. Nothing here speaks of an account: that starts behind the gate. */
export const WHO_WORDS: Record<Locale, {
  title: string; adults: string; games: string; now: string; last: string; key: (name: string) => string; here: (name: string) => string;
  offline: string; storage: string; gone: string;
  /** The last place on the page, and the step it leads to (New.tsx). */
  add: string; pick: string; safe: string; begin: string; other: string; first: string; full: string; newer: string; back: string;
  /** Some are in the list already and nobody has played as them. */
  free: (names: readonly string[]) => string;
  /** The card for grown-ups on the first page (Landing/Below.tsx). */
  more: { title: string; text: string; go: string };
}> = {
  ro: {
    title: 'Cine se joacă?', adults: 'Pentru adulți', games: 'Înapoi la jocuri', now: 'se joacă acum', last: 'a jucat ultima dată', key: (n) => `Cine se joacă? Acum: ${n}`, here: (n) => `Aici joacă ${n}`,
    offline: 'Acum nu e internet, așa că nu putem schimba. Vă puteți juca mai departe aici.',
    storage: 'Dispozitivul nu mai are loc. Rămânem aici, ca să nu se piardă nimic. Cheamă un adult.',
    gone: 'Copilul acesta nu mai este aici. Alege din nou.',
    add: 'Copil nou', pick: 'Alege un prieten.', safe: 'Nimic din ce s-a strâns până acum nu se pierde.', begin: 'Hai la joacă!', other: 'Alt copil nou', first: 'Alege întâi un prieten.',
    full: 'Aici încap șase copii.', newer: 'Aplicația are o versiune mai nouă. Cheamă un adult să o închidă și să o deschidă din nou.', back: 'Înapoi',
    free: (n) => (n.length === 1 ? `Cu ${n[0]} nu s-a jucat încă nimeni. Vrei să începi tu?` : 'Cu ei nu s-a jucat încă nimeni. Vrei să începi tu?'),
    more: { title: 'Mai mulți copii pe acest dispozitiv', text: 'Fiecare cu stelele, jocurile și personajul lui. Încap șase.', go: 'Vezi cum' },
  },
  en: {
    title: 'Who is playing?', adults: 'For adults', games: 'Back to the games', now: 'playing now', last: 'played last', key: (n) => `Who is playing? Now: ${n}`, here: (n) => `${n} is playing here`,
    offline: 'There is no internet right now, so we cannot change over. You can go on playing here.',
    storage: 'The device has no room left. We stay here, so that nothing is lost. Call a grown-up.',
    gone: 'This child is not here any more. Choose again.',
    add: 'New child', pick: 'Choose a friend.', safe: 'Nothing won so far is lost.', begin: 'Let’s play!', other: 'Another new child', first: 'Choose a friend first.',
    full: 'There is room for six children here.', newer: 'There is a newer version of the app. Call a grown-up to close it and open it again.', back: 'Back',
    free: (n) => (n.length === 1 ? `Nobody has played as ${n[0]} yet. Would you like to start?` : 'Nobody has played as these friends yet. Would you like to start?'),
    more: { title: 'Several children on this device', text: 'Each with their own stars, games and character. There is room for six.', go: 'See how' },
  },
};
