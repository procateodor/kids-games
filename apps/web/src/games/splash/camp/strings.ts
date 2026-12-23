import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import type { Branch, ItemId, Slot, TalentId } from '../engine/save';
import type { HeroId } from '../engine/types';

/**
 * The camp's words (D-198), Romanian first, English second. They load with the camp's screens, not with the game:
 * a child who just plays never fetches them. Every line that promises something says how much.
 */
export interface CampStrings {
  tabs: { label: string; hero: string; gear: string; talents: string; shop: string };
  drops: (n: number) => string;
  dropsAbout: string;
  hero: Record<HeroId, string>;
  opensAt: (place: number, trail: number) => string;
  inUse: string;
  choose: (name: string) => string;
  worn: string;
  wear: (name: string) => string;
  item: Record<ItemId, string>;
  comesAt: (place: number, trail: number) => string;
  inShop: (price: number) => string;
  tier: (n: number, of: number) => string;
  tierGives: Record<Slot, string>;
  raise: (slot: string, price: number) => string;
  raised: (slot: string, tier: number) => string;
  full: string;
  price: (n: number) => string;
  missing: (n: number) => string;
  branch: Record<Branch, string>;
  talent: Record<TalentId, { name: string; about: string }>;
  learnt: string;
  learn: (name: string, price: number) => string;
  learntNow: (name: string) => string;
  after: (name: string) => string;
  shopAbout: string;
  buy: (name: string, price: number) => string;
  bought: (name: string) => string;
  owned: string;
  pathTitle: string;
  at: (place: number, trail: number) => string;
  pathAbout: string;
}

export const CAMP_STRINGS: Record<Locale, CampStrings> = {
  ro: {
    tabs: { label: 'Tabăra', hero: 'Erou', gear: 'Echipament', talents: 'Talente', shop: 'Prăvălie' },
    drops: (n) => roCount(n, 'strop', 'stropi'),
    dropsAbout: 'Stropii se adună pe potecă: din Noroieții spălați, la prima terminare a unei poteci și pentru fiecare stea nouă.',
    hero: {
      oac: 'O strălucire în plus, de la început.',
      tup: 'Merge cu 15% mai repede.',
      mimi: 'Primește înapoi o strălucire la ușa ultimei camere și după fiecare Noroieț mare.',
      nori: 'Stropii ei spală cu 20% mai mult.',
    },
    opensAt: (place, trail) => `Vine cu tine după poteca ${trail} din locul ${place}.`,
    inUse: 'Merge pe potecă',
    choose: (name) => `Alege: ${name}`,
    worn: 'Purtat',
    wear: (name) => `Poartă: ${name}`,
    item: {
      can: 'Un jet drept, de nădejde.',
      fan: 'Trei jeturi în evantai, fiecare la jumătate de putere.',
      long: 'Spală cu 60% mai mult, ajunge cu 50% mai departe și trece printr-un Noroieț, dar stropește mai rar.',
      quick: 'Stropește cu 50% mai des; fiecare strop spală mai puțin.',
      bubbler: 'Baloane mari și lente, care îi stropesc și pe cei din jur.',
      cap: 'O șapcă obișnuită.',
      straw: 'O strălucire în plus.',
      rain: 'După o pată de noroi, ești ferit cu 50% mai mult timp.',
      crown: 'La fiecare a doua alegere primești o a patra carte.',
      sandals: 'Sandale obișnuite.',
      sneakers: 'Mergi cu 12% mai repede.',
      wellies: 'Petele de noroi de pe jos nu te mai încetinesc, iar tu mergi cu 4% mai repede.',
      springs: 'Stropitoarea pornește aproape imediat ce te oprești.',
      sack: 'Un rucsăcel obișnuit.',
      magnet: 'Aduni stropii de peste două ori mai de departe.',
      soap: 'Pornești fiecare potecă cu un balon de săpun.',
      barrel: 'Pornești fiecare potecă cu rezervorul mare: 12 secunde speli dublu.',
    },
    comesAt: (place, trail) => `Îl primești la prima terminare a potecii ${trail} din locul ${place}.`,
    inShop: (price) => `În prăvălie, pentru ${roCount(price, 'strop', 'stropi')}.`,
    tier: (n, of) => `treapta ${n} din ${of}`,
    tierGives: {
      sprayer: 'Fiecare treaptă: spală cu 10% mai mult.',
      hat: 'Fiecare treaptă: ferit cu 6% mai mult după o pată. La treapta 3: o strălucire în plus.',
      boots: 'Fiecare treaptă: mergi cu 3% mai repede.',
      pack: 'Fiecare treaptă: aduni de la 10% mai departe și cu 8% mai mulți stropi.',
    },
    raise: (slot, price) => `Ridică o treaptă la ${slot}, pentru ${roCount(price, 'strop', 'stropi')}`,
    raised: (slot, tier) => `${slot}: treapta ${tier}.`,
    full: 'Treapta cea mai înaltă',
    price: (n) => String(n),
    missing: (n) => `Mai trebuie ${roCount(n, 'strop', 'stropi')}`,
    branch: { shine: 'Strălucire', pump: 'Pompă', step: 'Pas', luck: 'Noroc' },
    talent: {
      shine1: { name: 'Curat', about: 'O strălucire în plus.' },
      towel: { name: 'Prosop moale', about: 'După o pată, ferit cu 25% mai mult.' },
      shine2: { name: 'Lună', about: 'Încă o strălucire în plus.' },
      second: { name: 'A doua șansă', about: 'O dată pe potecă, rămas fără strălucire, continui cu două.' },
      wash1: { name: 'Presiune', about: 'Speli cu 10% mai mult.' },
      rate: { name: 'Pompă unsă', about: 'Stropești cu 8% mai des.' },
      wash2: { name: 'Presiune mare', about: 'Speli cu încă 10% mai mult.' },
      boss: { name: 'Pentru cei mari', about: 'Speli cu 20% mai mult Noroieții cei mari.' },
      walk1: { name: 'Pas vioi', about: 'Mergi cu 5% mai repede.' },
      settle: { name: 'Oprire scurtă', about: 'Stropitoarea pornește mai repede după ce te oprești.' },
      walk2: { name: 'Pas săltat', about: 'Mergi cu încă 5% mai repede.' },
      calm: { name: 'Ochi ager', about: 'Noroieții își pregătesc mișcările cu 10% mai încet.' },
      coin: { name: 'Buzunare adânci', about: 'Aduni cu 12% mai mulți stropi.' },
      reach: { name: 'Mână lungă', about: 'Aduni stropii de la 40% mai departe.' },
      card4: { name: 'A patra carte', about: 'La fiecare a treia alegere primești o a patra carte.' },
      xp: { name: 'Învățăcel', about: 'Bara abilităților se umple cu 12% mai repede.' },
    },
    learnt: 'Învățat',
    learn: (name, price) => `Învață ${name}, pentru ${roCount(price, 'strop', 'stropi')}`,
    learntNow: (name) => `Ai învățat: ${name}.`,
    after: (name) => `După „${name}”`,
    shopAbout: 'Aici se cumpără doar cu stropi adunați pe potecă. Prețul e cel scris, iar ce cumperi rămâne al tău.',
    buy: (name, price) => `Cumpără ${name}, pentru ${roCount(price, 'strop', 'stropi')}`,
    bought: (name) => `Ai cumpărat: ${name}.`,
    owned: 'Îl ai deja',
    pathTitle: 'De pe potecă',
    at: (place, trail) => `locul ${place}, poteca ${trail}`,
    pathAbout: 'Restul echipamentului se primește la prima terminare a acestor poteci:',
  },
  en: {
    tabs: { label: 'Camp', hero: 'Hero', gear: 'Gear', talents: 'Talents', shop: 'Shop' },
    drops: (n) => enCount(n, 'drop', 'drops'),
    dropsAbout: 'Drops are gathered on the trail: from washed Mudlings, at a trail’s first finish and for every new star.',
    hero: {
      oac: 'One more shine, from the start.',
      tup: 'Walks 15% faster.',
      mimi: 'Gets one shine back at the last room’s door and after every big Mudling.',
      nori: 'Her drops wash 20% more.',
    },
    opensAt: (place, trail) => `Comes along after trail ${trail} of place ${place}.`,
    inUse: 'On the trail',
    choose: (name) => `Choose: ${name}`,
    worn: 'Worn',
    wear: (name) => `Wear: ${name}`,
    item: {
      can: 'One straight, trusty stream.',
      fan: 'Three streams in a fan, each at half strength.',
      long: 'Washes 60% more, reaches 50% farther and passes through one Mudling, but sprays less often.',
      quick: 'Sprays 50% more often; each drop washes less.',
      bubbler: 'Big slow bubbles that also splash those nearby.',
      cap: 'A plain cap.',
      straw: 'One more shine.',
      rain: 'After a splat of mud you are safe 50% longer.',
      crown: 'At every second choice you get a fourth card.',
      sandals: 'Plain sandals.',
      sneakers: 'You walk 12% faster.',
      wellies: 'Patches of mud on the ground no longer slow you, and you walk 4% faster.',
      springs: 'The sprayer starts almost as soon as you stop.',
      sack: 'A plain little pack.',
      magnet: 'You gather drops from more than twice as far.',
      soap: 'You start every trail with a soap bubble.',
      barrel: 'You start every trail with the big tank: 12 seconds of double washing.',
    },
    comesAt: (place, trail) => `You get it at the first finish of trail ${trail} of place ${place}.`,
    inShop: (price) => `In the shop, for ${enCount(price, 'drop', 'drops')}.`,
    tier: (n, of) => `tier ${n} of ${of}`,
    tierGives: {
      sprayer: 'Each tier: washes 10% more.',
      hat: 'Each tier: safe 6% longer after a splat. At tier 3: one more shine.',
      boots: 'Each tier: you walk 3% faster.',
      pack: 'Each tier: you gather from 10% farther and 8% more drops.',
    },
    raise: (slot, price) => `Raise the ${slot} a tier, for ${enCount(price, 'drop', 'drops')}`,
    raised: (slot, tier) => `${slot}: tier ${tier}.`,
    full: 'Top tier',
    price: (n) => String(n),
    missing: (n) => `${enCount(n, 'more drop', 'more drops')} needed`,
    branch: { shine: 'Shine', pump: 'Pump', step: 'Step', luck: 'Luck' },
    talent: {
      shine1: { name: 'Clean', about: 'One more shine.' },
      towel: { name: 'Soft towel', about: 'After a splat, safe 25% longer.' },
      shine2: { name: 'Spotless', about: 'Yet one more shine.' },
      second: { name: 'Second go', about: 'Once a trail, out of shine, you go on with two.' },
      wash1: { name: 'Pressure', about: 'You wash 10% more.' },
      rate: { name: 'Oiled pump', about: 'You spray 8% more often.' },
      wash2: { name: 'High pressure', about: 'You wash another 10% more.' },
      boss: { name: 'For the big ones', about: 'You wash the big Mudlings 20% more.' },
      walk1: { name: 'Brisk step', about: 'You walk 5% faster.' },
      settle: { name: 'Quick stop', about: 'The sprayer starts sooner after you stop.' },
      walk2: { name: 'Springy step', about: 'You walk another 5% faster.' },
      calm: { name: 'Sharp eye', about: 'Mudlings take 10% longer to wind up.' },
      coin: { name: 'Deep pockets', about: 'You gather 12% more drops.' },
      reach: { name: 'Long arm', about: 'You gather drops from 40% farther.' },
      card4: { name: 'Fourth card', about: 'At every third choice you get a fourth card.' },
      xp: { name: 'Quick learner', about: 'The skill bar fills 12% faster.' },
    },
    learnt: 'Learnt',
    learn: (name, price) => `Learn ${name}, for ${enCount(price, 'drop', 'drops')}`,
    learntNow: (name) => `You learnt: ${name}.`,
    after: (name) => `After “${name}”`,
    shopAbout: 'Here things are bought only with drops gathered on the trail. The price is the one written, and what you buy stays yours.',
    buy: (name, price) => `Buy ${name}, for ${enCount(price, 'drop', 'drops')}`,
    bought: (name) => `You bought: ${name}.`,
    owned: 'You have it',
    pathTitle: 'From the trail',
    at: (place, trail) => `place ${place}, trail ${trail}`,
    pathAbout: 'The rest of the gear comes at the first finish of these trails:',
  },
};
