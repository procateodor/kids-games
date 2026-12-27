import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Difficulty, GoalKind, Locale, LostCause } from './engine/types';

/**
 * The Tower's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts, D-143):
 * `STRINGS[locale]` holds both. Plain data and small functions.
 */
export interface StackStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: Record<GoalKind, (n: number) => string>;
  goalShort: Record<GoalKind, string>;
  /** `leans`: whether this tower can lean too far (the balance counts). */
  slipsAllowed: (n: number, leans: boolean) => string;
  starScore: (score: number) => string;
  starStreak: (n: number) => string;
  starSlips: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  tries: string;
  floor: (n: number) => string;
  floorReached: (n: number) => string;
  perfect: string;
  perfectRow: (n: number) => string;
  grew: string;
  starWon: string;
  giftOpened: string;
  /** The horseshoe won: so many planks are drawn to the middle; and the shower of stars, called and said in full. */
  magnetWon: (n: number) => string;
  feast: string;
  feastSaid: string;
  freshPlank: string;
  missed: string;
  slid: string;
  slipsLeft: (n: number) => string;
  ropeHeld: string;
  gustComing: Record<'left' | 'right', string>;
  gustNow: string;
  landing: (n: number) => string;
  tilt: Record<'steady' | 'left' | 'right', string>;
  comes: Record<'left' | 'right', string>;
  /** The same news in a word or two, for the callout beside the score (a phone held sideways has room for little). */
  brief: { fresh: string; slid: string; gust: string; rope: string; gift: string; landing: (n: number) => string };
  lost: Record<LostCause, { title: string; hint: string }>;
  power: Record<'slow' | 'double' | 'shield' | 'magnet', { name: string }>;
  combo: (m: number) => string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { streak: string; floors: string };
  /** (`tries` below nothing: it has no end, and is not said) */
  boardLabel: (p: { floors: number; goal: { kind: GoalKind; value: number; max: number } | null; from: 'left' | 'right'; tries: number; tilt: 'steady' | 'left' | 'right' | null; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, StackStrings> = {
  ro: {
    ...shell.ro,
    game: 'Turnul',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Scânduri domoale și cinci încercări. Un palier lat la fiecare zece etaje.' },
      classic: { name: 'Clasic', about: 'Trei încercări și scânduri tot mai iuți. Sus de tot bate vântul.' },
      turbo: { name: 'Turbo', about: 'Scânduri iuți de la început, bușteni și vânt devreme.' },
    },
    goal: {
      floors: (n) => `Construiește ${roCount(n, 'etaj', 'etaje')}.`,
      perfects: (n) => `Lasă ${roCount(n, 'scândură', 'scânduri')} chiar pe mijloc.`,
      score: (n) => `Adună ${roCount(n, 'punct', 'puncte')}.`,
      stars: (n) => `Adună ${roCount(n, 'stea', 'stele')} de pe scândurile scurte.`,
    },
    goalShort: { floors: 'Etaje', perfects: 'Perfecte', score: 'Puncte', stars: 'Stele' },
    slipsAllowed: (n, leans) => `Ai ${roCount(n, 'încercare', 'încercări')}: o scândură scăpată${leans ? ' sau un turn prea aplecat' : ''} costă una.`,
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starStreak: (n) => `Lasă ${roCount(n, 'scândură perfectă', 'scânduri perfecte')} la rând`,
    starSlips: (n) => (n === 0 ? 'Nu pierde nicio încercare' : n === 1 ? 'Pierde cel mult o încercare' : `Pierde cel mult ${roCount(n, 'încercare', 'încercări')}`),
    controlsKeys: 'Spațiu, Enter, săgeata în jos sau un clic lasă scândura să cadă. P pune pauză.',
    controlsTouch: 'Atinge oriunde pe ecran ca să lași scândura să cadă.',
    tries: 'încercări',
    floor: (n) => `Etajul ${n}`,
    floorReached: (n) => `Etajul ${n}!`,
    perfect: 'Perfect!',
    perfectRow: (n) => `${n} la rând!`,
    grew: 'Scândura crește!',
    starWon: 'Stea!',
    giftOpened: 'Platformă nouă!',
    magnetWon: (n) => `Potcoava fermecată! Trage la mijloc următoarele ${roCount(n, 'scândură', 'scânduri')}.`,
    feast: 'Ploaie de stele!',
    feastSaid: 'Ploaie de stele! Fiecare scândură aduce o stea.',
    freshPlank: 'Martinel aduce o scândură nouă',
    missed: 'Pe lângă!',
    slid: 'Turnul s-a aplecat prea tare',
    slipsLeft: (n) => (n === 1 ? 'Ultima încercare!' : `Mai ai ${roCount(n, 'încercare', 'încercări')}`),
    ropeHeld: 'Frânghia a prins scândura!',
    gustComing: { left: 'Vine vântul din stânga', right: 'Vine vântul din dreapta' },
    gustNow: 'Bate vântul!',
    landing: (n) => `Palier la etajul ${n}!`,
    tilt: { steady: 'Turnul stă drept', left: 'Turnul se apleacă spre stânga', right: 'Turnul se apleacă spre dreapta' },
    comes: { left: 'Scândura vine din stânga', right: 'Scândura vine din dreapta' },
    brief: { fresh: 'Scândură nouă!', slid: 'S-a aplecat!', gust: 'Vine vântul!', rope: 'Prinsă!', gift: 'Platformă!', landing: (n) => `Palier ${n}!` },
    lost: {
      slips: { title: 'Au scăpat prea multe scânduri', hint: 'Nu te grăbi: scândura se tot plimbă. Privește umbra ei pe turn și las-o când umbra îl acoperă.' },
      lean: { title: 'Turnul s-a aplecat prea tare', hint: 'Privește bula din nivelă. Când fuge într-o parte, pune bușteanul următor puțin spre cealaltă.' },
    },
    power: { slow: { name: 'Scânduri domoale' }, double: { name: 'Puncte duble' }, shield: { name: 'Frânghie' }, magnet: { name: 'Potcoava fermecată' } },
    boost: {
      ...shell.ro.boost,
      slow: { name: 'Scânduri domoale', about: 'Primele 15 scânduri merg mai încet.' },
      chance: { name: 'Încă o încercare', about: 'O scândură scăpată e iertată.' },
      double: { name: 'Puncte duble', about: 'Puncte duble la primele 20 de etaje.' },
      shield: { name: 'Frânghie', about: 'Prinde prima scândură scăpată.' },
    },
    combo: (m) => `Perfect ×${m}`,
    looks: { title: 'Lemnul tău', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, streak: 'La rând', floors: 'Etaje' },
    boardLabel: ({ floors, goal, from, tries, tilt, score, paused }) => {
      const t = STRINGS.ro;
      const at = !goal ? `${roCount(floors, 'etaj', 'etaje')}.`
        : goal.kind === 'floors' ? `${roCount(floors, 'etaj', 'etaje')} din ${goal.max}.`
          : `${roCount(floors, 'etaj', 'etaje')}. ${t.goalShort[goal.kind]}: ${goal.value} din ${goal.max}.`;
      return `Turnul${paused ? ', în pauză' : ''}. ${at} ${t.comes[from]}. ${tries < 0 ? '' : `${roCount(tries, 'încercare', 'încercări')}.`}${tilt ? ` ${t.tilt[tilt]}.` : ''} Scor ${score}.`;
    },
  },
  en: {
    ...shell.en,
    game: 'The Tower',
    difficulty: {
      calm: { name: 'Calm', about: 'Gentle planks and five tries. A wide landing every ten floors.' },
      classic: { name: 'Classic', about: 'Three tries and ever faster planks. High up, the wind blows.' },
      turbo: { name: 'Turbo', about: 'Fast planks from the start, with logs and wind early on.' },
    },
    goal: {
      floors: (n) => `Build ${enCount(n, 'floor', 'floors')}.`,
      perfects: (n) => `Drop ${enCount(n, 'plank', 'planks')} right on the middle.`,
      score: (n) => `Score ${enCount(n, 'point', 'points')}.`,
      stars: (n) => `Gather ${enCount(n, 'star', 'stars')} from the short planks.`,
    },
    goalShort: { floors: 'Floors', perfects: 'Perfect', score: 'Points', stars: 'Stars' },
    slipsAllowed: (n, leans) => `You have ${enCount(n, 'try', 'tries')}: a plank dropped${leans ? ' or a tower that leans too far' : ''} costs one.`,
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starStreak: (n) => `Drop ${enCount(n, 'perfect plank', 'perfect planks')} in a row`,
    starSlips: (n) => (n === 0 ? 'Do not lose a single try' : n === 1 ? 'Lose one try at most' : `Lose ${n} tries at most`),
    controlsKeys: 'Space, Enter, the down arrow or a click drops the plank. P pauses.',
    controlsTouch: 'Tap anywhere on the screen to drop the plank.',
    tries: 'tries',
    floor: (n) => `Floor ${n}`,
    floorReached: (n) => `Floor ${n}!`,
    perfect: 'Perfect!',
    perfectRow: (n) => `${n} in a row!`,
    grew: 'The plank grows!',
    starWon: 'A star!',
    giftOpened: 'A new platform!',
    magnetWon: (n) => `The magic horseshoe! It draws the next ${enCount(n, 'plank', 'planks')} to the middle.`,
    feast: 'A shower of stars!',
    feastSaid: 'A shower of stars! Every plank brings one.',
    freshPlank: 'Martinel brings a fresh plank',
    missed: 'Missed!',
    slid: 'The tower leaned too far',
    slipsLeft: (n) => (n === 1 ? 'Last try!' : `${enCount(n, 'try', 'tries')} left`),
    ropeHeld: 'The rope caught the plank!',
    gustComing: { left: 'Wind coming from the left', right: 'Wind coming from the right' },
    gustNow: 'The wind blows!',
    landing: (n) => `A landing at floor ${n}!`,
    tilt: { steady: 'The tower stands straight', left: 'The tower leans to the left', right: 'The tower leans to the right' },
    comes: { left: 'The plank comes from the left', right: 'The plank comes from the right' },
    brief: { fresh: 'Fresh plank!', slid: 'It leaned!', gust: 'Wind coming!', rope: 'Caught!', gift: 'A platform!', landing: (n) => `Landing ${n}!` },
    lost: {
      slips: { title: 'Too many planks got away', hint: 'No hurry: the plank keeps coming back. Watch its shadow on the tower and let go when the shadow covers it.' },
      lean: { title: 'The tower leaned too far', hint: 'Watch the bubble in the level. When it runs to one side, put the next log a little to the other.' },
    },
    power: { slow: { name: 'Gentle planks' }, double: { name: 'Double points' }, shield: { name: 'Rope' }, magnet: { name: 'The magic horseshoe' } },
    boost: {
      ...shell.en.boost,
      slow: { name: 'Gentle planks', about: 'The first 15 planks move slower.' },
      chance: { name: 'One more try', about: 'One missed plank is forgiven.' },
      double: { name: 'Double points', about: 'Double points for the first 20 floors.' },
      shield: { name: 'Rope', about: 'Catches the first plank you miss.' },
    },
    combo: (m) => `Perfect ×${m}`,
    looks: { title: 'Your wood', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, streak: 'In a row', floors: 'Floors' },
    boardLabel: ({ floors, goal, from, tries, tilt, score, paused }) => {
      const t = STRINGS.en;
      const at = !goal ? `${enCount(floors, 'floor', 'floors')}.`
        : goal.kind === 'floors' ? `${enCount(floors, 'floor', 'floors')} of ${goal.max}.`
          : `${enCount(floors, 'floor', 'floors')}. ${t.goalShort[goal.kind]}: ${goal.value} of ${goal.max}.`;
      return `The tower${paused ? ', paused' : ''}. ${at} ${t.comes[from]}. ${tries < 0 ? '' : `${enCount(tries, 'try', 'tries')}.`}${tilt ? ` ${t.tilt[tilt]}.` : ''} Score ${score}.`;
    },
  },
};
