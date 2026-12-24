import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { FriendId } from '../kit/cast';
import type { Difficulty, Locale } from '../kit/types';
import type { Rule, SlipKind, ThingKind, ThingSpec, Way } from './engine/types';

/** Snap!'s own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts). */
export interface SnapStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (n: number, unit: number) => string;
  /** What the bar counts, for each unit. */
  goalShort: readonly string[];
  /** A giant of its kind. */
  giant: (thing: string) => string;
  slipsAllowed: (n: number) => string;
  /** A table where no slip is counted. */
  slipsFree: string;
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
  /** Several lines with no dots (whichever the child likes), with a piece to match, with dots to remember; and what is said of the end that does not match. */
  lines: { any: string; fits: string; veil: string; other: string };
  /** The same rule where its mark wanders, or its light turns back or hops. */
  turn: Partial<Record<Rule, readonly [near: string, far: string]>>;
  /** The sound of each material's break, written out. */
  word: Record<ThingKind, string>;
  slip: Record<SlipKind, { brief: string; line: string }>;
  notyet: string;
  friend: Record<FriendId, string>;
  /** Several things to choose from; what the asking friend wishes for (its name as the kit writes it), and what is marked for the keys. */
  choose: (things: readonly string[]) => string;
  wishes: (who: string, thing: string) => string;
  chosenWish: string;
  /** On the card of a level with a choice. */
  pickRule: string;
  /** Endless: a table is laid; an order was spoiled. */
  table: (n: number) => string;
  spoiled: (left: number) => string;
  ordersLeft: string;
  lineOff: (left: number) => string;
  light: string;
  atMark: string;
  atMarkKey: string;
  snapped: (thing: string, done: number, of: number) => string;
  row: (n: number) => string;
  combo: (n: number) => string;
  lost: { title: string; hint: string };
  /** Endless over: a kind word of what helps. */
  lostOrders: string;
  stats: ShellStrings['stats'] & { row: string };
  looks: { title: string; locked: (stars: number) => string };
  boardLabel: (p: { table: number; done: number; of: number; thing: string; rule: string; left: number | null; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

/** A rule in its turn, in words. */
export const ruleWords = (t: SnapStrings, rule: Rule, way: Way): string => (way ? t.turn[rule]?.[way - 1] : undefined) ?? t.rule[rule];

/** How a thing's several lines are to be taken, in words. */
export const linesWords = (t: SnapStrings, { lines = [], sizes, veil }: ThingSpec): string => (sizes ? t.lines.fits : lines.every((n) => n === lines[0]) ? t.lines.any : veil ? `${t.rule.order} ${t.lines.veil}` : t.rule.order);

export const STRINGS: Record<Locale, SnapStrings> = {
  ro: {
    ...shell.ro,
    game: 'Trosc!',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Reguli răbdătoare, iar la primele trei mese mai poți încerca o dată la fiecare comandă.' },
      classic: { name: 'Clasic', about: 'Masă după masă, comandă după comandă. Trei comenzi stricate și ospățul se încheie.' },
      turbo: { name: 'Turbo', about: 'Toate bunătățile deodată, reguli sprintene și mereu ceva de ales.' },
    },
    goal: (n, unit) => `Rupe ${roCount(n, 'lucru', 'lucruri')} pentru ${['picnic', 'focul de tabără', 'masa din grădină', 'seara de iarnă', 'cuibul păsărelelor', 'noaptea licuricilor', 'atelier'][unit - 1] ?? 'marele ospăț'}.`,
    goalShort: ['Picnic', 'Foc', 'Grădină', 'Iarnă', 'Cuib', 'Lumini', 'Atelier', 'Ospăț'],
    giant: (thing) => `Uriaș! ${thing}`,
    slipsFree: 'Aici nu se numără nicio scăpare.',
    slipsAllowed: (n) => `Încap firimituri de la ${roCount(n, 'scăpare', 'scăpări')}.`,
    starStreak: (n) => `Rupe ${n} la rând din prima încercare`,
    starSlips: (n) => (n ? `Fă cel mult ${roCount(n, 'scăpare', 'scăpări')}` : 'Nu face nicio scăpare'),
    controlsTouch: 'Trage de un capăt în jos sau în sus. Ori folosește butonul: o atingere îndoaie puțin, ținut apăsat îndoaie tare.',
    controlsKeys: 'Trage cu mausul de un capăt. Sau Spațiu: o apăsare scurtă îndoaie puțin, ținut apăsat îndoaie tare. Săgețile aleg partea sau bunătatea. P pune pauză.',
    push: 'Îndoaie: apasă scurt pentru puțin, ține apăsat pentru tare',
    slipsLeft: 'scăpări rămase',
    thing: { grisina: 'Grisina', ciocolata: 'Ciocolata', biscuit: 'Biscuitul', covrig: 'Covrigul uscat', creanga: 'Creanga uscată', scoarta: 'Coaja de mesteacăn', pastaie: 'Păstaia', morcov: 'Morcovul', telina: 'Țelina', turture: 'Țurțurele', gheata: 'Gheața subțire', baston: 'Bastonul dulce', turta: 'Turta dulce', verde: 'Crenguța verde', nuia: 'Nuiaua', lumina: 'Bețișorul de lumină', creta: 'Creta', lut: 'Placa de lut', paste: 'Spaghetele', aluna: 'Aluna' },
    rule: {
      plain: 'Îndoaie până se rupe.',
      brisk: 'Rupe dintr-odată!',
      gentle: 'Încet, încetișor.',
      hold: 'Îndoaie până la semn și ține așa.',
      order: 'Pe rând: întâi linia cu un punct.',
      beat: 'Împinge când trece licuriciul.',
      fro: 'Îndoaie încoace și încolo.',
      spring: 'Împinge până la capăt, nu te opri.',
      pile: 'Trage lung: trosnesc una după alta.',
      heave: 'Trage când trage prietenul: hei-rup!',
    },
    lines: { any: 'Rupe de unde vrei.', fits: 'Rupe capătul care se potrivește.', veil: 'Ține minte punctele.', other: 'Celălalt capăt se potrivește.' },
    turn: { hold: ['Semnul se plimbă: mergi încet după el.', ''], beat: ['Licuriciul merge și se întoarce: împinge când trece.', 'Licuriciul sare: împinge când se oprește la mijloc.'] },
    word: { grisina: 'CRANȚ!', ciocolata: 'POC!', biscuit: 'CRIȚ!', covrig: 'CRONȚ!', creanga: 'TROSC!', scoarta: 'HÂRȘT!', pastaie: 'PLOC!', morcov: 'RONȚ!', telina: 'SCRONȚ!', turture: 'CLINC!', gheata: 'TRIC!', baston: 'ȚAC!', turta: 'PUF!', verde: 'PÂRR!', nuia: 'PLESC!', lumina: 'DZING!', creta: 'ȚUC!', lut: 'POCNI!', paste: 'ZDRANG!', aluna: 'CRAC!' },
    slip: {
      fray: { brief: 'Mai repede!', line: 'S-a zdrențuit. Încearcă din nou, dintr-odată.' },
      crumble: { brief: 'Mai încet!', line: 'S-a sfărâmat puțin. Încearcă din nou, mai încet.' },
      crush: { brief: 'Doar până la semn!', line: 'Prea tare. Îndoaie doar până la semn.' },
      wrong: { brief: 'Cealaltă întâi!', line: 'Cealaltă parte e prima: caută punctul auriu.' },
      early: { brief: 'Așteaptă licuriciul!', line: 'Prea devreme. Așteaptă să treacă licuriciul.' },
      swing: { brief: 'Până la capăt!', line: 'A sărit înapoi. Împinge până la capăt.' },
    },
    notyet: 'Cealaltă parte e prima.',
    friend: { tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori' },
    choose: (things) => `Alege: ${things.join(', ')}.`,
    wishes: (who, thing) => `${who} ar vrea întâi: ${thing.toLocaleLowerCase('ro')}.`,
    chosenWish: 'Exact ce voiam!',
    pickRule: 'Tu alegi ce rupi întâi. Ce își dorește prietenul aduce puncte în plus.',
    table: (n) => `Masa ${n}!`,
    spoiled: (left) => (left === 1 ? 'Comandă stricată. Încă una și ospățul se încheie.' : left > 1 ? `Comandă stricată. Mai rămân ${left}.` : 'Comandă stricată.'),
    ordersLeft: 'comenzi stricate până se încheie ospățul',
    lineOff: (left) => (left === 1 ? 'Încă o linie.' : `Încă ${left} linii.`),
    light: 'Acum!',
    atMark: 'Ține așa!',
    atMarkKey: 'Acum dă drumul!',
    snapped: (thing, done, of) => `${thing}: gata! ${done} din ${of}.`,
    row: (n) => `${n} la rând!`,
    combo: (n) => `Din prima x${n}`,
    lost: { title: 'Prea multe firimituri!', hint: 'Privește semnul de deasupra: fulgerul cere repede, melcul cere încet.' },
    lostOrders: 'Trei comenzi s-au stricat. Privește semnul înainte să îndoi, nu te grăbește nimeni.',
    stats: { ...shell.ro.stats, row: 'La rând' },
    boost: { ...shell.ro.boost, chance: { name: 'Încă o șansă', about: 'Prima comandă stricată e iertată.' }, slow: { name: 'Răbdare', about: 'La primele zece comenzi, regulile sunt mai blânde.' } },
    looks: { title: 'Masa ta', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    boardLabel: ({ table, done, of, thing, rule, left, score, paused }) => `Trosc!${paused ? ' În pauză.' : ''}${table ? ` Masa ${table}.` : ''} ${done} din ${of}. ${thing} ${rule}${rule && ' '}${left === null ? '' : `${roCount(left, 'scăpare rămasă', 'scăpări rămase')}. `}Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'Snap!',
    difficulty: {
      calm: { name: 'Calm', about: 'Patient rules, and at the first three tables a second try at every order.' },
      classic: { name: 'Classic', about: 'One feast after another, order after order. Three spoiled orders and the feast is over.' },
      turbo: { name: 'Turbo', about: 'All the goodies at once, nimble rules and always something to choose.' },
    },
    goal: (n, unit) => `Snap ${enCount(n, 'thing', 'things')} for the ${['picnic', 'campfire', 'garden table', 'winter evening', 'birds’ nest', 'firefly night', 'workshop'][unit - 1] ?? 'great feast'}.`,
    goalShort: ['Picnic', 'Fire', 'Garden', 'Winter', 'Nest', 'Lights', 'Workshop', 'Feast'],
    giant: (thing) => `A giant! ${thing}`,
    slipsFree: 'No slips are counted here.',
    slipsAllowed: (n) => `There is room for the crumbs of ${enCount(n, 'slip', 'slips')}.`,
    starStreak: (n) => `Snap ${n} in a row at the first try`,
    starSlips: (n) => (n ? `Slip at most ${enCount(n, 'time', 'times')}` : 'Do not slip once'),
    controlsTouch: 'Pull one end down or up. Or use the key: a tap bends a little, holding it bends hard.',
    controlsKeys: 'Drag one end with the mouse. Or Space: a tap bends a little, holding it bends hard. The arrows choose the side, or the goody. P pauses.',
    push: 'Bend: tap for a little, hold for a lot',
    slipsLeft: 'slips left',
    thing: { grisina: 'The breadstick', ciocolata: 'The chocolate', biscuit: 'The biscuit', covrig: 'The pretzel stick', creanga: 'The dry twig', scoarta: 'The birch bark', pastaie: 'The pea pod', morcov: 'The carrot', telina: 'The celery', turture: 'The icicle', gheata: 'The thin ice', baston: 'The candy cane', turta: 'The gingerbread', verde: 'The green twig', nuia: 'The willow switch', lumina: 'The light stick', creta: 'The chalk', lut: 'The clay tile', paste: 'The spaghetti', aluna: 'The hazelnut' },
    rule: {
      plain: 'Bend it until it snaps.',
      brisk: 'All in one go!',
      gentle: 'Slowly, gently.',
      hold: 'Bend it to the mark and hold it there.',
      order: 'One by one: the line with one dot first.',
      beat: 'Push when the firefly passes.',
      fro: 'Bend it to and fro.',
      spring: 'Push it all the way, do not stop.',
      pile: 'One long pull: they go one after another.',
      heave: 'Pull when your friend pulls: heave-ho!',
    },
    lines: { any: 'Snap wherever you like.', fits: 'Snap off the end that fits.', veil: 'Remember the dots.', other: 'The other end fits.' },
    turn: { hold: ['The mark wanders: follow it slowly.', ''], beat: ['The firefly goes and comes back: push when it passes.', 'The firefly hops: push when it stops in the middle.'] },
    word: { grisina: 'CRUNCH!', ciocolata: 'POP!', biscuit: 'CRISP!', covrig: 'CRACKLE!', creanga: 'SNAP!', scoarta: 'CRICK!', pastaie: 'PLOP!', morcov: 'CHOMP!', telina: 'SCRUNCH!', turture: 'CLINK!', gheata: 'TINK!', baston: 'CLACK!', turta: 'PUFF!', verde: 'CREAK!', nuia: 'CRACK!', lumina: 'DING!', creta: 'TOCK!', lut: 'CLONK!', paste: 'SPRONG!', aluna: 'CRICK-CRACK!' },
    slip: {
      fray: { brief: 'Quicker!', line: 'It frayed. Try again, all in one go.' },
      crumble: { brief: 'Slower!', line: 'It crumbled a little. Try again, more slowly.' },
      crush: { brief: 'Only to the mark!', line: 'Too hard. Bend it only to the mark.' },
      wrong: { brief: 'The other one first!', line: 'The other side comes first: look for the golden dot.' },
      early: { brief: 'Wait for the firefly!', line: 'Too early. Wait for the firefly to pass.' },
      swing: { brief: 'All the way!', line: 'It sprang back. Push it all the way.' },
    },
    notyet: 'The other side comes first.',
    friend: { tup: 'Țup', martinel: 'Martinel', ilinca: 'Ilinca', oac: 'Oac', mimi: 'Mimi', nori: 'Nori', sori: 'Sori' },
    choose: (things) => `Choose: ${things.join(', ')}.`,
    wishes: (who, thing) => `${who} would like this first: ${thing.toLocaleLowerCase('en')}.`,
    chosenWish: 'Just what I wanted!',
    pickRule: 'You choose what to snap first. What the friend wishes for brings extra points.',
    table: (n) => `Table ${n}!`,
    spoiled: (left) => (left === 1 ? 'Order spoiled. One more and the feast is over.' : left > 1 ? `Order spoiled. ${left} left.` : 'Order spoiled.'),
    ordersLeft: 'spoiled orders until the feast is over',
    lineOff: (left) => (left === 1 ? 'One more line.' : `${left} more lines.`),
    light: 'Now!',
    atMark: 'Hold it there!',
    atMarkKey: 'Now let go!',
    snapped: (thing, done, of) => `${thing}: done! ${done} of ${of}.`,
    row: (n) => `${n} in a row!`,
    combo: (n) => `First try x${n}`,
    lost: { title: 'Too many crumbs!', hint: 'Look at the sign above: the bolt wants it quick, the snail wants it slow.' },
    lostOrders: 'Three orders were spoiled. Look at the sign before you bend, nobody hurries you.',
    stats: { ...shell.en.stats, row: 'In a row' },
    boost: { ...shell.en.boost, chance: { name: 'One more chance', about: 'The first spoiled order is forgiven.' }, slow: { name: 'Patience', about: 'For the first ten orders the rules are kinder.' } },
    looks: { title: 'Your table', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    boardLabel: ({ table, done, of, thing, rule, left, score, paused }) => `Snap!${paused ? ' Paused.' : ''}${table ? ` Table ${table}.` : ''} ${done} of ${of}. ${thing} ${rule}${rule && ' '}${left === null ? '' : `${enCount(left, 'slip', 'slips')} left. `}Score ${score}.`,
  },
};
