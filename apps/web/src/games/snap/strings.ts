import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale } from '../kit/types';
import type { Rule, SlipKind, ThingKind } from './engine/types';

/** Snap!'s own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts). */
export interface SnapStrings extends ShellStrings {
  game: string;
  goal: (n: number, unit: number) => string;
  /** What the bar counts, for each unit. */
  goalShort: readonly string[];
  /** A giant of its kind. */
  giant: (thing: string) => string;
  slipsAllowed: (n: number) => string;
  starStreak: (n: number) => string;
  starSlips: (n: number) => string;
  controlsTouch: string;
  controlsKeys: string;
  /** The board's own key, for those who cannot drag. */
  push: string;
  slipsLeft: string;
  thing: Record<ThingKind, string>;
  /** The rule of a material, in a line a child can hear. */
  rule: Record<Rule, string>;
  /** The sound of each material's break, written out. */
  word: Record<ThingKind, string>;
  slip: Record<SlipKind, { brief: string; line: string }>;
  notyet: string;
  lineOff: (left: number) => string;
  light: string;
  atMark: string;
  snapped: (thing: string, done: number, of: number) => string;
  row: (n: number) => string;
  combo: (n: number) => string;
  lost: { title: string; hint: string };
  stats: ShellStrings['stats'] & { row: string };
  boardLabel: (p: { done: number; of: number; thing: string; rule: string; left: number; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, SnapStrings> = {
  ro: {
    ...shell.ro,
    game: 'Trosc!',
    goal: (n, unit) => `Rupe ${roCount(n, 'lucru', 'lucruri')} pentru ${['picnic', 'focul de tabără', 'masa din grădină', 'seara de iarnă'][unit - 1] ?? 'ospăț'}.`,
    goalShort: ['Picnic', 'Foc', 'Grădină', 'Iarnă'],
    giant: (thing) => `Uriaș! ${thing}`,
    slipsAllowed: (n) => `Încap firimituri de la ${roCount(n, 'scăpare', 'scăpări')}.`,
    starStreak: (n) => `Rupe curat ${roCount(n, 'lucru', 'lucruri')} la rând`,
    starSlips: (n) => (n === 0 ? 'Nu face nicio scăpare' : n === 1 ? 'Fă cel mult o scăpare' : `Fă cel mult ${roCount(n, 'scăpare', 'scăpări')}`),
    controlsTouch: 'Trage de un capăt în jos sau în sus. Ori folosește butonul: o atingere îndoaie puțin, ținut apăsat îndoaie tare.',
    controlsKeys: 'Trage cu mausul de un capăt. Sau Spațiu: o apăsare scurtă îndoaie puțin, ținut apăsat îndoaie tare. Săgețile aleg partea. P pune pauză.',
    push: 'Îndoaie: apasă scurt pentru puțin, ține apăsat pentru tare',
    slipsLeft: 'scăpări rămase',
    thing: { grisina: 'Grisina', ciocolata: 'Ciocolata', biscuit: 'Biscuitul', covrig: 'Covrigul uscat', creanga: 'Creanga uscată', scoarta: 'Coaja de mesteacăn', pastaie: 'Păstaia', morcov: 'Morcovul', telina: 'Țelina', turture: 'Țurțurele', gheata: 'Gheața subțire', baston: 'Bastonul dulce', turta: 'Turta dulce', verde: 'Crenguța verde', nuia: 'Nuiaua' },
    rule: {
      plain: 'Îndoaie până se rupe.',
      brisk: 'Rupe dintr-odată!',
      gentle: 'Încet, încetișor.',
      hold: 'Îndoaie până la semn și ține așa.',
      order: 'Pe rând: întâi linia cu un punct.',
      beat: 'Împinge când trece licuriciul.',
      fro: 'Îndoaie încoace și încolo.',
      spring: 'Împinge până la capăt, nu te opri.',
    },
    word: { grisina: 'CRANȚ!', ciocolata: 'POC!', biscuit: 'CRIȚ!', covrig: 'CRONȚ!', creanga: 'TROSC!', scoarta: 'HÂRȘT!', pastaie: 'PLOC!', morcov: 'RONȚ!', telina: 'SCRONȚ!', turture: 'CLINC!', gheata: 'TRIC!', baston: 'ȚAC!', turta: 'PUF!', verde: 'PÂRR!', nuia: 'PLESC!' },
    slip: {
      fray: { brief: 'Mai repede!', line: 'S-a zdrențuit. Încearcă din nou, dintr-odată.' },
      crumble: { brief: 'Mai încet!', line: 'S-a sfărâmat puțin. Încearcă din nou, mai încet.' },
      crush: { brief: 'Doar până la semn!', line: 'Prea tare. Îndoaie doar până la semn și ține.' },
      wrong: { brief: 'Cealaltă întâi!', line: 'Cealaltă parte e prima: caută punctul auriu.' },
      early: { brief: 'Așteaptă licuriciul!', line: 'Prea devreme. Așteaptă să treacă licuriciul.' },
      swing: { brief: 'Până la capăt!', line: 'A sărit înapoi. Împinge până la capăt.' },
    },
    notyet: 'Cealaltă parte e prima.',
    lineOff: (left) => (left === 1 ? 'Încă o linie.' : `Încă ${left} linii.`),
    light: 'Acum!',
    atMark: 'Ține așa!',
    snapped: (thing, done, of) => `${thing}: gata! ${done} din ${of}.`,
    row: (n) => `${n} la rând!`,
    combo: (n) => `Curat x${n}`,
    lost: { title: 'Prea multe firimituri!', hint: 'Privește semnul de deasupra: fulgerul cere repede, melcul cere încet.' },
    stats: { ...shell.ro.stats, row: 'La rând' },
    boardLabel: ({ done, of, thing, rule, left, score, paused }) => `Trosc!${paused ? ' În pauză.' : ''} ${done} din ${of}. ${thing}. ${rule} ${roCount(left, 'scăpare rămasă', 'scăpări rămase')}. Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'Snap!',
    goal: (n, unit) => `Snap ${enCount(n, 'thing', 'things')} for the ${['picnic', 'campfire', 'garden table', 'winter evening'][unit - 1] ?? 'feast'}.`,
    goalShort: ['Picnic', 'Fire', 'Garden', 'Winter'],
    giant: (thing) => `A giant! ${thing}`,
    slipsAllowed: (n) => `There is room for the crumbs of ${enCount(n, 'slip', 'slips')}.`,
    starStreak: (n) => `Snap ${enCount(n, 'thing', 'things')} cleanly in a row`,
    starSlips: (n) => (n === 0 ? 'Do not slip once' : n === 1 ? 'Slip once at most' : `Slip ${n} times at most`),
    controlsTouch: 'Pull one end down or up. Or use the key: a tap bends a little, holding it bends hard.',
    controlsKeys: 'Drag one end with the mouse. Or Space: a tap bends a little, holding it bends hard. The arrows choose the side. P pauses.',
    push: 'Bend: tap for a little, hold for a lot',
    slipsLeft: 'slips left',
    thing: { grisina: 'The breadstick', ciocolata: 'The chocolate', biscuit: 'The biscuit', covrig: 'The pretzel stick', creanga: 'The dry twig', scoarta: 'The birch bark', pastaie: 'The pea pod', morcov: 'The carrot', telina: 'The celery', turture: 'The icicle', gheata: 'The thin ice', baston: 'The candy cane', turta: 'The gingerbread', verde: 'The green twig', nuia: 'The willow switch' },
    rule: {
      plain: 'Bend it until it snaps.',
      brisk: 'All in one go!',
      gentle: 'Slowly, gently.',
      hold: 'Bend it to the mark and hold it there.',
      order: 'One by one: the line with one dot first.',
      beat: 'Push when the firefly passes.',
      fro: 'Bend it to and fro.',
      spring: 'Push it all the way, do not stop.',
    },
    word: { grisina: 'CRUNCH!', ciocolata: 'POP!', biscuit: 'CRISP!', covrig: 'CRACKLE!', creanga: 'SNAP!', scoarta: 'CRICK!', pastaie: 'PLOP!', morcov: 'CHOMP!', telina: 'SCRUNCH!', turture: 'CLINK!', gheata: 'TINK!', baston: 'CLACK!', turta: 'PUFF!', verde: 'CREAK!', nuia: 'CRACK!' },
    slip: {
      fray: { brief: 'Quicker!', line: 'It frayed. Try again, all in one go.' },
      crumble: { brief: 'Slower!', line: 'It crumbled a little. Try again, more slowly.' },
      crush: { brief: 'Only to the mark!', line: 'Too hard. Bend it only to the mark and hold.' },
      wrong: { brief: 'The other one first!', line: 'The other side comes first: look for the golden dot.' },
      early: { brief: 'Wait for the firefly!', line: 'Too early. Wait for the firefly to pass.' },
      swing: { brief: 'All the way!', line: 'It sprang back. Push it all the way.' },
    },
    notyet: 'The other side comes first.',
    lineOff: (left) => (left === 1 ? 'One more line.' : `${left} more lines.`),
    light: 'Now!',
    atMark: 'Hold it there!',
    snapped: (thing, done, of) => `${thing}: done! ${done} of ${of}.`,
    row: (n) => `${n} in a row!`,
    combo: (n) => `Clean x${n}`,
    lost: { title: 'Too many crumbs!', hint: 'Look at the sign above: the bolt wants it quick, the snail wants it slow.' },
    stats: { ...shell.en.stats, row: 'In a row' },
    boardLabel: ({ done, of, thing, rule, left, score, paused }) => `Snap!${paused ? ' Paused.' : ''} ${done} of ${of}. ${thing}. ${rule} ${enCount(left, 'slip', 'slips')} left. Score ${score}.`,
  },
};
