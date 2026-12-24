import type { FriendId } from '../../kit/cast';
import type { LevelDef, Rule, ThingKind, ThingSpec } from './types';

/** A thing in a level's row: its letter; a capital is a giant. Digits after it are its lines, each with its turn; a sign gives it another rule than its own. */
const KIND: Record<string, readonly [ThingKind, Rule]> = {
  g: ['grisina', 'plain'], s: ['covrig', 'plain'], c: ['ciocolata', 'order'], b: ['biscuit', 'plain'],
  t: ['creanga', 'brisk'], k: ['scoarta', 'hold'], p: ['pastaie', 'hold'], m: ['morcov', 'brisk'], l: ['telina', 'fro'],
  i: ['turture', 'gentle'], h: ['gheata', 'gentle'], d: ['baston', 'brisk'], u: ['turta', 'plain'], v: ['verde', 'fro'], n: ['nuia', 'spring'],
};
const SIGN: Record<string, Rule> = { '.': 'plain', '!': 'brisk', '~': 'gentle', _: 'hold', '*': 'beat', '<': 'fro', '^': 'spring' };

export function thingsOf(row: string): ThingSpec[] {
  return row.split(' ').map((w) => {
    const [kind, own] = KIND[w[0]!.toLowerCase()]!;
    const lines = [...w.slice(1)].filter((c) => c >= '1' && c <= '9').map(Number);
    return { kind, rule: lines.length > 1 ? 'order' : SIGN[w[1]!] ?? own, ...(lines.length > 1 ? { lines } : {}), ...(w[0]! < 'a' ? { big: true } : {}) };
  });
}

type Row = readonly [things: string, ro: string, en: string, crumbs: number, ease: number, streak: number, slips: number, tipRo?: string, tipEn?: string];
/** A unit: whose table it is, and its eight levels. The last is the feast, with a giant on the table. */
const UNITS: ReadonlyArray<readonly [FriendId, readonly Row[]]> = [
  ['tup', [
    ['g g s g b g', 'Prima grisină', 'The First Breadstick', 6, 1.4, 3, 1, 'Trage de un capăt în jos până face crânț.', 'Pull one end down until it goes crunch.'],
    ['s g b s g s b', 'Bețe cu sare', 'Salty Sticks', 6, 1.4, 4, 1],
    ['g c12 s c21 g c12', 'Pe rând', 'One by One', 6, 1.4, 4, 1, 'Punctul auriu arată care linie se rupe întâi: trage de partea lui.', 'The golden dot shows which line comes first: pull the end on its side.'],
    ['b c12 g b21 s c21 g', 'Biscuiți cu spic', 'Wheat Biscuits', 6, 1.4, 4, 1],
    ['c123 g c321 s b c12', 'Trei linii', 'Three Lines', 6, 1.4, 4, 1],
    ['g b12 c231 s b21 g c12', 'Coșul de picnic', 'The Picnic Basket', 6, 1.3, 5, 1],
    ['c231 s b132 g c321 s b', 'Ciocolata cea mare', 'Plenty of Chocolate', 6, 1.3, 6, 1],
    ['s b21 g c123 s c21 G1342', 'Grisina uriașă', 'The Giant Breadstick', 6, 1.3, 6, 1, 'La urmă vine o grisină uriașă, câte o bucată pentru fiecare.', 'A giant breadstick comes last, with a piece for everybody.'],
  ]],
  ['martinel', [
    ['t t g t t s t', 'Vreascuri uscate', 'Dry Twigs', 5, 1.2, 7, 1, 'Fulgerul cere repede: rupe creanga dintr-odată, altfel se zdrențuiește.', 'The bolt wants it quick: snap the twig in one go, or it frays.'],
    ['t s t c12 t t g t', 'Focul prinde viață', 'The Fire Wakes', 5, 1.15, 7, 1],
    ['k g k t k s k', 'Coajă de mesteacăn', 'Birch Bark', 5, 1.15, 7, 1, 'Lăbuța cere răbdare: îndoaie până la semn și ține așa.', 'The paw wants patience: bend it to the mark and hold it there.'],
    ['t k t k g t k', 'Repede și cu răbdare', 'Quick and Patient', 4, 1.1, 5, 1],
    ['k t c21 t k t c12 t', 'Cina la foc', 'Supper by the Fire', 4, 1.1, 7, 1],
    ['t t k b231 k t t k', 'Scântei', 'Sparks', 4, 1, 6, 1],
    ['k k t c231 t k t k', 'Pălălaia', 'The Big Blaze', 4, 1, 7, 1],
    ['t k t k c12 t k T231', 'Butucul uriaș', 'The Giant Branch', 4, 0.95, 7, 1, 'Creanga uriașă se rupe pe rând, ca ciocolata.', 'The giant branch breaks line by line, like the chocolate.'],
  ]],
  ['ilinca', [
    ['p p m p m p g', 'Mazăre dulce', 'Sweet Peas', 5, 1.15, 7, 1, 'Ține păstaia la semn până sar boabele.', 'Hold the pod at the mark until the peas pop out.'],
    ['m p m m p p m p', 'Morcovi din strat', 'Fresh Carrots', 4, 1.05, 8, 1],
    ['l m l p m l p', 'Țelina cu ațe', 'Stringy Celery', 4, 1.15, 7, 1, 'Ațele țin strâns: îndoaie încoace și încolo până cedează.', 'The strings hold tight: bend it to and fro until they give.'],
    ['p l m l p m p', 'Coșul Ilincăi', 'Ilinca’s Basket', 4, 1.05, 7, 1],
    ['l c132 m l p m p', 'Gustarea grădinarului', 'The Gardener’s Snack', 3, 1, 7, 1],
    ['m l b231 p l m p', 'Supa de vară', 'Summer Soup', 3, 1, 7, 1],
    ['p m l p l m m p', 'Lada plină', 'The Full Crate', 3, 0.95, 8, 1],
    ['m p l p m l M132', 'Morcovul uriaș', 'The Giant Carrot', 3, 0.9, 7, 1],
  ]],
  ['nori', [
    ['i i d i i d i', 'Țurțuri', 'Icicles', 5, 1.15, 7, 1, 'Melcul cere încet: îndoaie ușurel, altfel gheața se sfărâmă.', 'The snail wants it slow: bend gently, or the ice crumbles.'],
    ['h i d h i d h', 'Gheață subțire', 'Thin Ice', 5, 1.1, 6, 1],
    ['u d i u12 h d i', 'Cacao și turtă dulce', 'Cocoa and Gingerbread', 4, 1.05, 7, 1],
    ['d h d i u21 d h i', 'Bastoane dulci', 'Candy Canes', 4, 1, 8, 1],
    ['i d u123 h d i h', 'Felinarul de gheață', 'The Ice Lantern', 4, 1, 7, 1],
    ['h d m i d h m i', 'Nasul omului de zăpadă', 'The Snowman’s Nose', 3, 0.95, 7, 1],
    ['d i u231 h d i h d', 'Seara cea lungă', 'The Long Evening', 3, 0.9, 7, 1],
    ['h d i d h i U2431', 'Turta uriașă', 'The Giant Gingerbread', 3, 0.85, 6, 1],
  ]],
];
const CAST: readonly FriendId[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];

export const LEVELS: readonly LevelDef[] = UNITS.flatMap(([host, rows], u) => rows.map(([row, ro, en, crumbs, ease, streak, slips, tipRo, tipEn], i): LevelDef => {
  // the guests take turns, so nobody is always there
  const guests = CAST.filter((f) => f !== host);
  return {
    id: `u${u + 1}-${i + 1}`, unit: u + 1, index: i + 1, title: { ro, en }, ...(tipRo && tipEn ? { tip: { ro: tipRo, en: tipEn } } : {}),
    ...(i === 7 ? { boss: true } : {}), who: [host, guests[(i + u * 3) % guests.length]!], things: thingsOf(row), crumbs, ease, streak, slips,
  };
}));

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
