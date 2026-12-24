import type { FriendId } from '../../kit/cast';
import { FREE } from './game';
import type { Ask, LevelDef, Rule, ThingKind, ThingSpec, Way } from './types';

/**
 * A thing in a level's row: its letter; a capital is a giant. Digits after it are its lines, each with its turn; a sign
 * gives it (or the line before the sign) another rule than its own. After a stroke the lengths of its pieces; a `'` at
 * the end: its dots are to be remembered.
 */
const KIND: Record<string, readonly [ThingKind, Rule]> = {
  g: ['grisina', 'plain'], s: ['covrig', 'plain'], c: ['ciocolata', 'plain'], b: ['biscuit', 'plain'],
  t: ['creanga', 'brisk'], k: ['scoarta', 'hold'], p: ['pastaie', 'hold'], m: ['morcov', 'brisk'], l: ['telina', 'fro'],
  i: ['turture', 'gentle'], h: ['gheata', 'gentle'], d: ['baston', 'brisk'], u: ['turta', 'plain'], v: ['verde', 'fro'], n: ['nuia', 'spring'],
  x: ['lumina', 'beat'], r: ['creta', 'gentle'], a: ['lut', 'brisk'], z: ['paste', 'spring'], o: ['aluna', 'hold'],
};
const SIGN: Record<string, readonly [Rule, Way]> = {
  '.': ['plain', 0], '!': ['brisk', 0], '~': ['gentle', 0], _: ['hold', 0], '=': ['hold', 1], '*': ['beat', 0], '&': ['beat', 1], ':': ['beat', 2], '<': ['fro', 0], '^': ['spring', 0], '#': ['pile', 0], '>': ['heave', 0],
};
const ask = (sign: string | undefined, own: Rule): Ask => { const [rule, way] = SIGN[sign ?? ''] ?? [own, 0 as const]; return { rule, way }; };

export function thingsOf(row: string): ThingSpec[] {
  return row.split(' ').map((all) => {
    const [w, long] = all.replace("'", '').split('/') as [string, string?];
    const [kind, own] = KIND[w[0]!.toLowerCase()]!;
    const big = w[0]! < 'a' ? { big: true } : {};
    const marks = [...w.slice(1).matchAll(/(\d)([^\d]?)/g)];
    if (!marks.length) return { kind, ...ask(w[1], own), ...big };
    const each = marks.map((q) => ask(q[2], 'plain'));
    return { kind, rule: 'order', lines: marks.map((q) => Number(q[1])), ...(each.some((e) => e.rule !== 'plain') ? { each } : {}), ...(long ? { sizes: [...long].map(Number) } : {}), ...(all.endsWith("'") ? { veil: true } : {}), ...big };
  });
}

type Row = readonly [things: string, ro: string, en: string, crumbs: number, ease: number, streak: number, slips: number, tipRo?: string, tipEn?: string];
/** A unit: whose table it is, and its eight levels. The last is the feast, with a giant on the table. `?2` before the things: two lie there at a time, to choose from. */
const UNITS: ReadonlyArray<readonly [FriendId, readonly Row[]]> = [
  ['tup', [
    ['g s g b', 'Prima grisină', 'The First Breadstick', 3, 1.3, 3, 0, 'Trage de un capăt în jos până face crânț.', 'Pull one end down until it goes crunch.'],
    ['s c12 g c21 b', 'Pe rând', 'One by One', 2, 1.3, 5, 0, 'Punctul auriu arată care linie se rupe întâi: trage de partea lui.', 'The golden dot shows which line comes first: pull the end on its side.'],
    ['c21 s c12 g b c21', 'Bețe cu sare', 'Salty Sticks', 2, 1.3, 6, 0],
    ['b21 c12 s b12 g', 'Biscuiți cu spic', 'Wheat Biscuits', 2, 1.2, 6, 0],
    ['c123 g c321 b c12', 'Trei linii', 'Three Lines', 2, 1.2, 6, 0],
    ['b c231 s b21 c12 g', 'Coșul de picnic', 'The Picnic Basket', 2, 1.2, 6, 0],
    ['c132 b321 g c21 c123', 'Ciocolata cea mare', 'Plenty of Chocolate', 1, 1.2, 8, 0],
    ['c12 b21 g c321 b132 G1342', 'Grisina uriașă', 'The Giant Breadstick', 1, 1.2, 9, 0, 'La urmă vine o grisină uriașă, câte o bucată pentru fiecare.', 'A giant breadstick comes last, with a piece for everybody.'],
  ]],
  ['martinel', [
    ['t c21 t s t c12', 'Vreascuri uscate', 'Dry Twigs', 2, 1.05, 7, 0, 'Fulgerul cere repede: rupe creanga dintr-odată, altfel se zdrențuiește.', 'The bolt wants it quick: snap the twig in one go, or it frays.'],
    ['t c12 t c321 t t', 'Focul așteaptă', 'The Fire Waits', 2, 1.05, 8, 0, 'Tu aduci vreascurile. Focul îl aprinde un om mare.', 'You bring the twigs. A grown-up lights the fire.'],
    ['k c21 k t b12 k', 'Coajă de mesteacăn', 'Birch Bark', 2, 1, 7, 0, 'Lăbuța cere răbdare: îndoaie până la semn și ține așa.', 'The paw wants patience: bend it to the mark and hold it there.'],
    ['t k c21 k t t', 'Repede și cu răbdare', 'Quick and Patient', 2, 1.05, 6, 0],
    ['k= c132 k= t c21 k=', 'Semnul se plimbă', 'The Mark Wanders', 2, 1, 6, 0, 'Acum semnul se plimbă: mergi încet după el.', 'Now the mark wanders: follow it slowly.'],
    ['t k= t b21 k t', 'Scântei', 'Sparks', 1, 1.05, 6, 0],
    ['k t c12 k= t k t', 'Pălălaia', 'The Big Blaze', 1, 1, 6, 0],
    ['t k= c321 t k= t T231', 'Butucul uriaș', 'The Giant Branch', 1, 1, 7, 0, 'Creanga uriașă se rupe pe rând, ca ciocolata.', 'The giant branch breaks line by line, like the chocolate.'],
  ]],
  ['ilinca', [
    ['p m b21 p k m p', 'Mazăre dulce', 'Sweet Peas', 1, 0.95, 7, 0, 'Ține păstaia la semn până sar boabele.', 'Hold the pod at the mark until the peas pop out.'],
    ['m p= b321 p m p=', 'Morcovi din strat', 'Fresh Carrots', 2, 0.95, 6, 0],
    ['l m b12 l p c231 l', 'Țelina cu ațe', 'Stringy Celery', 2, 0.95, 8, 0, 'Ațele țin strâns: îndoaie încoace și încolo până cedează.', 'The strings hold tight: bend it to and fro until they give.'],
    ['p= l m b21 p l c12 m', 'Coșul Ilincăi', 'Ilinca’s Basket', 1, 0.9, 9, 0],
    ['l1!2< m p= l2<1! p m', 'Două semne', 'Two Signs', 1, 1, 6, 0, 'Aceeași țelină, două semne: fiecare linie vrea altceva.', 'One stick of celery, two signs: each line wants something else.'],
    ['m> l b231 m> p m>', 'Hei-rup!', 'Heave-Ho!', 1, 0.95, 7, 0, 'Un prieten ține de celălalt capăt: când trage el, trage și tu.', 'A friend holds the other end: when it pulls, you pull too.'],
    ['l2!1< p m p= m1_2! l', 'Lada plină', 'The Full Crate', 1, 0.95, 5, 0],
    ['m2!1_ p= m> l1!2< p M1>3!2_', 'Morcovul uriaș', 'The Giant Carrot', 1, 0.95, 7, 0],
  ]],
  ['nori', [
    ['i d u21 i d i u12', 'Țurțuri', 'Icicles', 1, 0.9, 8, 0, 'Melcul cere încet: îndoaie ușurel, altfel gheața se sfărâmă.', 'The snail wants it slow: bend gently, or the ice crumbles.'],
    ['d h i h u21 i d', 'Gheață subțire', 'Thin Ice', 1, 0.95, 7, 0],
    ['u12/132 d c21/312 h u21/213 i', 'Cât vrea fiecare', 'A Piece for Each', 1, 0.95, 8, 0, 'Prietenul arată ce bucată vrea: rupe capătul care se potrivește.', 'The friend shows the piece it wants: snap off the end that fits.'],
    ['?2 d i u21 h d u123 i', 'Alege tu', 'You Choose', 1, 0.9, 8, 0, 'Atinge ce vrei să rupi întâi. În norișor vezi ce și-ar dori un prieten.', 'Touch what you want to snap first. The cloud shows what a friend would like.'],
    ['?2 i d u123 h d i h', 'Felinarul de gheață', 'The Ice Lantern', 1, 0.88, 8, 0, 'Din gheață iese un felinar. Lumânarea o aprinde un om mare.', 'The ice makes a lantern. A grown-up lights the candle.'],
    ['?2 h d m i u1~2! d m', 'Nasul omului de zăpadă', 'The Snowman’s Nose', 1, 0.9, 7, 0],
    ['?2 d i u231/2311 h d i u21/123 d', 'Seara cea lungă', 'The Long Evening', 1, 0.9, 9, 0],
    ['?2 h d i u2~1! d h i U2~4!3_1', 'Turta uriașă', 'The Giant Gingerbread', 1, 0.9, 9, 0],
  ]],
  ['sori', [
    ['v t k= v c123 t v', 'Crengi care seamănă', 'Twigs That Look Alike', 1, 0.9, 7, 0, 'Crengile seamănă, dar cea uscată cere repede, iar cea verde încoace și încolo.', 'The twigs look alike, but the dry one wants it quick and the green one to and fro.'],
    ['n v b12 n k= t n', 'Nuiaua de salcie', 'The Willow Switch', 1, 0.92, 6, 0, 'Nuiaua sare înapoi: împinge până la capăt, fără să te oprești.', 'The switch springs back: push it all the way without stopping.'],
    ['t# n v t# b21 n t#', 'Snopul', 'The Bundle', 1, 0.95, 7, 0, 'Un snop întreg: trage lung și trosnesc toate, una după alta.', 'A whole bundle: one long pull and they all go, one after another.'],
    ['?2 v n t k= n v t', 'Ce vrea pasărea', 'What the Bird Wants', 1, 0.88, 5, 0],
    ['t# c111 v t# b1111 v1<1< t#', 'De unde vrei', 'Wherever You Like', FREE, 1, 6, 0, 'Fără puncte și fără scăpări: rupe de unde vrei!', 'No dots and no slips to count: snap wherever you like!'],
    ['?3 n t v1<2! k= n v t', 'Trei deodată', 'Three at Once', 1, 0.86, 6, 0, 'Acum sunt trei: începe cu ce știi cel mai bine.', 'Now there are three: begin with the one you know best.'],
    ['?3 v2!1< n t# k= n v t', 'Cuibul e aproape gata', 'The Nest Is Nearly Done', 1, 0.85, 6, 0],
    ['?2 n v> t k= v1!2< n t# V2<3!1_', 'Creanga cea mare', 'The Great Branch', 1, 0.85, 8, 0],
  ]],
  ['oac', [
    ['x c21 x d b123 x', 'Bețe care luminează', 'Sticks That Shine', 1, 0.88, 8, 0, 'Așteaptă licuriciul: împinge când trece peste linie.', 'Wait for the firefly: push when it passes over the line.'],
    ['x c1_2 x d u1~2! x c21', 'Lumini în iarbă', 'Lights in the Grass', 1, 0.95, 8, 0],
    ['x& d c21 x& d x&', 'Încoace și încolo', 'Back and Forth', 1, 0.78, 6, 0, 'Licuriciul se întoarce: vine din amândouă părțile.', 'The firefly turns back: it comes from both sides.'],
    ["x c21' x& b132' d c231'", 'Ține minte', 'Remember the Dots', 1, 0.9, 8, 0, 'Punctele se sting când îndoi: ține minte de unde rupi întâi. Dacă aștepți, se aprind iar.', 'The dots go out while you bend: remember which comes first. Wait a little, and they light up again.'],
    ['x: c12* x: d u2~1! x:', 'Licuriciul sare', 'The Firefly Hops', 1, 0.86, 7, 0, 'Acum sare din loc în loc: așteaptă să se așeze la linie.', 'Now it hops from place to place: wait until it sits at the line.'],
    ['?2 x: c1*2! x& d1!2~ x u2~1!', 'Ciocolată la lumină', 'Chocolate by Firefly Light', 1, 0.85, 7, 0],
    ["?3 x: d1!2~ x& c231' u1~2! d", 'Baia de lumini', 'A Pool of Lights', 1, 0.85, 8, 0],
    ['?2 x d1~2! x: c1*2! u2_1! d X2*3!1*', 'Bățul uriaș', 'The Giant Light', 1, 0.85, 10, 0],
  ]],
  ['mimi', [
    ['r a c21 r b132 a r', 'Cretă de desen', 'Drawing Chalk', 1, 0.9, 8, 0, 'Creta se sfărâmă: încetișor. Lutul uscat cere repede.', 'Chalk crumbles: go gently. Dry clay wants it quick.'],
    ['a r1~2! a2!1_ r# a b21', 'Bucăți de lut', 'Pieces of Clay', 1, 0.9, 7, 0],
    ['a a= r1!2~ a1_2! a2!1_ r', 'Lut moale, lut tare', 'Soft Clay, Hard Clay', 1, 0.9, 6, 0, 'Lutul seamănă, semnul nu: cel moale vrea să fie ținut la semn.', 'The clay looks alike, the sign does not: soft clay wants to be held at the mark.'],
    ['r a1!2!/132 a= r2~1!/123 a c21/213', 'Mozaicul', 'The Mosaic', 1, 0.85, 6, 0],
    ['?2 r1!2~ a a= r2!1~ a1!2_ r', 'Tabla de desen', 'The Drawing Board', 1, 0.85, 6, 0],
    ['?3 a2_1! r a a= r1!2~ b2!1~', 'Trei culori', 'Three Colours', 1, 0.85, 7, 0],
    ['?3 r a> a1!2~ a= r3!2~1! a r', 'Atelierul lui Mimi', 'Mimi’s Workshop', 1, 0.8, 7, 0],
    ['?2 a r a= r2!1~ a r A2!4~3!1_', 'Placa uriașă', 'The Giant Tile', 1, 0.8, 7, 0],
  ]],
  ['tup', [
    ['z c1!2_ o z b21 o', 'Paste și alune', 'Pasta and Hazelnuts', 1, 0.88, 5, 0, 'Pastele sar înapoi: până la capăt! Aluna se ține la semn până se deschide.', 'Pasta springs back: go all the way! Hold the hazelnut at the mark until it opens.'],
    ['z1!2^ o= m1_2! z2^1! p o l', 'Oala cea mare', 'The Big Pot', 1, 0.85, 7, 0],
    ['?2 z# m1~2! c1*2! d1!2~ o= l1<2! u2~1!', 'Toți aduc ceva', 'Everybody Brings Something', 1, 0.85, 9, 0],
    ['?2 z# c111 g> b1111 l1<1< g# u11 m>', 'Vin prietenii', 'Friends Are Coming', FREE, 0.8, 8, 0, 'O masă de bucurie: aici nu se numără nicio scăpare.', 'A table just for joy: no slips are counted here.'],
    ["?3 c1_2* m1!2_ z2^1~ o= u132' d> l1<2~", 'Masa se umple', 'The Table Fills Up', 1, 0.92, 9, 0],
    ['?3 z1^2~ x: o= g# d1!2~ u21/213 c1_2*', 'De toate', 'A Bit of Everything', 1, 0.8, 7, 0],
    ['?3 u1~3!2_ z c2*1! l o= d1~2! m1!2_', 'Înainte de ospăț', 'Before the Feast', 1, 0.8, 8, 0],
    ['?3 z c1*2! d> o= u2~1! m l# z G2^4!3>1~', 'Ospățul cel mare', 'The Great Feast', 1, 0.83, 9, 0, 'La urmă, grisina cea mai mare: câte un semn pentru fiecare bucată.', 'Last of all the biggest breadstick, with a sign for every piece.'],
  ]],
];
const CAST: readonly FriendId[] = ['tup', 'martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori'];

export const LEVELS: readonly LevelDef[] = UNITS.flatMap(([host, rows], u) => rows.map(([row, ro, en, crumbs, ease, streak, slips, tipRo, tipEn], i): LevelDef => {
  // the guests take turns, so nobody is always there
  const guests = CAST.filter((f) => f !== host);
  return {
    id: `u${u + 1}-${i + 1}`, unit: u + 1, index: i + 1, title: { ro, en }, ...(tipRo && tipEn ? { tip: { ro: tipRo, en: tipEn } } : {}),
    ...(i === 7 ? { boss: true } : {}), who: [host, guests[(i + u * 3) % guests.length]!], ...(row[0] === '?' ? { pick: Number(row[1]), things: thingsOf(row.slice(3)) } : { pick: 1, things: thingsOf(row) }), crumbs, ease, streak, slips,
  };
}));

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
