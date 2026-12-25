import { MAX_SPOTS, SIZE, layOf } from './game';
import type { FriendPlan, LevelDef, Text, Tray } from './types';

/**
 * The path: 8 units of 8 baths, the last of each its boss. Units 1 to 4 teach, one thing a level: the bath itself
 * with the tray offering the right tool (the sponge, the water, the towel, a treat after), then choosing the tool
 * (the brush, more treats to choose from, more friends), then the evening (a sun that sets, soap bubbles, dried
 * mud), then the busy evening (two treats, hidden spots, the puddle party). In units 5 to 8 every bath is a little
 * story of its own, told by its name and its tip: who comes, what they got dirty with and where, what hops, hides or
 * comes back, and when they eat. None of it is harder than what was taught; the tools and their order never change.
 * A level fixes how many friends come and what is on them; who they are, where the spots lie and what they ask for
 * come from the run's seed.
 */
export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Baia', en: 'The Bath' }, about: { ro: 'Burete, apă, prosop, apoi ceva bun.', en: 'Sponge, water, towel, then a treat.' } },
  { unit: 2, title: { ro: 'Alege unealta', en: 'Choose the Tool' }, about: { ro: 'Toate uneltele sunt pe tavă: tu o alegi pe cea bună.', en: 'Every tool is on the tray: you choose the right one.' } },
  { unit: 3, title: { ro: 'Seara în poiană', en: 'Evening in the Meadow' }, about: { ro: 'Soarele apune, spuma face baloane și noroiul s-a uscat.', en: 'The sun sets, the foam blows bubbles and the mud has dried.' } },
  { unit: 4, title: { ro: 'O seară plină', en: 'A Busy Evening' }, about: { ro: 'Prieteni la rând, pete ascunse și petrecerea din băltoacă.', en: 'Friends in a row, hidden spots and the puddle party.' } },
  { unit: 5, title: { ro: 'După ploaie', en: 'After the Rain' }, about: { ro: 'Băltoace peste tot: urme de lăbuțe, pete uriașe și pete care sar.', en: 'Puddles everywhere: paw prints, giant spots and spots that hop.' } },
  { unit: 6, title: { ro: 'Toamna în poiană', en: 'Autumn in the Meadow' }, about: { ro: 'Paie, pene și vopsea în blană, iar sub frunze se ascunde câte ceva.', en: 'Straw, feathers and paint in the fur, and things hiding under the leaves.' } },
  { unit: 7, title: { ro: 'Cina cea mare', en: 'The Big Supper' }, about: { ro: 'Unii mănâncă înainte de baie, alții cer încă o porție, și gemul e peste tot.', en: 'Some eat before the bath, some ask for more, and there is jam everywhere.' } },
  { unit: 8, title: { ro: 'Marea petrecere', en: 'The Great Party' }, about: { ro: 'Toată poiana vine la baie: de toate, pentru toți.', en: 'The whole meadow comes for a bath: a bit of everything, for everyone.' } },
];

/* ---------------- units 1 to 4: taught by hand ---------------- */

interface Row {
  title: Text;
  tip?: Text;
  friends: FriendPlan[];
  first?: number;
  last?: number;
  tray?: Tray;
  sun?: boolean;
  bubbles?: boolean | 'rain';
}

/** What a unit's levels share: the tray, how soon the hint comes, whether the foam blows bubbles. */
const SHARED: Record<number, { tray: Tray; hintSec: number; bubbles: boolean }> = {
  1: { tray: 'next', hintSec: 3, bubbles: false },
  2: { tray: 'all', hintSec: 5, bubbles: false },
  3: { tray: 'all', hintSec: 6, bubbles: true },
  4: { tray: 'all', hintSec: 7, bubbles: true },
};
/** Units 5 to 8. */
const LATER = { tray: 'all', hintSec: 8, bubbles: true } as const;

function unit(n: number, rows: Row[]): LevelDef[] {
  const u = SHARED[n] ?? LATER;
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    friends: r.friends,
    ...(r.first !== undefined ? { first: r.first } : {}),
    ...(r.last !== undefined ? { last: r.last } : {}),
    tray: r.tray ?? u.tray,
    hintSec: u.hintSec,
    ...(r.bubbles ?? u.bubbles ? { bubbles: r.bubbles ?? true } : {}),
    ...(r.sun ? { sun: true } : {}),
    // (four or five friends, each with a trouble of its own: a wrong pick or two more is still a fine evening)
    misses: n < 5 ? 2 : Math.max(2, r.friends.length - 1),
  }));
}

const { big, small } = SIZE;
const party: FriendPlan = { mud: MAX_SPOTS, r: small, party: true, wants: 1, choices: 2 };
const times = (n: number, plan: (k: number) => FriendPlan): FriendPlan[] => Array.from({ length: n }, (_, k) => plan(k));

const TAUGHT_LEVELS: LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Buretele', en: 'The Sponge' }, tip: { ro: 'Freacă petele de noroi cu buretele până se fac spumă. Poți și să le atingi de câteva ori.', en: 'Rub the mud spots with the sponge until they turn to foam. You can also tap them a few times.' },
      friends: [{ who: 'tup', mud: 3, r: big }], last: 1, tray: 'needed' },
    { title: { ro: 'Stropitoarea', en: 'The Watering Can' }, tip: { ro: 'Spuma se duce cu apă: ține stropitoarea deasupra ei.', en: 'Foam goes away with water: hold the watering can over it.' },
      friends: [{ mud: 3, r: big }], first: 1, last: 2, tray: 'needed' },
    { title: { ro: 'Burete, apoi apă', en: 'Sponge, Then Water' }, tip: { ro: 'Întâi buretele, apoi stropitoarea. Atinge pe tavă unealta de care ai nevoie.', en: 'First the sponge, then the watering can. Tap the tool you need on the tray.' },
      friends: [{ mud: 3, r: big }], last: 2, tray: 'needed' },
    { title: { ro: 'Prosopul', en: 'The Towel' }, tip: { ro: 'Șterge picăturile cu prosopul, până e uscat peste tot.', en: 'Wipe the drops away with the towel until all is dry.' },
      friends: [{ mud: 4, r: big }], first: 2, tray: 'needed' },
    { title: { ro: 'Baia toată', en: 'The Whole Bath' }, tip: { ro: 'Burete, apă, prosop: mereu în ordinea asta. Unealta potrivită te așteaptă pe tavă.', en: 'Sponge, water, towel: always in this order. The right tool waits on the tray.' },
      friends: [{ mud: 3, r: big }] },
    { title: { ro: 'Masa', en: 'Supper' }, tip: { ro: 'După baie vine foamea. Dă-i prietenului bunătatea din norișor.', en: 'After the bath comes hunger. Give your friend the treat in the bubble.' },
      friends: [{ mud: 3, r: big, wants: 1, choices: 1 }] },
    { title: { ro: 'Ce-ți dorești?', en: 'What Would You Like?' }, tip: { ro: 'Acum sunt două bunătăți pe tavă. Alege-o pe cea din norișor.', en: 'Now there are two treats on the tray. Pick the one in the bubble.' },
      friends: [{ mud: 4, wants: 1, choices: 2 }] },
    { title: { ro: 'Martinel cel năclăit', en: 'Muddy Martinel' }, tip: { ro: 'Martinel s-a tăvălit prin noroi. Fă-i toată baia, apoi dă-i de mâncare.', en: 'Martinel has rolled in the mud. Give him the whole bath, then feed him.' },
      friends: [{ who: 'martinel', mud: 7, wants: 1, choices: 2 }], tray: 'needed' },
  ]),
  ...unit(2, [
    { title: { ro: 'Toate uneltele', en: 'All the Tools' }, tip: { ro: 'De acum toate uneltele stau pe tavă. Alege-o tu pe cea bună.', en: 'From now on every tool is on the tray. You choose the right one.' },
      friends: [{ mud: 4, wants: 1, choices: 2 }] },
    { title: { ro: 'Peria', en: 'The Brush' }, tip: { ro: 'Frunzele și crenguțele prinse în blană ies cu peria.', en: 'Leaves and twigs caught in the fur come out with the brush.' },
      friends: [{ mud: 0, leaves: 4, wants: 1, choices: 2 }] },
    { title: { ro: 'Botic murdar', en: 'A Mucky Face' }, tip: { ro: 'Și-a băgat botul în noroi: fața e cea mai murdară. La masă sunt acum trei bunătăți; uită-te bine în norișor.', en: 'Nose first into the mud: the face is the muckiest. There are three treats at supper now; look closely at the bubble.' },
      friends: [{ mud: 4, at: 'head', wants: 1, choices: 3 }] },
    { title: { ro: 'Noroi și frunze', en: 'Mud and Leaves' }, tip: { ro: 'Noroi și frunze deodată: fiecare cu unealta ei.', en: 'Mud and leaves at once: each needs its own tool.' },
      friends: [{ mud: 3, leaves: 2, wants: 1, choices: 3 }] },
    { title: { ro: 'S-a rupt perna', en: 'The Burst Pillow' }, tip: { ro: 'S-a rupt perna și penele i-au rămas în blană: scoate-le cu peria. La masă, una din patru bunătăți e cea dorită.', en: 'The pillow burst and the feathers stayed in the fur: brush them out. At supper, one of the four treats is the one wished for.' },
      friends: [{ mud: 2, leaves: 4, fluff: 'feather', wants: 1, choices: 4 }] },
    { title: { ro: 'Pete mici', en: 'Little Spots' }, tip: { ro: 'Petele mici se ascund ușor. Caută-le peste tot.', en: 'Little spots hide easily. Look everywhere.' },
      friends: [{ mud: 6, leaves: 1, r: small, wants: 1, choices: 3 }] },
    { title: { ro: 'Doi prieteni', en: 'Two Friends' }, tip: { ro: 'Când un prieten e gata, vine următorul.', en: 'When one friend is done, the next one comes.' },
      friends: times(2, () => ({ mud: 4, leaves: 1, wants: 1, choices: 3 })) },
    { title: { ro: 'Trei năzdrăvani', en: 'Three Rascals' }, tip: { ro: 'Trei prieteni murdari, unul după altul. Fără grabă!', en: 'Three muddy friends, one after another. No hurry!' },
      friends: [{ mud: 5, leaves: 1, wants: 1, choices: 3 }, { mud: 5, leaves: 2, r: small, wants: 1, choices: 4 }, { mud: 4, leaves: 2, wants: 1, choices: 4 }] },
  ]),
  ...unit(3, [
    { title: { ro: 'Apune soarele', en: 'The Sun Goes Down' }, tip: { ro: 'Soarele coboară încet. Dacă termini înainte să apună, primești o stea.', en: 'The sun sinks slowly. Finish before it sets and you win a star.' },
      friends: [{ mud: 5, leaves: 1, wants: 1, choices: 3 }], sun: true, bubbles: false },
    { title: { ro: 'Baloane de săpun', en: 'Soap Bubbles' }, tip: { ro: 'Din spumă se ridică baloane. Sparge-le pentru puncte: unele ascund o piatră prețioasă.', en: 'Bubbles rise from the foam. Pop them for points: some hide a gem.' },
      friends: [{ mud: 6, leaves: 1, wants: 1, choices: 3 }] },
    { title: { ro: 'Noroi uscat', en: 'Dried Mud' }, tip: { ro: 'Noroiul uscat e încăpățânat: freacă-l mai mult cu buretele.', en: 'Dried mud is stubborn: rub it longer with the sponge.' },
      friends: [{ mud: 5, tough: 3, leaves: 1, wants: 1, choices: 3 }] },
    { title: { ro: 'Seara în doi', en: 'Evening for Two' },
      friends: times(2, () => ({ mud: 4, tough: 1, leaves: 1, wants: 1, choices: 3 })), sun: true },
    { title: { ro: 'Frunziș', en: 'Leaf Pile' },
      friends: [{ mud: 3, leaves: 5, r: small, wants: 1, choices: 4 }] },
    { title: { ro: 'Întâi masa', en: 'Supper First' }, tip: { ro: 'E tare flămând: întâi mănâncă, apoi vine baia. Petele sunt mărunte de tot, caută-le peste tot.', en: 'So very hungry: supper comes first, then the bath. The spots are tiny, so look everywhere.' },
      friends: [{ mud: 7, leaves: 1, r: 0.17, early: true, wants: 1, choices: 4 }], sun: true },
    { title: { ro: 'Trei la apus', en: 'Three at Sunset' },
      friends: times(3, () => ({ mud: 4, tough: 2, leaves: 1, wants: 1, choices: 3 })), sun: true },
    { title: { ro: 'Seara cea mare', en: 'The Big Evening' }, tip: { ro: 'Patru prieteni înainte de apus. Ia-i pe rând și sparge baloanele din mers.', en: 'Four friends before sunset. Take them one by one and pop the bubbles as you go.' },
      friends: [{ mud: 5, tough: 2, leaves: 1, wants: 1, choices: 4 }, { mud: 4, leaves: 3, wants: 1, choices: 4 }, { mud: 6, tough: 2, leaves: 1, r: small, wants: 1, choices: 4 }, { mud: 5, tough: 3, leaves: 2, wants: 1, choices: 4 }], sun: true },
  ]),
  ...unit(4, [
    { title: { ro: 'Două bunătăți', en: 'Two Treats' }, tip: { ro: 'Unii prieteni cer două bunătăți. Dă-le pe rând, în ordinea din norișor.', en: 'Some friends ask for two treats. Give them one by one, in the order the bubble shows.' },
      friends: [{ mud: 4, leaves: 1, wants: 2, choices: 3 }] },
    { title: { ro: 'Pete ascunse', en: 'Hidden Spots' }, tip: { ro: 'Unele pete se văd abia după prima clătire. Ia din nou buretele!', en: 'Some spots show only after the first rinse. Take the sponge again!' },
      friends: [{ mud: 3, hidden: 2, leaves: 1, wants: 1, choices: 3 }] },
    { title: { ro: 'Petrecerea din băltoacă', en: 'The Puddle Party' }, tip: { ro: 'Stropi mărunți peste tot! Se curăță dintr-o atingere și aduc puncte duble.', en: 'Little splashes everywhere! One touch cleans each, and they score double.' },
      friends: [party] },
    { title: { ro: 'Patru la rând', en: 'Four in a Row' },
      friends: times(4, () => ({ mud: 4, leaves: 1, wants: 1, choices: 3 })), sun: true },
    { title: { ro: 'Ascunse și flămânzi', en: 'Hidden and Hungry' },
      friends: times(2, () => ({ mud: 3, hidden: 2, leaves: 1, wants: 2, choices: 4 })) },
    { title: { ro: 'Trei petreceri', en: 'Three Parties' },
      friends: times(3, () => party) },
    { title: { ro: 'Cinci prieteni', en: 'Five Friends' },
      friends: times(5, (k) => ({ mud: 3, leaves: 1, wants: 1 + (k % 2), choices: 4 })), sun: true },
    { title: { ro: 'Seara cea plină', en: 'The Busiest Evening' }, tip: { ro: 'De toate: noroi uscat, pete ascunse, două bunătăți și două petreceri. Pe rând, cu răbdare.', en: 'A bit of everything: dried mud, hidden spots, two treats and two parties. One at a time, patiently.' },
      friends: [{ mud: 5, tough: 2, leaves: 1, wants: 1, choices: 4 }, { mud: 3, hidden: 2, leaves: 2, wants: 2, choices: 4 }, party, { mud: 4, hidden: 2, tough: 2, leaves: 1, wants: 2, choices: 4 }, party], sun: true },
  ]),
];

/* ---------------- units 5 to 8: a little story each ---------------- */

/** The spots of a friend's plan, as the game will lay them. */
export const planSpots = (f: FriendPlan): number => layOf(f).all;

/** Mud, and a treat to choose from four (three in a unit's first baths): what the later friends have, and whatever makes each its own. */
const bath = (mud: number, more: Partial<FriendPlan> = {}): FriendPlan => ({ mud, wants: 1, choices: 4, ...more });

const TOLD_LEVELS: LevelDef[] = [
  ...unit(5, [
    { title: { ro: 'Direct în baltă', en: 'Straight into the Puddle' }, tip: { ro: 'A sărit în baltă cu amândouă picioarele: tot noroiul e pe jos, pe burtică.', en: 'Both feet first into the puddle: all the mud is down on the tummy.' },
      friends: [bath(5, { at: 'belly', tough: 2, choices: 3 })] },
    { title: { ro: 'Iar tu?', en: 'You Again?' }, tip: { ro: 'Abia l-ai spălat și a alunecat iar în baltă! Nu-i nimic, îl speli din nou.', en: 'You have only just washed them, and back they slip into the puddle! Never mind, wash them again.' },
      friends: [bath(4, { choices: 3 }), bath(3, { again: true, leaves: 1, choices: 3 })] },
    { title: { ro: 'Urme de lăbuțe', en: 'Paw Prints' }, tip: { ro: 'Un pui năstrușnic a alergat peste ei cu lăbuțele murdare. Șterge fiecare urmă!', en: 'A cheeky pup ran all over them with muddy paws. Wipe off every print!' },
      friends: times(2, () => bath(5, { dirt: 'paw', choices: 3 })) },
    { title: { ro: 'Pata uriașă', en: 'The Giant Spot' }, tip: { ro: 'O pată cât toată burtica! Freac-o îndelung, până se face un munte de spumă.', en: 'A spot as big as a tummy! Rub it well, until it is a mountain of foam.' },
      friends: [bath(1, { giant: true, leaves: 3 }), bath(3, { giant: true, leaves: 1 })] },
    { title: { ro: 'Cineva a început deja', en: 'Somebody Started Already' }, tip: { ro: 'Cineva i-a spălat pe jumătate. Uită-te bine: unde e noroi, unde e spumă și unde sunt doar picături?', en: 'Somebody has washed them halfway. Look well: where is mud, where is foam and where are only drops?' },
      friends: [bath(6, { started: [2, 2] }), bath(6, { started: [3, 1], leaves: 1 }), bath(4, { started: [1, 2] })] },
    { title: { ro: 'Pete săltărețe', en: 'Hopping Spots' }, tip: { ro: 'Petele astea se joacă: când le speli, sar în alt loc. Caută-le și mergi după ele!', en: 'These spots like to play: when you wash one, it hops somewhere else. Find it and go after it!' },
      friends: [bath(3, { hop: true }), bath(4, { hop: true }), bath(4, { hop: true, leaves: 1 })] },
    { title: { ro: 'Toți cinci în aceeași baltă', en: 'All Five in One Puddle' }, tip: { ro: 'Țup, Oac, Mimi, Ilinca și Martinel au sărit împreună. Fiecare are doar câteva pete.', en: 'Țup, Oac, Mimi, Ilinca and Martinel jumped in together. Each has only a few spots.' },
      friends: [bath(3, { who: 'tup' }), bath(3, { who: 'oac' }), bath(2, { who: 'mimi', leaves: 1 }), bath(3, { who: 'ilinca' }), bath(3, { who: 'martinel', leaves: 1 })] },
    { title: { ro: 'Băltoaca cea mare', en: 'The Big Puddle' }, tip: { ro: 'Pete uriașe, urme de lăbuțe și pete săltărețe. Iar ultimul s-a mai tăvălit o dată!', en: 'Giant spots, paw prints and hopping spots. And the last one went back for another roll!' },
      friends: [bath(2, { giant: true, leaves: 2 }), bath(5, { dirt: 'paw' }), bath(4, { hop: true }), bath(5, { at: 'belly', tough: 2 }), bath(3, { again: true, leaves: 1 })] },
  ]),
  ...unit(6, [
    { title: { ro: 'Un pui de somn în căpiță', en: 'A Nap in the Haystack' }, tip: { ro: 'Au dormit în fân și s-au umplut de paie. Peria le scoate pe toate.', en: 'They slept in the hay and are full of straw. The brush takes it all out.' },
      friends: [bath(1, { leaves: 5, fluff: 'straw', choices: 3 }), bath(2, { leaves: 4, fluff: 'straw', choices: 3 })] },
    { title: { ro: 'Vopsea peste tot', en: 'Paint Everywhere' }, tip: { ro: 'Au vopsit gardul… și pe ei! Pete albastre, mov și galbene: toate se spală ca noroiul.', en: 'They painted the fence… and themselves! Blue, purple and yellow spots: all of them wash off like mud.' },
      friends: times(2, () => bath(5, { dirt: 'paint', choices: 3 })), sun: true },
    { title: { ro: 'A dormit pe o parte', en: 'Asleep on One Side' }, tip: { ro: 'Unul a dormit pe partea stângă, altul pe dreapta: doar o jumătate e murdară.', en: 'One slept on the left side, another on the right: only one half is dirty.' },
      friends: [bath(3, { at: 'left', leaves: 2 }), bath(3, { at: 'right', leaves: 2 }), bath(3, { at: 'left', leaves: 1 })] },
    { title: { ro: 'Ce e sub frunze?', en: 'What Is under the Leaves?' }, tip: { ro: 'Scoate frunza cu peria și vezi ce ascunde: poate o pată de noroi!', en: 'Brush the leaf away and see what it hides: maybe a mud spot!' },
      friends: [bath(1, { leaves: 4, under: 3 }), bath(1, { leaves: 5, under: 3 })], sun: true },
    { title: { ro: 'De-a v-ați ascunselea', en: 'Hide and Seek' }, tip: { ro: 'Se vede o singură pată. Clătește-o și uite cine mai era ascuns!', en: 'Only one spot can be seen. Rinse it and look who else was hiding!' },
      friends: [bath(1, { hidden: 4 }), bath(1, { hidden: 5 }), bath(1, { hidden: 4 })] },
    { title: { ro: 'Bătaie cu perne', en: 'Pillow Fight' }, tip: { ro: 'S-au bătut cu perne și zboară pene peste tot. Scoate-le din blană cu peria!', en: 'They had a pillow fight, and feathers are flying. Brush them out of the fur!' },
      friends: [bath(1, { leaves: 6, fluff: 'feather' }), bath(2, { leaves: 5, fluff: 'feather' }), bath(2, { leaves: 5, fluff: 'feather' }), bath(1, { leaves: 5, fluff: 'feather' })], sun: true },
    { title: { ro: 'Ziua ghindelor', en: 'Acorn Day' }, tip: { ro: 'Astăzi toți vor același lucru: câte o ghindă. O găsești din prima?', en: 'Today they all want the same thing: an acorn. Can you find it straight away?' },
      friends: [bath(5, { tough: 2, foods: ['acorn'] }), bath(4, { leaves: 2, foods: ['acorn'] }), bath(5, { r: small, foods: ['acorn'] }), bath(4, { leaves: 1, foods: ['acorn'] })] },
    { title: { ro: 'Furtuna de frunze', en: 'The Leaf Storm' }, tip: { ro: 'Vântul a suflat frunze și paie peste toți. Uită-te și ce se ascunde sub ele!', en: 'The wind blew leaves and straw over everyone. Look at what hides under them too!' },
      friends: [bath(0, { leaves: 5, under: 3 }), bath(3, { at: 'right', leaves: 3 }), bath(1, { hidden: 4, leaves: 2 }), bath(1, { leaves: 6, fluff: 'straw' })], sun: true },
  ]),
  ...unit(7, [
    { title: { ro: 'Gem pe mustăți', en: 'Jam on the Whiskers' }, tip: { ro: 'După masă rămâne gem lângă gură. Ia iar buretele și mai spală puțin!', en: 'After supper there is jam round the mouth. Take the sponge again and wash a little more!' },
      friends: [bath(4, { crumbs: 2, choices: 3 }), bath(4, { crumbs: 2, choices: 3 })] },
    { title: { ro: 'Încă unul la fel!', en: 'Another One, Please!' }, tip: { ro: 'Un morcov… și încă un morcov! Uită-te în norișor: aceeași bunătate, de două ori.', en: 'A carrot… and another carrot! Look at the little cloud: the same treat, twice.' },
      friends: [bath(5, { foods: ['carrot', 'carrot'], choices: 3 }), bath(5, { leaves: 1, foods: ['apple', 'apple'], choices: 3 })], sun: true },
    { title: { ro: 'Cine mănâncă primul?', en: 'Who Eats First?' }, tip: { ro: 'Unii sunt așa de flămânzi că mănâncă înainte de baie. Uită-te dacă au norișor când vin.', en: 'Some are so hungry that they eat before the bath. See if they come with a little cloud.' },
      friends: [bath(4, { early: true }), bath(4, { leaves: 1 }), bath(5, { early: true, leaves: 1 })] },
    { title: { ro: 'S-a răsturnat oala cu gem', en: 'The Jam Pot Tipped Over' }, tip: { ro: 'Gem de căpșuni pe urechi, pe burtă, peste tot! E lipicios: freacă mai mult unde nu se ia.', en: 'Strawberry jam on the ears, on the tummy, all over! It is sticky: rub longer where it will not budge.' },
      friends: times(3, () => bath(5, { dirt: 'jam', tough: 2, wants: 2 })), sun: true },
    { title: { ro: 'Fiecare cu pofta lui', en: 'To Each Their Own Treat' }, tip: { ro: 'Țup vrea morcov, Martinel căpșună, Ilinca ghindă, iar Oac un măr. Ghicești înainte să vezi norișorul?', en: 'Țup wants a carrot, Martinel a strawberry, Ilinca an acorn and Oac an apple. Can you guess before you see the little cloud?' },
      friends: [bath(5, { who: 'tup', foods: ['carrot'] }), bath(5, { who: 'martinel', foods: ['berry'], leaves: 1 }), bath(4, { who: 'ilinca', foods: ['acorn'], leaves: 1 }), bath(5, { who: 'oac', foods: ['apple'], leaves: 1 })] },
    { title: { ro: 'Martinel vine iar la masă', en: 'Martinel Is Back for More' }, tip: { ro: 'Martinel s-a spălat, a mâncat… și se întoarce flămând! De două ori!', en: 'Martinel has washed and eaten… and comes back hungry! Twice!' },
      friends: [bath(6, { who: 'martinel', leaves: 1, crumbs: 2 }), bath(4, { again: true, early: true, wants: 2, crumbs: 2 }), bath(3, { again: true, early: true, wants: 2, crumbs: 3 })], sun: true },
    { title: { ro: 'Clătita cu gem', en: 'The Jam Pancake' }, tip: { ro: 'S-au așezat pe clătite! Câte o pată uriașă de gem pe fiecare burtică, și gem lângă gură.', en: 'They sat down on the pancakes! A giant jam spot on every tummy, and jam round every mouth.' },
      friends: [bath(3, { giant: true, dirt: 'jam', crumbs: 2 }), bath(3, { giant: true, dirt: 'jam', leaves: 1, crumbs: 2 }), bath(4, { giant: true, dirt: 'jam', crumbs: 3 })] },
    { title: { ro: 'Ospățul', en: 'The Feast' }, tip: { ro: 'Unii mănâncă întâi, alții cer de două ori, și gemul e peste tot. Poftă bună!', en: 'Some eat first, some ask twice, and there is jam everywhere. Enjoy your meal!' },
      friends: [bath(5, { early: true, crumbs: 2 }), bath(5, { leaves: 1, foods: ['berry', 'berry'] }), bath(5, { dirt: 'jam', tough: 2, wants: 2 }), bath(5, { leaves: 1, wants: 2, crumbs: 3 })], sun: true },
  ]),
  ...unit(8, [
    { title: { ro: 'Ploaie de petale', en: 'A Shower of Petals' }, tip: { ro: 'Au aruncat petale la petrecere și le-au rămas în blană. Peria le scoate ușor.', en: 'They threw petals at the party, and the petals stayed in their fur. The brush takes them out.' },
      friends: [bath(2, { leaves: 5, fluff: 'petal' }), bath(3, { leaves: 5, fluff: 'petal' })] },
    { title: { ro: 'Baia cu o mie de baloane', en: 'A Thousand Bubbles' }, tip: { ro: 'Din fiecare pată de spumă se ridică un balon. Poc, poc, poc!', en: 'A bubble rises from every spot of foam. Pop, pop, pop!' },
      friends: times(3, () => bath(5)), bubbles: 'rain', sun: true },
    { title: { ro: 'Stropi de curcubeu', en: 'Rainbow Splashes' }, tip: { ro: 'Stropi colorați peste tot, de la artificiile de vopsea. Se curăță dintr-o atingere!', en: 'Coloured splashes everywhere from the paint fireworks. One touch cleans each!' },
      friends: times(3, () => ({ ...party, dirt: 'paint' as const })) },
    { title: { ro: 'Urmele merg singure', en: 'The Walking Paw Prints' }, tip: { ro: 'Urmele astea de lăbuțe fac pași! Când le speli, pornesc în altă parte.', en: 'These paw prints can walk! When you wash one, off it goes somewhere else.' },
      friends: [bath(4, { dirt: 'paw', hop: true }), bath(4, { dirt: 'paw', hop: true }), bath(5, { dirt: 'paw', hop: true })], sun: true },
    { title: { ro: 'Trei băi neterminate', en: 'Three Unfinished Baths' }, tip: { ro: 'Primul e numai spumă, al doilea e doar ud, iar al treilea abia începe. Ce îi trebuie fiecăruia?', en: 'The first is all foam, the second is only wet, and the third has just begun. What does each one need?' },
      friends: [bath(6, { started: [6, 0], wants: 2 }), bath(6, { started: [0, 6], wants: 2 }), bath(5, { started: [2, 0], leaves: 2, under: 1, wants: 2 })] },
    { title: { ro: 'Fețe pictate', en: 'Painted Faces' }, tip: { ro: 'La petrecere s-au pictat pe față. Acum e gata joaca: fețele curate, apoi la masă!', en: 'They painted their faces for the party. Now playtime is over: clean faces, then supper!' },
      friends: (['tup', 'martinel', 'oac', 'ilinca'] as const).map((who) => bath(5, { who, at: 'head', dirt: 'paint' })), sun: true },
    { title: { ro: 'Cinci năzbâtii', en: 'Five Bits of Mischief' }, tip: { ro: 'Pene, vopsea, paie, gem și urme de lăbuțe: fiecare a făcut altă năzbâtie.', en: 'Feathers, paint, straw, jam and paw prints: each has been up to something else.' },
      friends: [bath(1, { leaves: 4, fluff: 'feather' }), bath(4, { dirt: 'paint' }), bath(1, { leaves: 4, fluff: 'straw' }), bath(4, { dirt: 'jam', crumbs: 1 }), bath(4, { dirt: 'paw' })] },
    { title: { ro: 'Petrecerea tuturor', en: 'Everybody’s Party' }, tip: { ro: 'Toată poiana, cu tot ce ai văzut: petale, pete uriașe, pete săltărețe, două petreceri și baloane.', en: 'The whole meadow, with everything you have seen: petals, giant spots, hopping spots, two parties and bubbles.' },
      friends: [bath(2, { leaves: 4, fluff: 'petal' }), { ...party, dirt: 'paint' }, bath(3, { giant: true, leaves: 2, wants: 2 }), bath(4, { hop: true, crumbs: 2 }), party], bubbles: 'rain', sun: true },
  ]),
];

export const LEVELS: readonly LevelDef[] = [
  ...TAUGHT_LEVELS,
  ...TOLD_LEVELS,
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
