import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Dirt, Fluff, Food, Locale, Standing, Tool, Who } from './engine/types';

/**
 * Bath Time's own words, Romanian first, English second, on top of the words every game shares (kit/strings.ts,
 * D-143): `STRINGS[locale]` holds both. Plain data and small functions. A callout beside the bar is cut short on a
 * phone held sideways, so what is shouted there is a word or two (`short`); the whole sentence goes to the screen
 * reader's line.
 */
export interface CareStrings extends ShellStrings {
  game: string;
  /** The level's goal: one friend's spots, or several friends to look after. */
  goalSpots: (spots: number) => string;
  goalFriends: (friends: number, spots: number) => string;
  goalShort: { spots: string; friends: string };
  /** A second line of the goal, where the level has them: treats to give, a sun that sets. */
  treats: string;
  sun: (sec: number) => string;
  starScore: (score: number) => string;
  starSun: string;
  starMisses: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  /** The tools, the friends and the treats by name (the treats with their article: „un măr”). */
  tool: Record<Tool, string>;
  who: Record<Who, string>;
  food: Record<Food, string>;
  /** What is shouted beside the bar: a word or two. */
  short: { party: string; clean: string; done: string; more: string; jam: string; under: string; again: string; golden: string; sunset: string; take: (tool: Tool) => string };
  /** What a screen reader is told, in whole sentences. */
  arrives: (who: Who, spots: number, party: boolean, what?: Dirt | Fluff | null, again?: boolean) => string;
  took: (tool: Tool) => string;
  nowTake: (tool: Tool) => string;
  needs: (tool: Tool) => string;
  /** The tool in hand landed on a spot that is not its own: what it is for. */
  isFor: (tool: Tool, what?: Dirt | Fluff) => string;
  revealed: (n: number) => string;
  /** A leaf brushed off had mud under it; the meal left jam round the mouth. */
  under: string;
  crumbs: (n: number) => string;
  asks: (who: Who, food: Food, early?: boolean) => string;
  asksNext: (food: Food) => string;
  refuses: (want: Food) => string;
  friendDone: (who: Who, last: boolean, how?: Standing) => string;
  golden: string;
  sunset: string;
  /** The result's words for a lost level, which this game never shows: no level of it can be lost. */
  never: { title: string; hint: string };
  combo: (m: number) => string;
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { combo: string };
  boardLabel: (p: { who: Who; left: number; tool: Tool; wants: Food | null; friend: number; friends: number; score: number; glad: boolean; how?: Standing; early?: boolean; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

const RO_TOOL: Record<Tool, string> = { sponge: 'buretele', shower: 'stropitoarea', towel: 'prosopul', brush: 'peria' };
const EN_TOOL: Record<Tool, string> = { sponge: 'the sponge', shower: 'the watering can', towel: 'the towel', brush: 'the brush' };
const WHO: Record<Who, string> = { tup: 'Țup', martinel: 'Martinel', oac: 'Oac', mimi: 'Mimi', ilinca: 'Ilinca' };
/** Romanian adjectives agree with the friend: Mimi and Ilinca are girls. */
const RO_SHE: Record<Who, boolean> = { tup: false, martinel: false, oac: false, mimi: true, ilinca: true };
const roClean = (who: Who): string => (RO_SHE[who] ? 'curată' : 'curat');
const roFull = (who: Who): string => (RO_SHE[who] ? 'sătulă' : 'sătul');
const roStands = (who: Who, how: Standing): string =>
  (how === 'foam' ? 'e numai spumă' : how === 'rinsed' ? `e ${RO_SHE[who] ? 'clătită' : 'clătit'}` : how === 'clean' ? `e ${roClean(who)}` : `e ${roClean(who)} și ${roFull(who)}`);
const EN_STANDS: Record<Standing, string> = { foam: 'is all foamy', rinsed: 'is rinsed', clean: 'is clean', full: 'is clean and full' };
/** „o pată”, „două pete”, „5 pete”: these are read aloud, and a voice says „doi” for a bare 2. */
const roSaid = (n: number): string => (n === 1 ? 'o pată' : n === 2 ? 'două pete' : roCount(n, 'pată', 'pete'));
/** What the spots are, where they are not plain mud: „4 pete de vopsea”, „două pene”. */
const RO_WHAT: Partial<Record<Dirt | Fluff, readonly [one: string, many: string]>> = {
  paw: ['urmă de lăbuță', 'urme de lăbuțe'], paint: ['pată de vopsea', 'pete de vopsea'], jam: ['pată de gem', 'pete de gem'],
  leaf: ['frunză', 'frunze'], feather: ['pană', 'pene'], petal: ['petală', 'petale'],
};
const EN_WHAT: Partial<Record<Dirt | Fluff, readonly [one: string, many: string]>> = {
  paw: ['paw print', 'paw prints'], paint: ['paint spot', 'paint spots'], jam: ['jam spot', 'jam spots'],
  leaf: ['leaf', 'leaves'], feather: ['feather', 'feathers'], petal: ['petal', 'petals'],
};
const roOf = (n: number, what?: Dirt | Fluff | null): string => {
  const w = what && RO_WHAT[what];
  return !w ? roSaid(n) : n === 1 ? `o ${w[0]}` : n === 2 ? `două ${w[1]}` : roCount(n, w[0], w[1]);
};
const enOf = (n: number, what?: Dirt | Fluff | null): string => { const w = what && EN_WHAT[what]; return w ? enCount(n, w[0], w[1]) : enCount(n, 'spot', 'spots'); };
/** What a tool is for, by what this friend has on. */
const RO_THIS: Partial<Record<Dirt | Fluff, string>> = { paint: 'vopsea', jam: 'gem', feather: 'pene', straw: 'paie', petal: 'petale' };
const EN_THIS: Partial<Record<Dirt | Fluff, string>> = { paint: 'paint', jam: 'jam', feather: 'feathers', straw: 'straw', petal: 'petals' };
const RO_FOOD: Record<Food, string> = { carrot: 'un morcov', apple: 'un măr', berry: 'o căpșună', acorn: 'o ghindă' };
const EN_FOOD: Record<Food, string> = { carrot: 'a carrot', apple: 'an apple', berry: 'a strawberry', acorn: 'an acorn' };
const RO_FOR: Record<Tool, string> = { sponge: 'Buretele e pentru noroi.', shower: 'Stropitoarea e pentru spumă.', towel: 'Prosopul e pentru picături.', brush: 'Peria e pentru frunze și crenguțe.' };
const EN_FOR: Record<Tool, string> = { sponge: 'The sponge is for mud.', shower: 'The watering can is for foam.', towel: 'The towel is for drops.', brush: 'The brush is for leaves and twigs.' };
const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export const STRINGS: Record<Locale, CareStrings> = {
  ro: {
    ...shell.ro,
    game: 'Baia',
    goalSpots: (n) => `Fă-ți prietenul curat: ${roCount(n, 'pată', 'pete')}.`,
    goalFriends: (friends, spots) => `Ai grijă de ${roCount(friends, 'prieten', 'prieteni')}: ${roCount(spots, 'pată', 'pete')} cu totul.`,
    goalShort: { spots: 'Pete', friends: 'Prieteni' },
    treats: 'După baie, dă-i ce își dorește: îți arată în norișor.',
    sun: (sec) => `Soarele apune în ${roCount(sec, 'secundă', 'secunde')}. După apus, baia merge mai departe.`,
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    starSun: 'Termină înainte să apună soarele',
    starMisses: (n) => (n === 0 ? 'Nicio alegere greșită' : n === 1 ? 'Cel mult o alegere greșită' : `Cel mult ${n} alegeri greșite`),
    controlsKeys: 'Tastele 1, 2, 3 și 4 aleg unealta. Săgețile mută cercul de la o pată la alta, Spațiu sau Enter freacă (ține apăsat). La masă, săgețile aleg bunătatea, Spațiu o dă. P pune pauză.',
    controlsTouch: 'Atinge o unealtă de pe tavă, apoi freacă petele cu degetul sau atinge-le de câteva ori. Sparge baloanele de săpun. La masă, atinge bunătatea din norișor.',
    tool: RO_TOOL,
    who: WHO,
    food: RO_FOOD,
    short: { party: 'Petrecere!', clean: 'Curat!', done: 'Bravo!', more: 'Încă pete!', jam: 'Oho, gem!', under: 'Ia te uită!', again: 'Iar tu?', golden: 'Nestemată!', sunset: 'A apus soarele', take: (tool) => cap(RO_TOOL[tool]) },
    arrives: (who, spots, party, what, again) => `${party ? 'Petrecerea din băltoacă! ' : ''}Vine ${again ? 'iar ' : ''}${WHO[who]}${spots ? `, cu ${roOf(spots, what)}` : ''}.`,
    took: (tool) => `Ai luat ${RO_TOOL[tool]}.`,
    nowTake: (tool) => `Acum ia ${RO_TOOL[tool]}.`,
    needs: (tool) => `Nu cu asta. Aici îți trebuie ${RO_TOOL[tool]}.`,
    isFor: (tool, what) => (what && RO_THIS[what] ? `${cap(RO_TOOL[tool])} e pentru ${RO_THIS[what]}.` : RO_FOR[tool]),
    revealed: (n) => `Apa a scos la iveală încă ${roSaid(n)}.`,
    under: 'Sub frunză era o pată de noroi!',
    crumbs: (n) => `S-a murdărit de gem lângă gură: încă ${roSaid(n)}. Ia iar buretele.`,
    asks: (who, food, early) => early ? `${WHO[who]} e tare flămând${RO_SHE[who] ? 'ă' : ''} și mănâncă întâi: vrea ${RO_FOOD[food]}.` : `${WHO[who]} e ${roClean(who)} și îi e foame: vrea ${RO_FOOD[food]}.`,
    asksNext: (food) => `Mulțumesc! Acum vrea ${RO_FOOD[food]}.`,
    refuses: (want) => `Nu asta. Vrea ${RO_FOOD[want]}.`,
    friendDone: (who, last, how = 'full') => `${WHO[who]} ${roStands(who, how)}.${last ? '' : ' Vine următorul prieten.'}`,
    golden: 'Balonul ascundea o piatră prețioasă! Puncte în plus.',
    sunset: 'Soarele a apus. Termină liniștit: nu se pierde nimic.',
    never: { title: 'Mai încearcă', hint: 'Burete, apă, prosop, apoi ceva bun.' },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'Locul de baie', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, combo: 'Combo' },
    boardLabel: ({ who, left, tool, wants, friend, friends, score, glad, how = 'full', early, paused }) =>
      `Baia${paused ? ', în pauză' : ''}. ${friends > 1 ? `Prietenul ${friend} din ${friends}: ` : ''}${WHO[who]}${
        glad ? ` ${roStands(who, how)}.` : wants ? ` ${early ? '' : `e ${roClean(who)} și `}vrea ${RO_FOOD[wants]}.` : `. ${left === 1 ? 'A rămas' : 'Au rămas'} ${roSaid(left)}. În mână: ${RO_TOOL[tool]}.`
      } Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'Bath Time',
    goalSpots: (n) => `Get your friend clean: ${enCount(n, 'spot', 'spots')}.`,
    goalFriends: (friends, spots) => `Look after ${enCount(friends, 'friend', 'friends')}: ${enCount(spots, 'spot', 'spots')} in all.`,
    goalShort: { spots: 'Spots', friends: 'Friends' },
    treats: 'After the bath, give what they wish for: the little cloud shows it.',
    sun: (sec) => `The sun sets in ${enCount(sec, 'second', 'seconds')}. After sunset the bath simply goes on.`,
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    starSun: 'Finish before the sun sets',
    starMisses: (n) => (n === 0 ? 'No wrong pick' : n === 1 ? 'One wrong pick at most' : `${n} wrong picks at most`),
    controlsKeys: 'Keys 1, 2, 3 and 4 pick the tool. The arrows move the ring from spot to spot, Space or Enter rubs (keep it down). At supper, the arrows choose the treat and Space gives it. P pauses.',
    controlsTouch: 'Tap a tool on the tray, then rub the spots with a finger or tap them a few times. Pop the soap bubbles. At supper, tap the treat in the little cloud.',
    tool: EN_TOOL,
    who: WHO,
    food: EN_FOOD,
    short: { party: 'Party!', clean: 'All clean!', done: 'Well done!', more: 'More spots!', jam: 'Oops, jam!', under: 'Look there!', again: 'You again?', golden: 'A gem!', sunset: 'Sun is down', take: (tool) => cap(EN_TOOL[tool].replace(/^the /, '')) },
    arrives: (who, spots, party, what, again) => `${party ? 'The puddle party! ' : ''}Here comes ${WHO[who]}${again ? ' again' : ''}${spots ? `, with ${enOf(spots, what)}` : ''}.`,
    took: (tool) => `You took ${EN_TOOL[tool]}.`,
    nowTake: (tool) => `Next: ${EN_TOOL[tool]}.`,
    needs: (tool) => `Not with this one. This needs ${EN_TOOL[tool]}.`,
    isFor: (tool, what) => (what && EN_THIS[what] ? `${cap(EN_TOOL[tool])} is for ${EN_THIS[what]}.` : EN_FOR[tool]),
    revealed: (n) => (n === 1 ? 'The water showed one more spot.' : `The water showed ${n} more spots.`),
    under: 'There was a mud spot under the leaf!',
    crumbs: (n) => `Jam round the mouth: ${enCount(n, 'spot', 'spots')} more. Take the sponge again.`,
    asks: (who, food, early) => early ? `${WHO[who]} is very hungry and eats first: ${EN_FOOD[food]}, please.` : `${WHO[who]} is clean and hungry, and wants ${EN_FOOD[food]}.`,
    asksNext: (food) => `Thank you! Now ${EN_FOOD[food]}.`,
    refuses: (want) => `Not that one. It is ${EN_FOOD[want]} that is wanted.`,
    friendDone: (who, last, how = 'full') => `${WHO[who]} ${EN_STANDS[how]}.${last ? '' : ' The next friend is coming.'}`,
    golden: 'The bubble hid a gem! Extra points.',
    sunset: 'The sun has set. Finish in peace: nothing is lost.',
    never: { title: 'Try again', hint: 'Sponge, water, towel, then a treat.' },
    combo: (m) => `Combo ×${m}`,
    looks: { title: 'The wash place', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, combo: 'Combo' },
    boardLabel: ({ who, left, tool, wants, friend, friends, score, glad, how = 'full', early, paused }) =>
      `Bath Time${paused ? ', paused' : ''}. ${friends > 1 ? `Friend ${friend} of ${friends}: ` : ''}${WHO[who]}${
        glad ? ` ${EN_STANDS[how]}.` : wants ? ` ${early ? '' : 'is clean and '}wants ${EN_FOOD[wants]}.` : `. ${enCount(left, 'spot', 'spots')} left. In hand: ${EN_TOOL[tool]}.`
      } Score ${score}.`,
  },
};
