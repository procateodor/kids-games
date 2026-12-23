import { PICTURES } from './pictures';
import type { LevelDef, Outline, Text } from './types';

/**
 * The path: 8 units of 8 levels (D-203, D-193), a picture a level. Units 1 to 4 teach, one idea a level, written by
 * hand: two or three plain shapes with outlines in their own colours; more shapes; outlines all in one colour; the
 * same shape in several sizes. Units 5 to 8 are built by `built()` from a few numbers each: pieces that lie turned,
 * shapes that look nearly alike, shadows, and small tangrams. The last level of each unit is a larger picture of
 * what the unit taught: nothing to beat, only more of it. A level says which picture and how it is drawn; its
 * colours, its tray and its turns come from the seed.
 */
export const UNIT_COUNT = 8;

/**
 * What the stars ask: the second, few wrong drops in the whole level (a slip or two is a child's right; trying every
 * outline is not care); the third, nearly every piece at the first try.
 */
function pars(pieces: number, boss: boolean): { misses: number; slips: number } {
  return { misses: boss || pieces >= 6 ? 3 : 2, slips: pieces >= 6 ? 2 : 1 };
}

interface Row { picture: string; tip?: Text; guide?: boolean }

function unit(n: number, outline: Outline, rows: Row[]): LevelDef[] {
  return rows.map((row, i): LevelDef => {
    const boss = i === rows.length - 1;
    const def = PICTURES[row.picture]!;
    return {
      id: `u${n}-${i + 1}`, unit: n, index: i + 1, ...(boss ? { boss: true } : {}),
      title: def.name,
      ...(row.tip ? { tip: row.tip } : {}),
      picture: row.picture, outline, turned: 0, turns: 0,
      ...(row.guide ? { guide: true } : {}),
      ...pars(def.rows.length, boss),
    };
  });
}

/* ---------------- units 5 to 8: built from a few numbers ---------------- */

export interface UnitPlan {
  title: Text;
  about: Text;
  /** The unit's eight pictures, the smallest first; the last is its big picture. */
  pictures: readonly string[];
  /** From which level on (0 to 7) only the picture's shadow is drawn; before it the outlines are all one colour. 8: never. */
  shadowFrom: number;
  /** Pieces that lie turned, and the taps one may need: in the unit's first level and in its seventh (the big picture has one more turned). */
  turned: readonly [number, number];
  turns: readonly [number, number];
  /** What a level says before it starts, by its place in the unit; `guide`: the game shows the idea with a hand. */
  news: Readonly<Record<number, { tip: Text; guide?: boolean }>>;
}

export const PLANS: readonly UnitPlan[] = [
  { title: { ro: 'Întoarce bucățica', en: 'Turn the Piece' },
    about: { ro: 'Unele bucățele stau întoarse în tavă. O atingere le întoarce un sfert.', en: 'Some pieces lie turned in the tray. A tap turns them a quarter.' },
    pictures: ['umbrella', 'goldfish', 'sun', 'moth', 'clover', 'pinwheel', 'rocket', 'lake'],
    shadowFrom: 8, turned: [1, 4], turns: [1, 3],
    news: {
      0: { guide: true, tip: { ro: 'Unele bucățele stau întoarse. Atinge bucățica aleasă încă o dată (sau butonul rotund) ca să o întorci. Se prinde doar când stă ca și conturul.', en: 'Some pieces lie turned. Tap the chosen piece once more (or the round key) to turn it. It only snaps in when it stands as its outline does.' } },
      1: { tip: { ro: 'Uită-te la vârful triunghiului: încotro arată în contur?', en: 'Look at the triangle’s point: which way does it face in the outline?' } },
      2: { tip: { ro: 'Patru raze la fel, fiecare cu vârful în altă parte.', en: 'Four rays alike, each pointing another way.' } },
    } },
  { title: { ro: 'Aproape la fel', en: 'Nearly the Same' },
    about: { ro: 'Mai multe bucățele și forme care seamănă: un pătrat și un dreptunghi, un cerc și un oval.', en: 'More pieces, and shapes that look alike: a square and a rectangle, a circle and an oval.' },
    pictures: ['nest', 'ladybird', 'bighouse', 'tup', 'basket', 'longtrain', 'truck', 'town'],
    shadowFrom: 8, turned: [0, 0], turns: [0, 0],
    news: {
      0: { tip: { ro: 'Ouăle sunt ovale, nu rotunde. Care bucățică e cercul? Ține bucățica deasupra conturului și compară.', en: 'The eggs are oval, not round. Which piece is the circle? Hold the piece over the outline and compare.' } },
      2: { tip: { ro: 'O fereastră e pătrată, cealaltă doar puțin mai lungă: un dreptunghi.', en: 'One window is square, the other only a little longer: a rectangle.' } },
    } },
  { title: { ro: 'Umbre', en: 'Shadows' },
    about: { ro: 'Se vede doar umbra imaginii. Unde stă fiecare bucățică?', en: 'Only the picture’s shadow shows. Where does each piece belong?' },
    pictures: ['duck', 'whale', 'ship', 'lighthouse', 'puppy', 'robot', 'crown', 'castle'],
    shadowFrom: 0, turned: [0, 0], turns: [0, 0],
    news: {
      0: { guide: true, tip: { ro: 'Acum se vede doar umbra întregii imagini. Gândește-te unde stă fiecare bucățică.', en: 'Now only the whole picture’s shadow shows. Think where each piece belongs.' } },
      1: { tip: { ro: 'Dacă o bucățică nu își nimerește locul, conturul ei apare ușor în umbră.', en: 'If a piece misses its place, its own outline shows faintly in the shadow.' } },
    } },
  { title: { ro: 'Tangram', en: 'Tangram' },
    about: { ro: 'Triunghiuri, pătrate și un paralelogram fac un animal sau o casă.', en: 'Triangles, squares and a parallelogram make an animal or a house.' },
    pictures: ['thouse', 'tboat', 'tfish', 'tcat', 'tpeaks', 'tbutterfly', 'tfir', 'tmeadow'],
    shadowFrom: 4, turned: [1, 4], turns: [1, 3],
    news: {
      0: { guide: true, tip: { ro: 'Un tangram: triunghiuri și pătrate care fac o imagine. Întoarce triunghiurile până stau ca în contur.', en: 'A tangram: triangles and squares that make a picture. Turn the triangles until they stand as in the outline.' } },
      1: { tip: { ro: 'Două triunghiuri pot face un acoperiș, o pânză sau o coadă.', en: 'Two triangles can make a roof, a sail or a tail.' } },
      4: { tip: { ro: 'De aici se vede doar umbra. Începe cu bucățica cea mai mare.', en: 'From here on only the shadow shows. Start with the biggest piece.' } },
    } },
];

/** „1 bucățică”, „6 bucățele”, „20 de bucățele”: Romanian counts (the rule of kit/strings.ts, which an engine does not import). */
const roPieces = (n: number): string => (n === 1 ? '1 bucățică' : n % 100 >= 1 && n % 100 <= 19 ? `${n} bucățele` : `${n} de bucățele`);

/** A unit built from its plan: every level a little larger or a little finer than the one before; the big picture is the largest. */
function built(n: number, p: UnitPlan): LevelDef[] {
  return p.pictures.map((picture, i): LevelDef => {
    const boss = i === 7;
    const def = PICTURES[picture]!;
    const pieces = def.rows.length;
    const f = Math.min(1, i / 6);
    // (a circle and a square never lie turned: a picture cannot have more turned pieces than it has pieces that show a turn)
    const able = def.rows.filter((r) => r[0] !== 'ci' && r[0] !== 'sq').length;
    const turned = Math.min(able, Math.round(p.turned[0] + (p.turned[1] - p.turned[0]) * f) + (boss && p.turned[1] > 0 ? 1 : 0));
    const lesson = p.news[i];
    return {
      id: `u${n}-${i + 1}`, unit: n, index: i + 1, ...(boss ? { boss: true } : {}),
      title: boss ? def.name : { ro: `${def.name.ro} · ${roPieces(pieces)}`, en: `${def.name.en} · ${pieces} pieces` },
      ...(lesson ? { tip: lesson.tip } : {}),
      picture,
      outline: i >= p.shadowFrom ? 'shadow' : 'neutral',
      turned,
      turns: turned ? Math.round(p.turns[0] + (p.turns[1] - p.turns[0]) * f) : 0,
      ...(lesson?.guide ? { guide: true } : {}),
      ...pars(pieces, boss),
    };
  });
}

/* ---------------- the path ---------------- */

const TAUGHT: ReadonlyArray<{ title: Text; about: Text }> = [
  { title: { ro: 'Cerc, pătrat, triunghi', en: 'Circle, Square, Triangle' }, about: { ro: 'Două-trei bucățele mari. Fiecare contur are culoarea bucățelei lui.', en: 'Two or three big pieces. Each outline has its piece’s colour.' } },
  { title: { ro: 'Forme noi', en: 'New Shapes' }, about: { ro: 'Dreptunghi, oval, semicerc, stea și inimă, în imagini din patru-cinci bucățele.', en: 'Rectangle, oval, half-circle, star and heart, in pictures of four or five pieces.' } },
  { title: { ro: 'Numai după formă', en: 'By Shape Alone' }, about: { ro: 'Contururile au toate aceeași culoare: acum contează forma.', en: 'The outlines are all one colour: now it is the shape that counts.' } },
  { title: { ro: 'Mare și mic', en: 'Big and Small' }, about: { ro: 'Aceeași formă în două-trei mărimi: potrivește după mărime.', en: 'The same shape in two or three sizes: match by size.' } },
];

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> =
  [...TAUGHT, ...PLANS].map((u, i) => ({ unit: i + 1, title: u.title, about: u.about }));

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, 'colour', [
    { picture: 'house', guide: true, tip: { ro: 'Trage fiecare bucățică pe conturul de aceeași culoare. Sau atinge bucățica, apoi conturul.', en: 'Drag each piece onto the outline of the same colour. Or tap the piece, then the outline.' } },
    { picture: 'tree', tip: { ro: 'Cercul e rotund, pătratul are patru colțuri. Spuneți-le pe nume împreună.', en: 'The circle is round, the square has four corners. Name them together.' } },
    { picture: 'icecream', tip: { ro: 'Triunghiul are trei colțuri. Aici stă cu vârful în jos.', en: 'A triangle has three corners. Here it stands point down.' } },
    { picture: 'fish', tip: { ro: 'Dacă o bucățică nu se potrivește, se întoarce singură în tavă. Nu se pierde nimic.', en: 'If a piece does not fit, it glides back to the tray by itself. Nothing is lost.' } },
    { picture: 'caterpillar', tip: { ro: 'Trei bucățele. Două sunt la fel: oricare se potrivește în oricare loc.', en: 'Three pieces. Two are the same: either fits either place.' } },
    { picture: 'cart', tip: { ro: 'Roțile sunt la fel de mari. Corpul căruței e un pătrat.', en: 'The wheels are the same size. The cart’s body is a square.' } },
    { picture: 'cat', tip: { ro: 'Două urechi-triunghi și un cap pătrat. Ce animal o fi?', en: 'Two triangle ears and a square head. Which animal could it be?' } },
    { picture: 'meadow' },
  ]),
  ...unit(2, 'colour', [
    { picture: 'train', tip: { ro: 'O formă nouă: dreptunghiul. E ca un pătrat mai lung.', en: 'A new shape: the rectangle. It is like a longer square.' } },
    { picture: 'butterfly', tip: { ro: 'Ovalul e un cerc turtit, ca un ou.', en: 'The oval is a squashed circle, like an egg.' } },
    { picture: 'mushroom', tip: { ro: 'Semicercul e o jumătate de cerc. Unele bucățele stau peste altele: bulinele vin pe pălărie.', en: 'The half-circle is half a circle. Some pieces lie on others: the dots go on the cap.' } },
    { picture: 'firstar', tip: { ro: 'Steaua are cinci colțuri. Numărați-le împreună.', en: 'The star has five points. Count them together.' } },
    { picture: 'flower', tip: { ro: 'Inima are două rotunjimi sus și un vârf jos.', en: 'The heart has two round tops and a point below.' } },
    { picture: 'snail', tip: { ro: 'Cercuri de trei mărimi: culoarea conturului te ajută.', en: 'Circles in three sizes: the outline’s colour helps.' } },
    { picture: 'boat', tip: { ro: 'Pânzele sunt triunghiuri culcate. Privește încotro arată vârful.', en: 'The sails are triangles lying on their side. Look which way the point faces.' } },
    { picture: 'garden' },
  ]),
  ...unit(3, 'neutral', [
    { picture: 'bird', guide: true, tip: { ro: 'Acum toate contururile au aceeași culoare. Potrivește după formă.', en: 'Now every outline has the same colour. Match by shape.' } },
    { picture: 'frog', tip: { ro: 'Rotund sau turtit? Cercul și ovalul seamănă, dar nu sunt la fel.', en: 'Round or squashed? The circle and the oval look alike, but are not the same.' } },
    { picture: 'home', tip: { ro: 'Ușa e un dreptunghi, fereastra un cerc. Amândouă stau pe peretele casei.', en: 'The door is a rectangle, the window a circle. Both lie on the wall.' } },
    { picture: 'scarecrow', tip: { ro: 'Cinci bucățele. Începe cu cea mai mare: restul se așază în jurul ei.', en: 'Five pieces. Start with the biggest: the rest go round it.' } },
    { picture: 'bee', tip: { ro: 'Spune forma cu voce tare înainte să o pui: cerc, oval, triunghi.', en: 'Say the shape out loud before you place it: circle, oval, triangle.' } },
    { picture: 'tulip', tip: { ro: 'Urmărește conturul cu degetul: unde e drept și unde e rotund?', en: 'Trace the outline with a finger: where is it straight and where round?' } },
    { picture: 'sandcastle', tip: { ro: 'Două turnuri la fel: pătratele și triunghiurile merg în oricare.', en: 'Two towers alike: the squares and the triangles fit either.' } },
    { picture: 'yard' },
  ]),
  ...unit(4, 'neutral', [
    { picture: 'snowman', guide: true, tip: { ro: 'Aceeași formă, trei mărimi. Potrivește după mărime: mare, mijlociu, mic.', en: 'The same shape in three sizes. Match by size: big, middle, small.' } },
    { picture: 'tower', tip: { ro: 'Cel mai mare pătrat stă jos. Ține bucățica deasupra conturului ca să vezi dacă e cât el.', en: 'The biggest square is at the bottom. Hold the piece over the outline to see if it is as big.' } },
    { picture: 'fir', tip: { ro: 'Triunghiuri din ce în ce mai mari, de sus în jos.', en: 'Triangles growing bigger, from top to bottom.' } },
    { picture: 'bear', tip: { ro: 'Capul e un cerc mare, urechile două cercuri mici.', en: 'The head is a big circle, the ears two small circles.' } },
    { picture: 'mushrooms', tip: { ro: 'O ciupercă mare și una mică. Fiecare pălărie își are piciorul ei.', en: 'A big mushroom and a small one. Each cap has its own stem.' } },
    { picture: 'nightsky', tip: { ro: 'Trei stele: mare, mijlocie și mică.', en: 'Three stars: big, middle and small.' } },
    { picture: 'fox', tip: { ro: 'Patru triunghiuri, trei mărimi. Cel mai mic e nasul.', en: 'Four triangles, three sizes. The smallest is the nose.' } },
    { picture: 'winter' },
  ]),
  ...PLANS.flatMap((p, i) => built(TAUGHT.length + i + 1, p)),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
