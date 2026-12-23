import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import type { SlotId } from '../engine/data';
import type { StatId } from '../engine/types';

/** The camp's words (D-199), Romanian first, English second: fetched with the camp's screens, not with the match. */
export interface CampStrings {
  tabs: { label: string; champion: string; gear: string; shop: string; trophies: string };
  coins: (n: number) => string;
  level: (n: number) => string;
  xp: (have: number, need: number) => string;
  top: string;
  stat: Record<StatId, { name: string; about: string }>;
  fromGear: (n: number) => string;
  balance: (n: number) => string;
  breath: (n: number) => string;
  points: (n: number) => string;
  noPoints: string;
  add: (stat: string) => string;
  added: (stat: string, value: number) => string;
  suggest: string;
  suggestAbout: string;
  redo: (price: number) => string;
  redoAbout: string;
  redone: string;
  look: { open: string; shut: string; animal: string; colours: string; pattern: string; nick: string; first: string; second: string; prev: (what: string) => string; next: (what: string) => string; gifts: (a: string, b: string) => string };
  palettes: readonly string[];
  patterns: readonly string[];
  slot: Record<SlotId, string>;
  /** A thing's name from its slot and its tier. */
  item: (slot: SlotId, tier: number) => string;
  gives: (parts: readonly string[]) => string;
  worn: string;
  bare: string;
  wear: (name: string) => string;
  wearing: string;
  takeOff: (name: string) => string;
  nothingYet: string;
  shopAbout: string;
  price: (n: number) => string;
  buy: (name: string, price: number) => string;
  bought: (name: string) => string;
  /** The shop's hats: the shelf's name, each hat by its place (id - 1), what they are for. */
  hats: { slot: string; name: readonly string[]; about: string; champion: (name: string) => string };
  why: { owned: string; league: (n: number) => string; level: (n: number) => string; coins: (n: number) => string };
  trophies: { won: (n: number) => string; league: (n: number) => string; champion: string; move: string; stars: (n: number, of: number) => string; notYet: string; unknown: string; beaten: string; road: string; match: (n: number, stars: number) => string; all: string };
}

const TIER_RO = ['de Trestie', 'de Frunză', 'de Cer', 'de Prună', 'de Jar', 'de Zmeură', 'de Aur', 'de Lună'];
const TIER_EN = ['Reed', 'Leaf', 'Sky', 'Plum', 'Ember', 'Berry', 'Golden', 'Moon'];
const SLOT_RO: Record<SlotId, string> = { noodle: 'Tub moale', helmet: 'Cască', chest: 'Vestă', gloves: 'Mănuși', boots: 'Ghete', charm: 'Talisman' };
const SLOT_EN: Record<SlotId, string> = { noodle: 'Noodle', helmet: 'Helmet', chest: 'Chest pad', gloves: 'Gloves', boots: 'Boots', charm: 'Charm' };

export const CAMP_STRINGS: Record<Locale, CampStrings> = {
  ro: {
    tabs: { label: 'Tabăra', champion: 'Campion', gear: 'Echipament', shop: 'Prăvălie', trophies: 'Trofee' },
    coins: (n) => roCount(n, 'bănuț', 'bănuți'),
    level: (n) => `Nivelul ${n}`,
    xp: (have, need) => `Experiență: ${have} din ${need}`,
    top: 'Nivelul cel mai înalt',
    stat: {
      str: { name: 'Putere', about: 'Ghionturile tale iau mai mult echilibru.' },
      agi: { name: 'Agilitate', about: 'Rivalul te nimerește mai greu. Cel mai agil mută primul.' },
      skl: { name: 'Îndemânare', about: 'Ghionturile tale reușesc mai des.' },
      grd: { name: 'Stabilitate', about: 'Ai mai mult echilibru.' },
      sta: { name: 'Rezistență', about: 'Ai mai mult suflu și te odihnești mai bine.' },
      cha: { name: 'Farmec', about: 'Saluturile reușesc mai des și premiile sunt mai mari.' },
    },
    fromGear: (n) => `+${n} din echipament`,
    balance: (n) => `Echilibru ${n}`,
    breath: (n) => `Suflu ${n}`,
    points: (n) => `${roCount(n, 'punct', 'puncte')} de pus`,
    noPoints: 'Câștigi 3 puncte la fiecare nivel nou.',
    add: (stat) => `Pune un punct la ${stat}`,
    added: (stat, value) => `${stat}: ${value}`,
    suggest: 'Sugerează',
    suggestAbout: 'Pune punctele rămase acolo unde campionul e mai slab.',
    redo: (price) => `Ia punctele înapoi (${roCount(price, 'bănuț', 'bănuți')})`,
    redoAbout: 'Primești toate punctele înapoi și le pui din nou cum vrei.',
    redone: 'Ai toate punctele înapoi.',
    look: {
      open: 'Schimbă înfățișarea', shut: 'Gata cu înfățișarea', animal: 'Animal', colours: 'Culori', pattern: 'Model', nick: 'Poreclă', first: 'Primul cuvânt', second: 'Al doilea cuvânt',
      prev: (what) => `${what}: cel dinainte`, next: (what) => `${what}: următorul`, gifts: (a, b) => `+1 ${a}, +1 ${b}`,
    },
    palettes: ['Natural', 'Soare', 'Zmeură', 'Cer', 'Mentă', 'Prună'],
    patterns: ['Simplu', 'Buline', 'Dungi', 'Stea'],
    slot: SLOT_RO,
    item: (slot, tier) => `${SLOT_RO[slot]} ${TIER_RO[tier] ?? ''}`.trim(),
    gives: (parts) => parts.join(', '),
    worn: 'Porți',
    bare: 'nimic',
    wear: (name) => `Poartă: ${name}`,
    wearing: 'Îl porți',
    takeOff: (name) => `Scoate: ${name}`,
    nothingYet: 'Încă nu ai nimic aici. Vezi prăvălia.',
    shopAbout: 'Plătești cu bănuții câștigați în meciuri, la prețul afișat. Raftul crește cu fiecare ligă; nimic nu e la întâmplare.',
    price: (n) => `${n}`,
    buy: (name, price) => `Cumpără ${name} cu ${roCount(price, 'bănuț', 'bănuți')}`,
    bought: (name) => `Ai cumpărat ${name} și îl porți.`,
    hats: {
      slot: 'Pălării',
      name: ['Pălărie de Paie', 'Bereta lui Măcăilă', 'Toca lui Făinuță', 'Nufărul lui Oac', 'Frunza lui Ghimpilă', 'Casca Meșterului Rozică', 'Borcanul lui Martinel', 'Ghinda lui Ronțăilă', 'Steaua lui Sclipici', 'Toca Luminiței', 'Norișorul lui Nori', 'Luna Argintiei', 'Coroana lui Cornel'],
      about: 'De frumusețe: nu schimbă nimic în meci.',
      champion: (name) => `După ce câștigi cu ${name}`,
    },
    why: { owned: 'Îl ai deja', league: (n) => `Se deschide în Liga ${n}`, level: (n) => `Cere nivelul ${n}`, coins: (n) => `Îți mai trebuie ${roCount(n, 'bănuț', 'bănuți')}` },
    trophies: {
      won: (n) => `Ligi câștigate: ${n} din 12`, league: (n) => `Liga ${n}`, champion: 'Campion', move: 'Mișcarea lui', stars: (n, of) => `${n} din ${of} stele`, notYet: 'Încă n-ai ajuns aici.',
      unknown: 'Îl cunoști când ajungi la el.', beaten: 'Ligă câștigată', road: 'Meciurile ligii', match: (n, stars) => `Meciul ${n}: ${roCount(stars, 'stea', 'stele')}`,
      all: 'Ai câștigat Marea Finală! Iată tot drumul tău.',
    },
  },
  en: {
    tabs: { label: 'The camp', champion: 'Champion', gear: 'Gear', shop: 'Shop', trophies: 'Trophies' },
    coins: (n) => enCount(n, 'coin', 'coins'),
    level: (n) => `Level ${n}`,
    xp: (have, need) => `Experience: ${have} of ${need}`,
    top: 'The highest level',
    stat: {
      str: { name: 'Strength', about: 'Your nudges take more balance.' },
      agi: { name: 'Agility', about: 'The rival lands its moves less often. The more agile one moves first.' },
      skl: { name: 'Skill', about: 'Your nudges work more often.' },
      grd: { name: 'Guard', about: 'You have more balance.' },
      sta: { name: 'Stamina', about: 'You have more breath and rest better.' },
      cha: { name: 'Charm', about: 'Your cheers work more often and prizes are bigger.' },
    },
    fromGear: (n) => `+${n} from gear`,
    balance: (n) => `Balance ${n}`,
    breath: (n) => `Breath ${n}`,
    points: (n) => `${enCount(n, 'point', 'points')} to place`,
    noPoints: 'You win 3 points with every new level.',
    add: (stat) => `Place a point in ${stat}`,
    added: (stat, value) => `${stat}: ${value}`,
    suggest: 'Suggest',
    suggestAbout: 'Places the points left where your champion is thinnest.',
    redo: (price) => `Take the points back (${enCount(price, 'coin', 'coins')})`,
    redoAbout: 'You get every point back and place them again as you like.',
    redone: 'You have all your points back.',
    look: {
      open: 'Change the look', shut: 'Done with the look', animal: 'Animal', colours: 'Colours', pattern: 'Pattern', nick: 'Nickname', first: 'First word', second: 'Second word',
      prev: (what) => `${what}: the one before`, next: (what) => `${what}: the next one`, gifts: (a, b) => `+1 ${a}, +1 ${b}`,
    },
    palettes: ['Natural', 'Sunny', 'Berry', 'Sky', 'Mint', 'Plum'],
    patterns: ['Plain', 'Spots', 'Stripes', 'Star'],
    slot: SLOT_EN,
    item: (slot, tier) => `${TIER_EN[tier] ?? ''} ${SLOT_EN[slot].replace(/\b[a-z]/g, (c) => c.toUpperCase())}`.trim(),
    gives: (parts) => parts.join(', '),
    worn: 'Wearing',
    bare: 'nothing',
    wear: (name) => `Wear: ${name}`,
    wearing: 'You wear it',
    takeOff: (name) => `Take off: ${name}`,
    nothingYet: 'Nothing here yet. See the shop.',
    shopAbout: 'You pay with the coins won in matches, at the price shown. The shelf grows league by league; nothing is left to chance.',
    price: (n) => `${n}`,
    buy: (name, price) => `Buy ${name} for ${enCount(price, 'coin', 'coins')}`,
    bought: (name) => `You bought ${name} and put it on.`,
    hats: {
      slot: 'Hats',
      name: ['Straw Hat', "Quackers' Cap", "Flour's Baker Hat", "Oac's Lily Pad", "Prickles' Leaf", "Master Gnaw's Builder Hat", "Martinel's Honey Pot", "Nibbles' Acorn", "Glimmer's Star", "Lumi's Scholar Cap", "Nori's Little Cloud", "Silver's Moon", "Cornel's Crown"],
      about: 'Just for looks: it changes nothing in a match.',
      champion: (name) => `Once you win against ${name}`,
    },
    why: { owned: 'You have it', league: (n) => `Opens in League ${n}`, level: (n) => `Needs level ${n}`, coins: (n) => `${enCount(n, 'more coin', 'more coins')} needed` },
    trophies: {
      won: (n) => `Leagues won: ${n} of 12`, league: (n) => `League ${n}`, champion: 'Champion', move: 'Its own move', stars: (n, of) => `${n} of ${of} stars`, notYet: 'You have not come this far yet.',
      unknown: 'You will meet it when you get there.', beaten: 'League won', road: 'The league\'s matches', match: (n, stars) => `Match ${n}: ${enCount(stars, 'star', 'stars')}`,
      all: 'You won the Grand Final! Here is the whole road you came.',
    },
  },
};
