/**
 * The word lists the generated questions are made from (D-196), per language: the drawn things and shapes by name, the
 * days and the months, the alphabet, and the lists that only make sense in one language (syllables, opposites,
 * rhymes, words in alphabetical order). Plain data: a person can read it top to bottom.
 */
import type { Locale } from '../../kit/types';
import type { Shape, Thing } from '../engine/types';

/** A thing's name: one, many, and in Romanian the „how many” word that goes with it („Câte mere”, „Câți morcovi”). */
export interface ThingWord { one: string; many: string; how: string }

export const THINGS: Record<Locale, Record<Thing, ThingWord>> = {
  ro: {
    apple: { one: 'măr', many: 'mere', how: 'Câte' },
    carrot: { one: 'morcov', many: 'morcovi', how: 'Câți' },
    star: { one: 'stea', many: 'stele', how: 'Câte' },
    fish: { one: 'pește', many: 'pești', how: 'Câți' },
    flower: { one: 'floare', many: 'flori', how: 'Câte' },
    heart: { one: 'inimă', many: 'inimi', how: 'Câte' },
    leaf: { one: 'frunză', many: 'frunze', how: 'Câte' },
    egg: { one: 'ou', many: 'ouă', how: 'Câte' },
    sun: { one: 'soare', many: 'sori', how: 'Câți' },
    moon: { one: 'lună', many: 'luni', how: 'Câte' },
    cloud: { one: 'nor', many: 'nori', how: 'Câți' },
    house: { one: 'casă', many: 'case', how: 'Câte' },
    key: { one: 'cheie', many: 'chei', how: 'Câte' },
    umbrella: { one: 'umbrelă', many: 'umbrele', how: 'Câte' },
  },
  en: {
    apple: { one: 'apple', many: 'apples', how: 'How many' },
    carrot: { one: 'carrot', many: 'carrots', how: 'How many' },
    star: { one: 'star', many: 'stars', how: 'How many' },
    fish: { one: 'fish', many: 'fish', how: 'How many' },
    flower: { one: 'flower', many: 'flowers', how: 'How many' },
    heart: { one: 'heart', many: 'hearts', how: 'How many' },
    leaf: { one: 'leaf', many: 'leaves', how: 'How many' },
    egg: { one: 'egg', many: 'eggs', how: 'How many' },
    sun: { one: 'sun', many: 'suns', how: 'How many' },
    moon: { one: 'moon', many: 'moons', how: 'How many' },
    cloud: { one: 'cloud', many: 'clouds', how: 'How many' },
    house: { one: 'house', many: 'houses', how: 'How many' },
    key: { one: 'key', many: 'keys', how: 'How many' },
    umbrella: { one: 'umbrella', many: 'umbrellas', how: 'How many' },
  },
};

/** In Romanian one, two and twelve agree with what is counted: „un măr”, „două mere”, „douăsprezece flori”. */
const COUNTED = (() => {
  const by = new Map<string, string>();
  for (const w of Object.values(THINGS.ro)) {
    // („Câți” goes with the masculine; of the rest, those that end in a vowel but „ou” are feminine and take „o”)
    const her = w.how === 'Câte';
    by.set(`1 ${w.one}`, `${her && /[aăe]$/.test(w.one) ? 'o' : 'un'} ${w.one}`);
    if (her) { by.set(`2 ${w.many}`, `două ${w.many}`); by.set(`12 ${w.many}`, `douăsprezece ${w.many}`); }
  }
  return by;
})();
/** A line as a voice should say it: it reads a bare „2 mere” as „doi mere”. The line on the screen keeps its digits. */
export const spoken = (line: string, L: Locale): string =>
  (L === 'ro' ? line.replace(/\d+ \p{L}+/gu, (m) => COUNTED.get(m) ?? m) : line);

/** The things that are counted in pictures (each reads well small and many times over). */
export const COUNTABLE: readonly Thing[] = ['apple', 'carrot', 'star', 'fish', 'flower', 'heart', 'leaf', 'egg'];
/** The things whose name's first letter is asked: every one has a single everyday name in both languages. */
export const NAMEABLE: readonly Thing[] = ['apple', 'carrot', 'star', 'fish', 'flower', 'heart', 'leaf', 'egg', 'sun', 'moon', 'cloud', 'house', 'key', 'umbrella'];

/** A shape's name, and with „a” before it („un triunghi”, "a triangle"). */
export const SHAPES: Record<Locale, Record<Shape, { name: string; a: string }>> = {
  ro: {
    circle: { name: 'cerc', a: 'un cerc' },
    square: { name: 'pătrat', a: 'un pătrat' },
    triangle: { name: 'triunghi', a: 'un triunghi' },
    rectangle: { name: 'dreptunghi', a: 'un dreptunghi' },
    pentagon: { name: 'pentagon', a: 'un pentagon' },
    hexagon: { name: 'hexagon', a: 'un hexagon' },
    star: { name: 'stea', a: 'o stea' },
    heart: { name: 'inimă', a: 'o inimă' },
    diamond: { name: 'romb', a: 'un romb' },
  },
  en: {
    circle: { name: 'circle', a: 'a circle' },
    square: { name: 'square', a: 'a square' },
    triangle: { name: 'triangle', a: 'a triangle' },
    rectangle: { name: 'rectangle', a: 'a rectangle' },
    pentagon: { name: 'pentagon', a: 'a pentagon' },
    hexagon: { name: 'hexagon', a: 'a hexagon' },
    star: { name: 'star', a: 'a star' },
    heart: { name: 'heart', a: 'a heart' },
    diamond: { name: 'diamond', a: 'a diamond' },
  },
};
/** The straight sides (and corners) of the shapes that have them. */
export const SIDES: Partial<Record<Shape, number>> = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 };

export const DAYS: Record<Locale, readonly string[]> = {
  ro: ['luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă', 'duminică'],
  en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};
export const MONTHS: Record<Locale, readonly string[]> = {
  ro: ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
/** „The fifth (month)”: Romanian in the feminine, as „lună” is. */
export const ORDINALS: Record<Locale, readonly string[]> = {
  ro: ['prima', 'a doua', 'a treia', 'a patra', 'a cincea', 'a șasea', 'a șaptea', 'a opta', 'a noua', 'a zecea', 'a unsprezecea', 'a douăsprezecea'],
  en: ['the first', 'the second', 'the third', 'the fourth', 'the fifth', 'the sixth', 'the seventh', 'the eighth', 'the ninth', 'the tenth', 'the eleventh', 'the twelfth'],
};

/** Each language's alphabet in its own order (the Romanian one has 31 letters). */
export const ALPHABET: Record<Locale, string> = {
  ro: 'AĂÂBCDEFGHIÎJKLMNOPQRSȘTȚUVWXYZ',
  en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
};
/** Letters rare in Romanian words: a question about a letter's neighbour never touches them there. */
export const RARE_LETTERS: Record<Locale, string> = { ro: 'QWXYK', en: '' };

/**
 * Words to put in alphabetical order. Only the 26 plain letters, so the order is the same in both alphabets and no
 * question turns on where ă or ș stands.
 */
export const ORDER_WORDS: Record<Locale, readonly string[]> = {
  ro: ['avion', 'balon', 'bunic', 'cal', 'carte', 'castel', 'copac', 'copil', 'deal', 'delfin', 'elefant', 'floare', 'fluture', 'fulg', 'gard', 'ger',
    'hotel', 'iepure', 'inel', 'joc', 'lac', 'lalea', 'leu', 'lup', 'magazin', 'mare', 'melc', 'munte', 'nor', 'om', 'ou', 'parc', 'pod', 'pom', 'rac',
    'robot', 'sac', 'soare', 'somn', 'stea', 'tort', 'tren', 'urs', 'vapor', 'vulpe', 'vultur', 'zar', 'zmeu'],
  en: ['ant', 'apple', 'ball', 'bear', 'bird', 'boat', 'cake', 'cat', 'cloud', 'dog', 'door', 'duck', 'egg', 'fish', 'flower', 'frog', 'garden', 'goat',
    'hat', 'horse', 'house', 'ice', 'jam', 'key', 'kite', 'lamp', 'leaf', 'lion', 'moon', 'mouse', 'nest', 'owl', 'pear', 'pig', 'queen', 'rain', 'ring',
    'star', 'sun', 'train', 'tree', 'van', 'wolf', 'yard', 'zebra'],
};

/**
 * Words cut into syllables. Romanian: only words with no two vowels side by side and no short final „i”, so every
 * vowel is one syllable and nobody can argue (a test counts them). English: common words whose count every
 * dictionary agrees on; words said both ways („fire”, „orange”, „chocolate”, „flower”) are left out.
 */
export const SYLLABLES: Record<Locale, readonly string[]> = {
  ro: ['cal', 'nor', 'pom', 'urs', 'lac', 'lup', 'drum', 'vânt', 'tren', 'ca-să', 'ma-să', 'lu-nă', 'ma-mă', 'ta-tă', 'mun-te', 'car-te', 'lap-te',
    'var-ză', 'mor-cov', 'car-tof', 'pi-si-că', 'pă-du-re', 'flu-tu-re', 'al-bi-nă', 'e-le-fant', 'gi-ra-fă', 'pa-pa-gal', 'cro-co-dil', 'ba-na-nă',
    'te-le-fon', 'căp-șu-nă', 'ri-di-che', 'ma-și-nă', 'fur-ni-că', 've-ve-ri-ță', 'bi-ci-cle-tă', 'por-to-ca-lă', 'cas-tra-ve-te', 'hi-po-po-tam',
    'cal-cu-la-tor', 'te-le-vi-zor', 'ca-ra-me-lă', 'ma-te-ma-ti-că', 'lo-co-mo-ti-vă'],
  en: ['cat', 'dog', 'sun', 'tree', 'fish', 'bird', 'frog', 'book', 'star', 'ap-ple', 'rab-bit', 'win-dow', 'mon-key', 'ti-ger', 'gar-den', 'pen-cil',
    'yel-low', 'wa-ter', 'pup-py', 'bas-ket', 'el-e-phant', 'ba-nan-a', 'but-ter-fly', 'um-brel-la', 'com-put-er', 'di-no-saur', 'kan-ga-roo', 'to-ma-to',
    'po-ta-to', 'cat-er-pil-lar', 'wa-ter-mel-on', 'al-li-ga-tor', 'hel-i-cop-ter', 'tel-e-vi-sion', 'hip-po-pot-a-mus', 're-frig-er-a-tor'],
};

/**
 * Opposites, in families: the wrong answers of a question come from other families, so none of them is a near miss
 * (nobody is offered „short” against „small”, „night” against „dark”, or „down” against „tall”). `[word, opposite, false]`: asked one way only, because the second word
 * has two opposites (English „short”: tall or long; „light”: heavy or dark; „old”: young or new; „right”: left or wrong).
 */
export type Opposite = readonly [string, string, boolean?];
export const OPPOSITES: Record<Locale, Record<string, readonly Opposite[]>> = {
  ro: {
    size: [['mare', 'mic'], ['înalt', 'scund'], ['lung', 'scurt'], ['gros', 'subțire'], ['lat', 'îngust'], ['sus', 'jos']],
    warmth: [['cald', 'rece']],
    time: [['zi', 'noapte'], ['lumină', 'întuneric'], ['devreme', 'târziu'], ['nou', 'vechi'], ['tânăr', 'bătrân'], ['început', 'sfârșit'], ['primul', 'ultimul']],
    place: [['aproape', 'departe'], ['înăuntru', 'afară'], ['stânga', 'dreapta']],
    state: [['plin', 'gol'], ['deschis', 'închis'], ['curat', 'murdar'], ['ud', 'uscat'], ['greu', 'ușor'], ['repede', 'încet'], ['vesel', 'trist'],
      ['liniște', 'zgomot'], ['adevărat', 'fals'], ['da', 'nu']],
  },
  en: {
    size: [['big', 'small'], ['tall', 'short', false], ['long', 'short', false], ['thick', 'thin'], ['wide', 'narrow'], ['up', 'down']],
    warmth: [['hot', 'cold']],
    time: [['day', 'night'], ['dark', 'light', false], ['early', 'late'], ['new', 'old', false], ['young', 'old', false], ['beginning', 'end'], ['first', 'last']],
    place: [['near', 'far'], ['inside', 'outside'], ['left', 'right', false]],
    state: [['full', 'empty'], ['open', 'closed'], ['clean', 'dirty'], ['wet', 'dry'], ['heavy', 'light', false], ['fast', 'slow'], ['happy', 'sad'],
      ['loud', 'quiet'], ['true', 'false'], ['yes', 'no']],
  },
};

/** Words that rhyme, a family a line; no two families end alike. */
export const RHYMES: Record<Locale, ReadonlyArray<readonly string[]>> = {
  ro: [
    ['casă', 'masă', 'plasă'],
    ['soare', 'floare', 'culoare', 'răcoare'],
    ['pisică', 'furnică', 'bunică', 'rândunică'],
    ['nor', 'zbor', 'covor', 'motor'],
    ['lună', 'alună', 'furtună'],
    ['munte', 'punte', 'frunte'],
    ['drum', 'fum', 'parfum'],
    ['pat', 'sat', 'băiat', 'palat'],
    ['ou', 'cadou', 'tablou', 'ecou'],
    ['mere', 'pere', 'tăcere', 'putere'],
    ['copac', 'lac', 'sac', 'dovleac'],
    ['vânt', 'pământ', 'cuvânt'],
    ['stea', 'cafea', 'perdea', 'lalea'],
    ['fată', 'salată', 'ciocolată'],
  ],
  en: [
    ['cat', 'hat', 'bat', 'mat'],
    ['dog', 'frog', 'log', 'fog'],
    ['sun', 'fun', 'run', 'bun'],
    ['tree', 'bee', 'sea', 'key'],
    ['star', 'car', 'jar', 'far'],
    ['cake', 'lake', 'snake', 'rake'],
    ['bed', 'red', 'head', 'bread'],
    ['moon', 'spoon', 'balloon', 'soon'],
    ['fish', 'dish', 'wish'],
    ['house', 'mouse'],
    ['boat', 'goat', 'coat'],
    ['rain', 'train', 'chain', 'brain'],
    ['light', 'night', 'kite', 'white'],
    ['ball', 'tall', 'wall', 'small'],
    ['king', 'ring', 'sing', 'wing'],
    ['book', 'cook', 'look', 'hook'],
    ['bear', 'chair', 'pear', 'hair'],
    ['sheep', 'sleep', 'jeep'],
    ['fox', 'box', 'socks'],
    ['pig', 'big', 'dig', 'wig'],
  ],
};

/**
 * Groups of words of one kind, for „which does not belong”: three from one group and one from another. Fruits and
 * vegetables are never set against each other, and no word is in two groups in its language (so English has no
 * „orange”, which is a fruit and a colour).
 */
export interface Group { one: string; many: string; words: readonly string[]; near?: string }
export const GROUPS: Record<Locale, Record<string, Group>> = {
  ro: {
    animals: { one: 'un animal', many: 'animale', words: ['câine', 'pisică', 'vacă', 'cal', 'oaie', 'iepure', 'urs', 'vulpe'] },
    fruits: { one: 'un fruct', many: 'fructe', near: 'vegetables', words: ['măr', 'pară', 'prună', 'cireașă', 'banană', 'căpșună', 'lămâie'] },
    vegetables: { one: 'o legumă', many: 'legume', near: 'fruits', words: ['morcov', 'cartof', 'ceapă', 'varză', 'ridiche', 'usturoi'] },
    vehicles: { one: 'un vehicul', many: 'vehicule', words: ['mașină', 'tren', 'autobuz', 'bicicletă', 'avion', 'vapor', 'camion'] },
    clothes: { one: 'o haină', many: 'haine', words: ['cămașă', 'rochie', 'căciulă', 'fular', 'palton', 'fustă', 'geacă'] },
    colours: { one: 'o culoare', many: 'culori', words: ['roșu', 'galben', 'albastru', 'verde', 'mov', 'roz', 'maro'] },
    instruments: { one: 'un instrument muzical', many: 'instrumente muzicale', words: ['vioară', 'pian', 'tobă', 'chitară', 'flaut', 'trompetă'] },
    furniture: { one: 'o piesă de mobilier', many: 'piese de mobilier', words: ['masă', 'scaun', 'pat', 'dulap', 'canapea', 'raft'] },
  },
  en: {
    animals: { one: 'an animal', many: 'animals', words: ['dog', 'cat', 'cow', 'horse', 'sheep', 'rabbit', 'bear', 'fox'] },
    fruits: { one: 'a fruit', many: 'fruits', near: 'vegetables', words: ['apple', 'pear', 'plum', 'cherry', 'banana', 'strawberry', 'lemon'] },
    vegetables: { one: 'a vegetable', many: 'vegetables', near: 'fruits', words: ['carrot', 'potato', 'onion', 'cabbage', 'radish', 'garlic'] },
    vehicles: { one: 'a vehicle', many: 'vehicles', words: ['car', 'train', 'bus', 'bicycle', 'plane', 'ship', 'truck'] },
    clothes: { one: 'a piece of clothing', many: 'clothes', words: ['shirt', 'dress', 'hat', 'scarf', 'coat', 'skirt', 'jacket'] },
    colours: { one: 'a colour', many: 'colours', words: ['red', 'yellow', 'blue', 'green', 'purple', 'pink', 'brown'] },
    instruments: { one: 'a musical instrument', many: 'musical instruments', words: ['violin', 'piano', 'drum', 'guitar', 'flute', 'trumpet'] },
    furniture: { one: 'a piece of furniture', many: 'furniture', words: ['table', 'chair', 'bed', 'wardrobe', 'sofa', 'shelf'] },
  },
};
