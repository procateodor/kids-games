import type { Locale } from '../types';

/** What the friend who helps says that is the same in every game (the tips are in `tips.*.ts`, the causes in kit/again.*). */
export interface FriendWords {
  /** The key that shows how; the words over what it shows; the key back into the play. */
  show: string;
  watch: string;
  yourTurn: string;
  back: string;
  /** In the band, where there is no tip to give: the friend offers. */
  offer: string;
  hide: string;
  /** The way round a level, in two lines on its key, and in one. */
  skip: [string, string];
  skipLine: string;
  /** Another game for a change. */
  other(game: string): string;
  /** A win after losses. */
  proud: string;
}

export const FRIEND_WORDS: Record<Locale, FriendWords> = {
  ro: {
    show: 'Arată-mi',
    watch: 'Uite cum fac eu',
    yourTurn: 'Acum eu!',
    back: 'Înapoi',
    offer: 'Vrei să-ți arăt cum se face?',
    hide: 'Ascunde sfatul',
    skip: ['Sari peste', 'te întorci când vrei'],
    skipLine: 'Sari peste, te întorci când vrei',
    other: (game) => `Joacă puțin ${game}`,
    proud: 'Ai reușit! Țup e mândru de tine.',
  },
  en: {
    show: 'Show me',
    watch: 'See how I do it',
    yourTurn: 'My turn!',
    back: 'Back',
    offer: 'Shall I show you how?',
    hide: 'Hide the tip',
    skip: ['Go round it', 'come back any time'],
    skipLine: 'Go round it, come back any time',
    other: (game) => `Play ${game} for a bit`,
    proud: 'You did it! Țup is proud of you.',
  },
};
