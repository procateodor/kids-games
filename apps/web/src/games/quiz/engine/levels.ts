/**
 * Bright Sparks' path (D-196): 96 rounds in twelve units of eight, all built by one function from a unit's plan. A
 * unit has four ideas. Its first four rounds take them one at a time, the fifth and sixth two at a time, the seventh
 * all four, and the eighth is the big round: all four, ten questions instead of seven. A round's fixed part is its
 * ideas, its size and how hard its generated questions are asked (the grade, rising through the unit); which
 * questions come is the seed's doing, so a round played again is not the same round (questions/draw.ts).
 *
 * An idea names its sources: makers of generated questions (questions/gen.ts) or subjects of the bank of facts
 * (questions/bank.*.ts). The very first unit also teaches the game itself: its rounds bring the helps in one by one.
 */
import type { Text } from '../../kit/types';
import type { LevelDef, Lifeline } from './types';

/** A round's questions and the right answers that win it; the big round's. */
export const ROUND = { questions: 7, need: 5 } as const;
export const BIG_ROUND = { questions: 10, need: 7 } as const;

export interface IdeaPlan {
  name: Text;
  /** What is new, said on the round that brings the idea. */
  tip?: Text;
  sources: readonly string[];
}

export interface UnitPlan {
  unit: number;
  title: Text;
  about: Text;
  ideas: readonly [IdeaPlan, IdeaPlan, IdeaPlan, IdeaPlan];
  /** The names of the fifth and sixth rounds (ideas one and two, three and four), the seventh (all) and the big round. */
  pairs: readonly [Text, Text];
  mix: Text;
  big: Text;
  /** How hard the generated questions are asked, from the unit's first round to its last (1–8). */
  grade: readonly [number, number];
}

/** Every subject of the bank of facts, by the unit that teaches it. */
const ANIMALS = ['ani-young', 'ani-food', 'ani-home', 'ani-body'] as const;
const PLANTS = ['pla-parts', 'pla-grow', 'pla-seasons', 'pla-garden'] as const;
const BODY = ['bod-senses', 'bod-body', 'bod-health', 'bod-safety'] as const;
const WEATHER = ['wea-weather', 'wea-water', 'wea-materials', 'wea-science'] as const;
const SKY = ['sky-day', 'sky-space', 'ear-earth', 'ear-romania'] as const;
export const SUBJECTS: readonly string[] = [...ANIMALS, ...PLANTS, ...BODY, ...WEATHER, 'tim-measures', ...SKY, 'foo-food', 'art-music', 'art-colours'];

export const PLANS: readonly UnitPlan[] = [
  {
    unit: 1,
    title: { ro: 'Numere până la 10', en: 'Numbers to 10' },
    about: { ro: 'Numără, compară și găsește numărul care urmează.', en: 'Count, compare and find the number that comes next.' },
    ideas: [
      { name: { ro: 'Numărăm', en: 'Counting' }, sources: ['count'],
        tip: { ro: 'Citește întrebarea, apoi alege unul dintre cele patru răspunsuri. Nu te grăbește nimeni.', en: 'Read the question, then choose one of the four answers. Nobody is hurrying you.' } },
      { name: { ro: 'Mai multe, mai puține', en: 'More and fewer' }, sources: ['most'],
        tip: { ro: 'Răspunsurile bune la rând aprind scântei: fiecare scânteie înmulțește punctele, până la ×5.', en: 'Right answers in a row light sparks: each spark multiplies your points, up to ×5.' } },
      { name: { ro: 'Mai mare, mai mic', en: 'Bigger and smaller' }, sources: ['bigger'],
        tip: { ro: 'Nou: „Jumătate” scoate două răspunsuri greșite. O poți folosi o singură dată într-o rundă.', en: 'New: "Half" takes away two wrong answers. You can use it once in a round.' } },
      { name: { ro: 'Vecinii numerelor', en: 'Number neighbours' }, sources: ['next'],
        tip: { ro: 'Nou: „Întreabă un prieten”. Prietenul arată un răspuns și are dreptate de 4 ori din 5, nu mereu.', en: 'New: "Ask a friend". The friend points at an answer and is right 4 times in 5, not always.' } },
    ],
    pairs: [{ ro: 'Numărăm și comparăm grupuri', en: 'Counting and comparing groups' }, { ro: 'Numere mari, mici și vecine', en: 'Big, small and neighbour numbers' }],
    mix: { ro: 'Numere amestecate', en: 'Numbers all mixed' },
    big: { ro: 'Marea rundă a numerelor', en: 'The big numbers round' },
    grade: [1, 3],
  },
  {
    unit: 2,
    title: { ro: 'Animale', en: 'Animals' },
    about: { ro: 'Pui, hrană, case și feluri de animale.', en: 'Babies, food, homes and kinds of animals.' },
    ideas: [
      { name: { ro: 'Puii animalelor', en: 'Animal babies' }, sources: ['ani-young'],
        tip: { ro: 'Citește toate cele patru răspunsuri înainte să alegi.', en: 'Read all four answers before you choose.' } },
      { name: { ro: 'Ce mănâncă animalele', en: 'What animals eat' }, sources: ['ani-food'] },
      { name: { ro: 'Unde trăiesc animalele', en: 'Where animals live' }, sources: ['ani-home'] },
      { name: { ro: 'Cum sunt animalele', en: 'What animals are like' }, sources: ['ani-body'] },
    ],
    pairs: [{ ro: 'Pui și hrană', en: 'Babies and food' }, { ro: 'Case și feluri de animale', en: 'Homes and kinds of animals' }],
    mix: { ro: 'Animale de peste tot', en: 'Animals everywhere' },
    big: { ro: 'Marea rundă a animalelor', en: 'The big animal round' },
    grade: [1, 1],
  },
  {
    unit: 3,
    title: { ro: 'Forme și modele', en: 'Shapes and patterns' },
    about: { ro: 'Laturi și colțuri, șiruri care se repetă și cuvinte care nu se potrivesc.', en: 'Sides and corners, rows that repeat and words that do not belong.' },
    ideas: [
      { name: { ro: 'Forme, laturi și colțuri', en: 'Shapes, sides and corners' }, sources: ['shape'],
        tip: { ro: 'Numără laturile cu degetul: fiecare linie dreaptă e o latură.', en: 'Count the sides with your finger: each straight line is one side.' } },
      { name: { ro: 'Ce urmează în șir', en: 'What comes next' }, sources: ['pattern'],
        tip: { ro: 'Caută bucata care se repetă, apoi spune șirul cu voce tare.', en: 'Look for the part that repeats, then say the row out loud.' } },
      { name: { ro: 'Mai lung, mai scurt', en: 'Longer and shorter' }, sources: ['ribbons'],
        tip: { ro: 'Numără pătrățelele fiecărei panglici.', en: 'Count the little squares of each ribbon.' } },
      { name: { ro: 'Ce nu se potrivește', en: 'The odd one out' }, sources: ['odd'],
        tip: { ro: 'Găsește ce au trei cuvinte în comun. Al patrulea e intrusul.', en: 'Find what three of the words share. The fourth is the odd one out.' } },
    ],
    pairs: [{ ro: 'Forme și șiruri', en: 'Shapes and rows' }, { ro: 'Panglici și intruși', en: 'Ribbons and odd ones out' }],
    mix: { ro: 'Forme amestecate', en: 'Shapes all mixed' },
    big: { ro: 'Marea rundă a formelor', en: 'The big shapes round' },
    grade: [2, 6],
  },
  {
    unit: 4,
    title: { ro: 'Plante și anotimpuri', en: 'Plants and seasons' },
    about: { ro: 'Părțile unei plante, ce îi trebuie ca să crească și ce aduce fiecare anotimp.', en: 'The parts of a plant, what it needs to grow and what each season brings.' },
    ideas: [
      { name: { ro: 'Părțile plantei', en: 'Parts of a plant' }, sources: ['pla-parts'] },
      { name: { ro: 'Cum cresc plantele', en: 'How plants grow' }, sources: ['pla-grow'] },
      { name: { ro: 'Anotimpurile', en: 'The seasons' }, sources: ['pla-seasons'] },
      { name: { ro: 'În grădină și în livadă', en: 'In the garden and the orchard' }, sources: ['pla-garden'] },
    ],
    pairs: [{ ro: 'Părți și creștere', en: 'Parts and growing' }, { ro: 'Anotimpuri și grădini', en: 'Seasons and gardens' }],
    mix: { ro: 'Plante de tot felul', en: 'All sorts of plants' },
    big: { ro: 'Marea rundă a plantelor', en: 'The big plant round' },
    grade: [1, 1],
  },
  {
    unit: 5,
    title: { ro: 'Adunare și scădere', en: 'Adding and taking away' },
    about: { ro: 'Aduni și scazi: întâi cu desene, apoi doar cu numere.', en: 'Add and take away: first with pictures, then with numbers alone.' },
    ideas: [
      { name: { ro: 'Adunăm cu desene', en: 'Adding with pictures' }, sources: ['addpic'],
        tip: { ro: 'Numără primul grup, apoi numără mai departe pe al doilea.', en: 'Count the first group, then keep counting on the second.' } },
      { name: { ro: 'Scădem cu desene', en: 'Taking away with pictures' }, sources: ['subpic'],
        tip: { ro: 'Lucrurile tăiate cu o linie au plecat. Numără-le pe cele rămase.', en: 'The crossed-out things are gone. Count the ones that are left.' } },
      { name: { ro: 'Adunăm numere', en: 'Adding numbers' }, sources: ['add'],
        tip: { ro: 'Pornește de la numărul mai mare și numără în sus.', en: 'Start from the bigger number and count up.' } },
      { name: { ro: 'Scădem numere', en: 'Taking numbers away' }, sources: ['sub'],
        tip: { ro: 'Numără înapoi de la primul număr.', en: 'Count back from the first number.' } },
    ],
    pairs: [{ ro: 'Plus și minus cu desene', en: 'Plus and minus with pictures' }, { ro: 'Plus și minus cu numere', en: 'Plus and minus with numbers' }],
    mix: { ro: 'Socoteli amestecate', en: 'Sums all mixed' },
    big: { ro: 'Marea rundă a socotelilor', en: 'The big sums round' },
    grade: [2, 6],
  },
  {
    unit: 6,
    title: { ro: 'Corpul și simțurile', en: 'The body and the senses' },
    about: { ro: 'Cele cinci simțuri, corpul tău și cum ai grijă de el, acasă și pe stradă.', en: 'The five senses, your body and how to look after it, at home and in the street.' },
    ideas: [
      { name: { ro: 'Cele cinci simțuri', en: 'The five senses' }, sources: ['bod-senses'] },
      { name: { ro: 'Corpul meu', en: 'My body' }, sources: ['bod-body'] },
      { name: { ro: 'Sănătos în fiecare zi', en: 'Healthy every day' }, sources: ['bod-health'] },
      { name: { ro: 'În siguranță', en: 'Staying safe' }, sources: ['bod-safety'] },
    ],
    pairs: [{ ro: 'Simțuri și corp', en: 'Senses and body' }, { ro: 'Sănătate și siguranță', en: 'Health and safety' }],
    mix: { ro: 'Totul despre mine', en: 'All about me' },
    big: { ro: 'Marea rundă a corpului', en: 'The big body round' },
    grade: [1, 1],
  },
  {
    unit: 7,
    title: { ro: 'Cuvinte și litere', en: 'Words and letters' },
    about: { ro: 'Alfabetul, silabele, cuvintele opuse și cele care rimează.', en: 'The alphabet, syllables, opposites and words that rhyme.' },
    ideas: [
      { name: { ro: 'Alfabetul', en: 'The alphabet' }, sources: ['letter', 'alpha', 'first'],
        tip: { ro: 'Spune alfabetul în gând până ajungi la literă.', en: 'Say the alphabet in your head until you reach the letter.' } },
      { name: { ro: 'Silabe', en: 'Syllables' }, sources: ['syll'],
        tip: { ro: 'Bate din palme la fiecare silabă: flu-tu-re are trei bătăi.', en: 'Clap once for each syllable: but-ter-fly has three claps.' } },
      { name: { ro: 'Cuvinte opuse', en: 'Opposites' }, sources: ['opp'],
        tip: { ro: 'Opusul înseamnă exact pe dos: zi și noapte.', en: 'An opposite means just the other way round: day and night.' } },
      { name: { ro: 'Rime', en: 'Rhymes' }, sources: ['rhyme'],
        tip: { ro: 'Două cuvinte rimează când se termină la fel: casă, masă.', en: 'Two words rhyme when they end with the same sound: cat, hat.' } },
    ],
    pairs: [{ ro: 'Litere și silabe', en: 'Letters and syllables' }, { ro: 'Opuse și rime', en: 'Opposites and rhymes' }],
    mix: { ro: 'Cuvinte amestecate', en: 'Words all mixed' },
    big: { ro: 'Marea rundă a cuvintelor', en: 'The big word round' },
    grade: [2, 6],
  },
  {
    unit: 8,
    title: { ro: 'Vremea și apa', en: 'Weather and water' },
    about: { ro: 'Ploaie, vânt și zăpadă, drumul apei și din ce sunt făcute lucrurile.', en: 'Rain, wind and snow, the journey of water and what things are made of.' },
    ideas: [
      { name: { ro: 'Vremea', en: 'The weather' }, sources: ['wea-weather'] },
      { name: { ro: 'Apa și drumul ei', en: 'Water and its journey' }, sources: ['wea-water'] },
      { name: { ro: 'Din ce sunt făcute lucrurile', en: 'What things are made of' }, sources: ['wea-materials'] },
      { name: { ro: 'Mici experimente', en: 'Little experiments' }, sources: ['wea-science'] },
    ],
    pairs: [{ ro: 'Nori și picături', en: 'Clouds and drops' }, { ro: 'Materiale și experimente', en: 'Materials and experiments' }],
    mix: { ro: 'Știință de fiecare zi', en: 'Everyday science' },
    big: { ro: 'Marea rundă a vremii', en: 'The big weather round' },
    grade: [1, 1],
  },
  {
    unit: 9,
    title: { ro: 'Timp și măsuri', en: 'Time and measures' },
    about: { ro: 'Ceasul, zilele săptămânii, lunile anului și cum măsurăm.', en: 'The clock, the days of the week, the months of the year and how we measure.' },
    ideas: [
      { name: { ro: 'Ceasul', en: 'The clock' }, sources: ['clock'],
        tip: { ro: 'Limba mică arată ora. Când limba mare e la 12, ora e fixă.', en: "The short hand shows the hour. When the long hand is at 12, it is o'clock." } },
      { name: { ro: 'Zilele săptămânii', en: 'Days of the week' }, sources: ['day'],
        tip: { ro: 'Săptămâna are șapte zile: după duminică vine din nou luni.', en: 'A week has seven days: after Sunday comes Monday again.' } },
      { name: { ro: 'Lunile anului', en: 'Months of the year' }, sources: ['month'],
        tip: { ro: 'Anul are douăsprezece luni: după decembrie vine iar ianuarie.', en: 'A year has twelve months: after December comes January again.' } },
      { name: { ro: 'Cum măsurăm', en: 'How we measure' }, sources: ['tim-measures'],
        tip: { ro: 'Fiecare lucru se măsoară cu unealta lui: lungimea cu rigla, timpul cu ceasul.', en: 'Each thing is measured with its own tool: length with a ruler, time with a clock.' } },
    ],
    pairs: [{ ro: 'Ceasul și zilele', en: 'The clock and the days' }, { ro: 'Luni și măsuri', en: 'Months and measures' }],
    mix: { ro: 'Timpul, amestecat', en: 'Time, all mixed' },
    big: { ro: 'Marea rundă a timpului', en: 'The big time round' },
    grade: [2, 6],
  },
  {
    unit: 10,
    title: { ro: 'Cerul și Pământul', en: 'The sky and the Earth' },
    about: { ro: 'Soarele, Luna și planetele, apoi continentele, apele și munții, cu un popas în România.', en: 'The Sun, the Moon and the planets, then continents, waters and mountains, with a stop in Romania.' },
    ideas: [
      { name: { ro: 'Soarele și Luna', en: 'The Sun and the Moon' }, sources: ['sky-day'] },
      { name: { ro: 'Planete și stele', en: 'Planets and stars' }, sources: ['sky-space'] },
      { name: { ro: 'Pământul nostru', en: 'Our Earth' }, sources: ['ear-earth'] },
      { name: { ro: 'România', en: 'Romania' }, sources: ['ear-romania'] },
    ],
    pairs: [{ ro: 'Soare, Lună și stele', en: 'Sun, Moon and stars' }, { ro: 'Pământul și România', en: 'The Earth and Romania' }],
    mix: { ro: 'De la munte la stele', en: 'From the mountains to the stars' },
    big: { ro: 'Marea rundă a cerului', en: 'The big sky round' },
    grade: [1, 1],
  },
  {
    unit: 11,
    title: { ro: 'Înmulțire și împărțire', en: 'Multiplying and sharing' },
    about: { ro: 'Dublul și jumătatea, șiruri de numere, tabla înmulțirii și împărțirea în părți egale.', en: 'Doubles and halves, rows of numbers, the times tables and sharing into equal parts.' },
    ideas: [
      { name: { ro: 'Dublul și jumătatea', en: 'Doubles and halves' }, sources: ['double', 'halve'],
        tip: { ro: 'Dublul înseamnă numărul adunat cu el însuși.', en: 'Double means the number added to itself.' } },
      { name: { ro: 'Șiruri de numere', en: 'Rows of numbers' }, sources: ['seq'],
        tip: { ro: 'Uită-te cu cât se schimbă de la un număr la următorul.', en: 'Look how much it changes from one number to the next.' } },
      { name: { ro: 'Tabla înmulțirii', en: 'Times tables' }, sources: ['times'],
        tip: { ro: '3 × 4 înseamnă de trei ori câte patru: 4 + 4 + 4.', en: '3 × 4 means three fours: 4 + 4 + 4.' } },
      { name: { ro: 'Împărțim egal', en: 'Sharing equally' }, sources: ['share'],
        tip: { ro: 'Împarte pe rând, câte unul la fiecare, până se termină.', en: 'Share them out one at a time until none are left.' } },
    ],
    pairs: [{ ro: 'Dubluri și șiruri', en: 'Doubles and rows' }, { ro: 'Înmulțim și împărțim', en: 'Multiplying and sharing out' }],
    mix: { ro: 'Înmulțiri amestecate', en: 'Times all mixed' },
    big: { ro: 'Marea rundă a înmulțirii', en: 'The big times round' },
    grade: [3, 8],
  },
  {
    unit: 12,
    title: { ro: 'Marele amestec', en: 'The big mix' },
    about: { ro: 'Mâncare, muzică și culori, apoi tot ce ai învățat, laolaltă.', en: 'Food, music and colours, then everything you have learned, all together.' },
    ideas: [
      { name: { ro: 'De unde vine mâncarea', en: 'Where food comes from' }, sources: ['foo-food'] },
      { name: { ro: 'Muzică și culori', en: 'Music and colours' }, sources: ['art-music', 'art-colours'] },
      { name: { ro: 'Numere de tot felul', en: 'All sorts of numbers' }, sources: ['add', 'sub', 'times', 'share', 'double', 'halve', 'seq', 'clock', 'month', 'day'] },
      { name: { ro: 'Lumea din jur', en: 'The world around us' }, sources: [...ANIMALS, ...PLANTS, ...BODY, ...WEATHER, 'tim-measures', ...SKY] },
    ],
    pairs: [{ ro: 'Mâncare, muzică și culori', en: 'Food, music and colours' }, { ro: 'Numere și lumea din jur', en: 'Numbers and the world' }],
    mix: { ro: 'Chiar de toate', en: 'A bit of everything' },
    big: { ro: 'Marea rundă a isteților', en: "The Bright Sparks' big round" },
    grade: [5, 8],
  },
];

/** The helps on offer: the first unit brings them in one by one, after that both are always there. */
function helps(unit: number, index: number): readonly Lifeline[] {
  if (unit > 1 || index >= 4) return ['half', 'friend'];
  return index === 3 ? ['half'] : [];
}

/** Round `index` (1–8) of a unit, from its plan: the same numbers always give the same round. */
export function grown(plan: UnitPlan, index: number): LevelDef {
  const [a, b, c, d] = plan.ideas;
  const big = index === 8;
  const which: readonly IdeaPlan[] = index <= 4 ? [plan.ideas[index - 1]!] : index === 5 ? [a, b] : index === 6 ? [c, d] : [a, b, c, d];
  const title = index <= 4 ? which[0]!.name : index === 5 ? plan.pairs[0] : index === 6 ? plan.pairs[1] : big ? plan.big : plan.mix;
  const tip = index <= 4 ? which[0]!.tip : undefined;
  const [from, to] = plan.grade;
  return {
    id: `u${plan.unit}-${index}`,
    unit: plan.unit,
    index,
    ...(big ? { boss: true } : {}),
    title,
    ...(tip ? { tip } : {}),
    ideas: which.map((i) => i.sources),
    grade: Math.round(from + ((to - from) * (index - 1)) / 7),
    questions: big ? BIG_ROUND.questions : ROUND.questions,
    need: big ? BIG_ROUND.need : ROUND.need,
    lifelines: helps(plan.unit, index),
  };
}

export const LEVELS: readonly LevelDef[] = PLANS.flatMap((p) => [1, 2, 3, 4, 5, 6, 7, 8].map((i) => grown(p, i)));

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = PLANS.map(({ unit, title, about }) => ({ unit, title, about }));

const BY_ID = new Map(LEVELS.map((l) => [l.id, l]));
export const levelById = (id: string): LevelDef | undefined => BY_ID.get(id);
