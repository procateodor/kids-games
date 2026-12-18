import type { LocalizedText } from '@/platform/i18n/pick';

/** An age band of the landing's games. */
export type AgeBand = '3-6' | '7-10';

/**
 * The games the landing shows (D-127), as static data: the games themselves are being rebuilt, and until the new ones
 * land the landing keeps showing the same cards, counts and age tabs. Each card and age row leads to the games page.
 */
export interface LandingGame {
  id: string;
  title: LocalizedText;
  tagline: LocalizedText;
  /** Per age band: how many levels, and the subjects they practise (common `subject.*`). */
  byAge: Partial<Record<AgeBand, { levels: number; subjects: string[] }>>;
}

export const LANDING_GAMES: LandingGame[] = [
  {
    id: 'drumul-lui-tup',
    title: { ro: 'Drumul lui Țup', en: 'Țup’s Path' },
    tagline: { ro: 'Sus, jos, stânga, dreapta: du iepurașul la morcov.', en: 'Up, down, left, right: take the bunny to the carrot.' },
    byAge: { '3-6': { levels: 16, subjects: ['orientare-spatiala'] }, '7-10': { levels: 15, subjects: ['orientare-spatiala'] } },
  },
  {
    id: 'balanta-lui-martinel',
    title: { ro: 'Balanța lui Martinel', en: 'Martinel’s Scale' },
    tagline: { ro: 'Pune, ia și potrivește până când balanța stă dreaptă.', en: 'Add, take away and adjust until the scale stays level.' },
    byAge: { '3-6': { levels: 12, subjects: ['numeratie'] }, '7-10': { levels: 18, subjects: ['adunare-egalitate'] } },
  },
  {
    id: 'pietrele-lui-tup',
    title: { ro: 'Pietrele lui Țup', en: 'Țup’s Stepping Stones' },
    tagline: { ro: 'Pune pietrele care lipsesc și ajută-l pe Țup să treacă pârâul.', en: 'Put in the missing stones and help Țup cross the brook.' },
    byAge: { '3-6': { levels: 12, subjects: ['siruri-numerice'] }, '7-10': { levels: 18, subjects: ['siruri-numerice'] } },
  },
  {
    id: 'margelele-lui-martinel',
    title: { ro: 'Mărgelele lui Martinel', en: 'Martinel’s Beads' },
    tagline: { ro: 'Roșu, alb, roșu… Ghicește ce urmează și înșiră mărțișorul.', en: 'Red, white, red… Guess what comes next and string the spring charm.' },
    byAge: { '3-6': { levels: 15, subjects: ['modele-secvente'] }, '7-10': { levels: 15, subjects: ['modele-secvente'] } },
  },
  {
    id: 'cuvintele-ilincai',
    title: { ro: 'Cuvintele Ilincăi', en: 'Ilinca’s Words' },
    tagline: { ro: 'Bate din palme, pune silabele în ordine și ajut-o pe Ilinca să crească.', en: 'Clap the Romanian syllables, put them in order and help Ilinca grow.' },
    byAge: { '3-6': { levels: 12, subjects: ['limba-romana'] }, '7-10': { levels: 18, subjects: ['limba-romana'] } },
  },
  {
    id: 'gradina-ilincai',
    title: { ro: 'Grădina Ilincăi', en: 'Ilinca’s Garden' },
    tagline: { ro: 'Condu-o pe Ilinca prin grădină și mănâncă frunzele în ordine.', en: 'Steer Ilinca through the garden and eat the leaves in order.' },
    byAge: { '3-6': { levels: 11, subjects: ['siruri-numerice'] }, '7-10': { levels: 11, subjects: ['siruri-numerice'] } },
  },
];

export const levelsOf = (g: LandingGame): number => Object.values(g.byAge).reduce((n, a) => n + a.levels, 0);
export const LEVEL_COUNT = LANDING_GAMES.reduce((n, g) => n + levelsOf(g), 0);
