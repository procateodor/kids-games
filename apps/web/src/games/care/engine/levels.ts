import { MAX_SPOTS, SIZE } from './game';
import type { FriendPlan, LevelDef, Text, Tray } from './types';

/**
 * The path: 8 units of 8 baths, the last of each its boss. Units 1 to 4 teach, one thing a level: the bath itself
 * with the tray offering the right tool (the sponge, the water, the towel, a treat after), then choosing the tool
 * (the brush, more treats to choose from, more friends), then the evening (a sun that sets, soap bubbles, dried
 * mud), then the busy evening (two treats, hidden spots, the puddle party). Units 5 to 8 are built by `grown` from a
 * few numbers each: which of those ideas are in the mix and how many spots there are, a little more every level.
 * A level fixes how many friends come and what is on them; who they are, where the spots lie and what they ask for
 * come from the run's seed.
 */
export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Baia', en: 'The Bath' }, about: { ro: 'Burete, apă, prosop, apoi ceva bun.', en: 'Sponge, water, towel, then a treat.' } },
  { unit: 2, title: { ro: 'Alege unealta', en: 'Choose the Tool' }, about: { ro: 'Toate uneltele sunt pe tavă: tu o alegi pe cea bună.', en: 'Every tool is on the tray: you choose the right one.' } },
  { unit: 3, title: { ro: 'Seara în poiană', en: 'Evening in the Meadow' }, about: { ro: 'Soarele apune, spuma face baloane și noroiul s-a uscat.', en: 'The sun sets, the foam blows bubbles and the mud has dried.' } },
  { unit: 4, title: { ro: 'O seară plină', en: 'A Busy Evening' }, about: { ro: 'Prieteni la rând, pete ascunse și petrecerea din băltoacă.', en: 'Friends in a row, hidden spots and the puddle party.' } },
  { unit: 5, title: { ro: 'După ploaie', en: 'After the Rain' }, about: { ro: 'Băltoace peste tot: noroi mult, uneori uscat, și frunze ude.', en: 'Puddles everywhere: lots of mud, some of it dried, and wet leaves.' } },
  { unit: 6, title: { ro: 'Toamna în poiană', en: 'Autumn in the Meadow' }, about: { ro: 'Frunze în blană, pete mărunte și pete care se ascund.', en: 'Leaves in the fur, little spots and spots that hide.' } },
  { unit: 7, title: { ro: 'Cina cea mare', en: 'The Big Supper' }, about: { ro: 'Toți vor câte două bunătăți, iar soarele apune.', en: 'Everyone wants two treats, and the sun is setting.' } },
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
  bubbles?: boolean;
}

/** What a unit's levels share: the tray, how soon the hint comes, whether the foam blows bubbles. */
const TAUGHT: Record<number, { tray: Tray; hintSec: number; bubbles: boolean }> = {
  1: { tray: 'next', hintSec: 3, bubbles: false },
  2: { tray: 'all', hintSec: 5, bubbles: false },
  3: { tray: 'all', hintSec: 6, bubbles: true },
  4: { tray: 'all', hintSec: 7, bubbles: true },
};

function unit(n: number, rows: Row[]): LevelDef[] {
  const u = TAUGHT[n]!;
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
    ...(r.bubbles ?? u.bubbles ? { bubbles: true } : {}),
    ...(r.sun ? { sun: true } : {}),
    misses: 2,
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
    { title: { ro: 'Trei bunătăți', en: 'Three Treats' }, tip: { ro: 'Trei bunătăți pe tavă. Uită-te bine în norișor.', en: 'Three treats on the tray. Look closely at the bubble.' },
      friends: [{ mud: 4, wants: 1, choices: 3 }] },
    { title: { ro: 'Noroi și frunze', en: 'Mud and Leaves' }, tip: { ro: 'Noroi și frunze deodată: fiecare cu unealta ei.', en: 'Mud and leaves at once: each needs its own tool.' },
      friends: [{ mud: 3, leaves: 2, wants: 1, choices: 3 }] },
    { title: { ro: 'Patru bunătăți', en: 'Four Treats' }, tip: { ro: 'Patru bunătăți, una singură e cea dorită.', en: 'Four treats, and only one is the one wished for.' },
      friends: [{ mud: 4, leaves: 1, wants: 1, choices: 4 }] },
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
    { title: { ro: 'Mărunțișuri', en: 'Tiny Spots' },
      friends: [{ mud: 7, leaves: 1, r: 0.17, wants: 1, choices: 4 }], sun: true },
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

/* ---------------- units 5 to 8: grown from a few numbers ---------------- */

/** The ideas a grown level may mix (each was taught in units 2 to 4). */
export type Idea = 'tough' | 'leaves' | 'hidden' | 'two' | 'small' | 'party';

export interface Growth {
  unit: number;
  /** The ideas in the unit's mix: a level takes one, then two, then three of them in turn; the boss takes all. */
  ideas: readonly Idea[];
  /** The spots of the first level and of the boss, all friends together: every level has a few more than the last. */
  spots: readonly [number, number];
  /** The most spots on one friend: more than that and another friend comes. */
  perFriend: number;
  /** The sun sets on every other level and on the boss. */
  sun: boolean;
  /** The boss's name. */
  boss: Text;
}

export const GROWTH: readonly Growth[] = [
  { unit: 5, ideas: ['tough', 'leaves'], spots: [6, 20], perFriend: 6, sun: false, boss: { ro: 'Băltoaca cea mare', en: 'The Big Puddle' } },
  { unit: 6, ideas: ['leaves', 'hidden', 'small'], spots: [9, 24], perFriend: 6, sun: true, boss: { ro: 'Furtuna de frunze', en: 'The Leaf Storm' } },
  { unit: 7, ideas: ['two', 'tough', 'hidden'], spots: [12, 27], perFriend: 7, sun: true, boss: { ro: 'Ospățul', en: 'The Feast' } },
  { unit: 8, ideas: ['party', 'two', 'small', 'hidden', 'tough', 'leaves'], spots: [14, 30], perFriend: 7, sun: true, boss: { ro: 'Petrecerea tuturor', en: 'Everybody’s Party' } },
];

const IDEA: Record<Idea, Text> = {
  tough: { ro: 'noroi uscat', en: 'dried mud' },
  leaves: { ro: 'frunze', en: 'leaves' },
  hidden: { ro: 'pete ascunse', en: 'hidden spots' },
  two: { ro: 'două bunătăți', en: 'two treats' },
  small: { ro: 'pete mici', en: 'little spots' },
  party: { ro: 'petrecere', en: 'a party' },
};

/** „1 pată”, „12 pete”, „20 de pete” (the rule of kit/strings.ts, which an engine does not import). */
const roSpots = (n: number): string => (n === 1 ? '1 pată' : n % 100 >= 1 && n % 100 <= 19 ? `${n} pete` : `${n} de pete`);
const enSpots = (n: number): string => `${n} ${n === 1 ? 'spot' : 'spots'}`;
const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const list = (words: string[], and: string): string => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} ${and} ${words[words.length - 1]}`);

/** The spots of a friend's plan, as the game will lay them. */
export const planSpots = (f: FriendPlan): number => Math.min(MAX_SPOTS, f.mud + (f.hidden ?? 0) + (f.leaves ?? 0));

/** One grown level: `i` from 0 (the unit's first) to 7 (its boss). */
export function grown(g: Growth, i: number): LevelDef {
  const boss = i === 7;
  const n = g.ideas.length;
  const count = boss ? n : Math.min(n, 1 + Math.floor(i / 3));
  const ideas: Idea[] = [];
  for (let k = 0; k < count; k++) ideas.push(g.ideas[(i + k) % n]!);
  const has = (idea: Idea) => ideas.includes(idea);

  const total = Math.round(g.spots[0] + ((g.spots[1] - g.spots[0]) * i) / 7);
  const friendCount = Math.ceil(total / g.perFriend);
  const friends: FriendPlan[] = [];
  for (let k = 0; k < friendCount; k++) {
    // the last friend of a party level brings the party; so does the middle one of a boss with many friends
    if (has('party') && (k === friendCount - 1 || (boss && friendCount > 3 && k === 1))) { friends.push(party); continue; }
    const spots = Math.floor(total / friendCount) + (k < total % friendCount ? 1 : 0);
    const leaves = Math.min(spots - 2, (k % 2) + (has('leaves') ? 2 : 0));
    const hidden = has('hidden') ? Math.min(2, spots - leaves - 2) : 0;
    const mud = spots - leaves - hidden;
    friends.push({
      mud,
      ...(leaves ? { leaves } : {}),
      ...(hidden ? { hidden } : {}),
      ...(has('tough') ? { tough: Math.ceil(mud / 2) } : {}),
      ...(has('small') ? { r: small } : {}),
      wants: has('two') ? 2 : 1,
      choices: i < 3 ? 3 : 4,
    });
  }
  const sum = friends.reduce((a, f) => a + planSpots(f), 0);
  const words = (loc: 'ro' | 'en') => (boss ? g.boss[loc] : cap(list(ideas.map((idea) => IDEA[idea][loc]), loc === 'ro' ? 'și' : 'and')));
  return {
    id: `u${g.unit}-${i + 1}`,
    unit: g.unit,
    index: i + 1,
    ...(boss ? { boss: true } : {}),
    title: { ro: `${words('ro')} · ${roSpots(sum)}`, en: `${words('en')} · ${enSpots(sum)}` },
    friends,
    tray: 'all',
    hintSec: 8,
    bubbles: true,
    ...(g.sun && (boss || i % 2 === 1) ? { sun: true } : {}),
    misses: 2,
  };
}

export const LEVELS: readonly LevelDef[] = [
  ...TAUGHT_LEVELS,
  ...GROWTH.flatMap((g) => Array.from({ length: 8 }, (_, i) => grown(g, i))),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
