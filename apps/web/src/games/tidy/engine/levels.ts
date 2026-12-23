import type { Attr, LevelDef, RoundDef, Text } from './types';

/**
 * The path: 8 units of 8 levels (D-192, D-193). Units 1 to 4 teach, one idea a level, written by hand: one thing to
 * look at and a container for each (colours, kinds, sizes); a second look (shapes, a rule that changes over the same
 * things, the odd one out, two things on one sign, signs that count); all of it on a shelf that moves; then golden
 * things and the signs mixed. Units 5 to 8 are built by `built()` from a few numbers each (which ideas are in the mix,
 * how many rounds and things, how fast the shelf, how fine the differences) and rise a little with every level. The
 * last level of each unit is its boss. A level says what its signs sort by and how much there is to sort; which
 * colours, shapes and kinds, and where things lie, come from the seed, so no two plays look the same. No level can
 * be lost.
 */
export const UNIT_COUNT = 8;

/** A round in a line: what the signs sort by, the containers, the things, and whatever else the round has. */
const r = (by: Attr | readonly Attr[] | null, bins: number, things: number, more: Partial<RoundDef> = {}): RoundDef =>
  ({ by: by === null ? [] : typeof by === 'string' ? [by] : by, bins, things, ...more });
/** The things of the round before, sorted again by another attribute. */
const again = (by: Attr, shelf?: number): RoundDef => ({ by: [by], bins: 0, things: 0, same: true, ...(shelf ? { shelf } : {}) });

interface Row { title: Text; tip?: Text; rounds: RoundDef[] }

function unit(n: number, rows: Row[]): LevelDef[] {
  return rows.map((row, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: row.title,
    ...(row.tip ? { tip: row.tip } : {}),
    rounds: row.rounds,
    // the youngest may slip twice and keep the star; later once, twice on a boss
    misses: n === 1 || i === rows.length - 1 ? 2 : 1,
  }));
}

/* ---------------- units 5 to 8: built from a few numbers ---------------- */

/** What a built round is about. `again` is two rounds: colours, then the same things by size. */
export type Idea = 'hue' | 'food' | 'shape' | 'size' | 'odd' | 'two' | 'count' | 'again';

export interface UnitPlan {
  title: Text;
  about: Text;
  tip: Text;
  /** The eight levels' names, short enough for a phone's bar (D-204: they were made of the ideas they hold, and too long to read). */
  names: readonly Text[];
  /** The ideas in the mix: a level's rounds take them in turn, each level starting one further on. */
  ideas: readonly Idea[];
  /** Rounds, things a round and containers: in the unit's first level and in its seventh (the boss has a round more). */
  rounds: readonly [number, number];
  things: readonly [number, number];
  bins: readonly [number, number];
  /** Seconds across the moving shelf, first level to last, and which rounds ride it: every one (1), every other (2), none (0). */
  shelf: readonly [number, number];
  shelfEvery: 0 | 1 | 2;
  /** How fine the differences: 0 plain; 1 something else differs too; 2 the odd ones are near misses, in three values. */
  fine: 0 | 1 | 2;
  /** Golden things a round. */
  golden: number;
}

export const PLANS: readonly UnitPlan[] = [
  { title: { ro: 'Coșuri de toamnă', en: 'Autumn Baskets' },
    about: { ro: 'Mese tot mai pline: culori, feluri, forme, mărimi și câte un intrus.', en: 'Ever fuller tables: colours, kinds, shapes, sizes and an odd one now and then.' },
    tip: { ro: 'De aici, fiecare nivel e puțin mai mare decât cel dinainte. Un șir fără greșeli aduce cele mai multe puncte.', en: 'From here on each level is a little bigger than the last. A row without a slip is worth the most.' },
    names: [
      { ro: 'Primul coș', en: 'The First Basket' }, { ro: 'Frunze și forme', en: 'Leaves and Shapes' }, { ro: 'Mare, rotund, mic', en: 'Big, Round, Small' }, { ro: 'Cine nu e de aici?', en: 'Who Does Not Belong?' },
      { ro: 'Se întorc etichetele', en: 'The Labels Turn' }, { ro: 'Altă regulă, aceleași culori', en: 'A New Rule, the Same Colours' }, { ro: 'Coșuri pline', en: 'Full Baskets' }, { ro: 'Târgul de toamnă', en: 'The Autumn Fair' },
    ],
    ideas: ['hue', 'food', 'shape', 'size', 'odd', 'again'], rounds: [2, 3], things: [8, 12], bins: [3, 4], shelf: [0, 0], shelfEvery: 0, fine: 1, golden: 1 },
  { title: { ro: 'Raftul grăbit', en: 'The Busy Shelf' },
    about: { ro: 'Totul vine pe raft, de la un nivel la altul puțin mai repede.', en: 'Everything comes along the shelf, a little faster with every level.' },
    tip: { ro: 'Raftul merge tot mai repede. Ia întâi lucrul care e cel mai aproape de capăt.', en: 'The shelf gets quicker. Take the thing closest to the end first.' },
    names: [
      { ro: 'Pornește raftul', en: 'Off Goes the Shelf' }, { ro: 'Forme călătoare', en: 'Travelling Shapes' }, { ro: 'Un intrus în tren', en: 'An Odd One on the Train' }, { ro: 'Mici și mari, la rând', en: 'Small and Large, in Line' },
      { ro: 'Ochii pe raft', en: 'Eyes on the Shelf' }, { ro: 'Două pe etichetă', en: 'Two on the Label' }, { ro: 'Raftul zorește', en: 'The Shelf Speeds Up' }, { ro: 'Trenul plin', en: 'The Full Train' },
    ],
    ideas: ['hue', 'food', 'shape', 'odd', 'size', 'two'], rounds: [2, 3], things: [8, 12], bins: [3, 4], shelf: [14, 10.5], shelfEvery: 1, fine: 1, golden: 1 },
  { title: { ro: 'Etichete istețe', en: 'Clever Labels' },
    about: { ro: 'Etichete duble, borcane care numără și intruși care seamănă, pe masă și pe raft.', en: 'Double labels, jars that count and odd ones that look alike, on the table and on the shelf.' },
    tip: { ro: 'Etichetele cer tot mai mult: două lucruri deodată, un număr, sau nimic din ce vezi. Citește-le întâi.', en: 'The labels ask for more: two things at once, a number, or none of what you see. Read them first.' },
    names: [
      { ro: 'Citește de două ori', en: 'Read It Twice' }, { ro: 'Câte au loc?', en: 'How Many Fit In?' }, { ro: 'Seamănă, dar nu e', en: 'It Looks Right, but No' }, { ro: 'Regula cea nouă', en: 'The Brand New Rule' },
      { ro: 'Etichete cu două semne', en: 'Labels with Two Signs' }, { ro: 'Numără din mers', en: 'Count on the Go' }, { ro: 'Fără să te păcălești', en: 'No Fooling You' }, { ro: 'Maestrul etichetelor', en: 'Master of Labels' },
    ],
    ideas: ['two', 'count', 'odd', 'again', 'shape', 'two', 'count'], rounds: [3, 4], things: [9, 12], bins: [3, 4], shelf: [13, 10.5], shelfEvery: 2, fine: 2, golden: 2 },
  { title: { ro: 'Cămara de iarnă', en: 'The Winter Pantry' },
    about: { ro: 'Tot ce ai învățat, la un loc: cămara trebuie să fie gata până vine zăpada.', en: 'Everything you have learned, together: the pantry must be ready before the snow.' },
    tip: { ro: 'Runde lungi, cu toate etichetele și cu raftul iute. Fără grabă: nimic nu se pierde, totul mai vine o dată.', en: 'Long rounds, with every label and a quick shelf. No rush: nothing is lost, everything comes round again.' },
    names: [
      { ro: 'Primul fulg', en: 'The First Snowflake' }, { ro: 'Borcane pentru iarnă', en: 'Jars for Winter' }, { ro: 'Numără proviziile', en: 'Count the Supplies' }, { ro: 'Musafiri pe raft', en: 'Guests on the Shelf' },
      { ro: 'Forme de turtă dulce', en: 'Gingerbread Shapes' }, { ro: 'Se schimbă vremea', en: 'The Weather Turns' }, { ro: 'Ultimele borcane', en: 'The Last Jars' }, { ro: 'Cămara e gata!', en: 'The Pantry Is Ready!' },
    ],
    ideas: ['hue', 'two', 'food', 'count', 'odd', 'shape', 'again', 'size', 'two'], rounds: [3, 4], things: [10, 12], bins: [4, 4], shelf: [12, 9], shelfEvery: 2, fine: 2, golden: 2 },
];

const lerp = (ends: readonly [number, number], f: number): number => ends[0] + (ends[1] - ends[0]) * f;
const ONE: readonly Attr[] = ['hue', 'food', 'shape'];
const TWO: ReadonlyArray<readonly [Attr, Attr]> = [['hue', 'size'], ['hue', 'shape'], ['food', 'size'], ['shape', 'size']];

/** An idea as one round (or two, for the rule that changes), `k` choosing among the forms it can take. */
function roundsOf(idea: Idea, p: UnitPlan, things: number, bins: number, shelf: number, k: number): RoundDef[] {
  const more: Partial<RoundDef> = { ...(shelf ? { shelf } : {}), ...(p.golden ? { golden: p.golden } : {}) };
  const some = p.fine >= 2 ? 3 : 2;
  switch (idea) {
    case 'hue': return [r('hue', bins, things, { ...more, ...(p.fine ? { vary: { shape: some } } : {}) })];
    case 'food': return [r('food', bins, things, more)];
    case 'shape': return [r('shape', bins, things, { ...more, ...(p.fine ? { vary: { hue: some } } : {}) })];
    case 'size': return [r('size', 3, things, k % 2 ? { ...more, of: 'food' } : { ...more, ...(p.fine ? { vary: { hue: some } } : {}) })];
    case 'odd': return [r(ONE[k % ONE.length]!, Math.max(3, bins), things, { ...more, other: Math.max(2, Math.round(things / 4)), ...(p.fine >= 2 && k % 2 === 0 ? { near: true } : {}) })];
    // four signs where the differences are fine: three of them and the basket for the fourth sort, the near misses
    case 'two': return [r(TWO[k % TWO.length]!, Math.max(3, bins), things, { ...more, ...(p.fine >= 2 && bins >= 4 && k % 2 ? { other: 3 } : {}) })];
    case 'count': return [r(k % 3 === 2 ? null : ONE[k % ONE.length]!, Math.min(bins, Math.floor(things / 2)), things, { ...more, count: true, ...(k % 3 === 2 ? { vary: { hue: 3 } } : {}) })];
    case 'again': return [r('hue', Math.min(3, bins), things, { ...more, vary: p.fine >= 2 ? { size: 2, shape: 2 } : { size: 2 } }), again('size', shelf)];
  }
}

/** About the most things a level asks to be put away, over all its rounds. */
const LONGEST = 36;

/** A unit built from its plan: every level a little bigger than the one before, the boss the largest. */
function built(n: number, p: UnitPlan): LevelDef[] {
  return Array.from({ length: 8 }, (_, i): LevelDef => {
    const f = i / 7;
    const boss = i === 7;
    const want = Math.round(lerp(p.rounds, f)) + (boss ? 1 : 0);
    // (a long level is long by its rounds, not by its heaps: a small child stays with one for about a minute, D-207)
    const things = Math.min(Math.round(lerp(p.things, f)), Math.ceil(LONGEST / want));
    const bins = Math.round(lerp(p.bins, f));
    const cross = Math.round(lerp(p.shelf, f) * 2) / 2;
    const rounds: RoundDef[] = [];
    for (let j = 0; rounds.length < want; j++) {
      let idea = p.ideas[(i + j) % p.ideas.length]!;
      // (the rule that changes is two rounds: where one is left, the unit's first idea takes its place)
      if (idea === 'again' && want - rounds.length < 2) idea = p.ideas[0]!;
      const shelf = p.shelfEvery && (i + j) % p.shelfEvery === 0 ? cross : 0;
      rounds.push(...roundsOf(idea, p, things, bins, shelf, i + j));
    }
    return {
      id: `u${n}-${i + 1}`, unit: n, index: i + 1, ...(boss ? { boss: true } : {}),
      title: p.names[i]!,
      ...(i === 0 ? { tip: p.tip } : {}),
      rounds,
      misses: boss ? 2 : 1,
    };
  });
}

/* ---------------- the path ---------------- */

const TAUGHT: ReadonlyArray<{ title: Text; about: Text }> = [
  { title: { ro: 'Culori și feluri', en: 'Colours and Kinds' }, about: { ro: 'Fiecare lucru în borcanul lui: după culoare, după fel, după mărime.', en: 'Each thing into its own jar: by colour, by kind, by size.' } },
  { title: { ro: 'Uită-te de două ori', en: 'Look Twice' }, about: { ro: 'Forme, reguli care se schimbă, intruși și etichete care numără.', en: 'Shapes, rules that change, odd ones out and labels that count.' } },
  { title: { ro: 'Raftul care merge', en: 'The Moving Shelf' }, about: { ro: 'Lucrurile vin pe un raft care se mișcă încet. Ia-le pe rând!', en: 'Things come along a slow moving shelf. Take them one by one!' } },
  { title: { ro: 'Marea curățenie', en: 'The Big Tidy-Up' }, about: { ro: 'Lucruri aurii și toate etichetele, amestecate.', en: 'Golden things and all the labels, mixed.' } },
];

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> =
  [...TAUGHT, ...PLANS].map((u, i) => ({ unit: i + 1, title: u.title, about: u.about }));

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Două culori', en: 'Two Colours' }, tip: { ro: 'Trage fiecare jucărie în borcanul care are culoarea ei pe etichetă.', en: 'Drag each toy into the jar with its colour on the label.' },
      rounds: [r('hue', 2, 4), r('hue', 2, 6)] },
    { title: { ro: 'Trei culori', en: 'Three Colours' }, tip: { ro: 'Acum sunt trei borcane. Uită-te la etichetă înainte să dai drumul.', en: 'Now there are three jars. Look at the label before you let go.' },
      rounds: [r('hue', 3, 6), r('hue', 3, 6)] },
    { title: { ro: 'Mere și morcovi', en: 'Apples and Carrots' }, tip: { ro: 'Eticheta poate arăta un fel de mâncare: merele cu merele, morcovii cu morcovii.', en: 'A label can show a food: apples with apples, carrots with carrots.' },
      rounds: [r('food', 2, 6, { fixed: [0, 1] }), r('food', 2, 6)] },
    { title: { ro: 'Trei feluri', en: 'Three Kinds' }, tip: { ro: 'Mere, morcovi, căpșuni, ghinde: fiecare fel are borcanul lui.', en: 'Apples, carrots, strawberries, acorns: each kind has a jar of its own.' },
      rounds: [r('food', 3, 6), r('food', 3, 9)] },
    { title: { ro: 'Patru borcane', en: 'Four Jars' }, tip: { ro: 'Patru borcane la rând. Ia-o încet: caută eticheta, apoi dă drumul.', en: 'Four jars in a row. Take your time: find the label, then let go.' },
      rounds: [r('hue', 4, 8), r('food', 4, 8)] },
    { title: { ro: 'Mare și mic', en: 'Big and Small' }, tip: { ro: 'Borcanul mare ia lucrurile mari, borcanul mic pe cele mici.', en: 'The big jar takes the big things, the small jar the small ones.' },
      rounds: [r('size', 2, 6), r('size', 2, 6, { of: 'food' })] },
    { title: { ro: 'Mic, mijlociu, mare', en: 'Small, Medium, Large' }, tip: { ro: 'Trei mărimi, trei borcane: cel din mijloc e pentru cele mijlocii.', en: 'Three sizes, three jars: the middle one is for the medium things.' },
      rounds: [r('size', 3, 6), r('size', 3, 9, { of: 'food' })] },
    { title: { ro: 'Cămara lui Ilinca', en: 'Ilinca’s Pantry' }, tip: { ro: 'La fiecare rundă, etichetele cer altceva: culoare, fel, mărime.', en: 'Each round the labels ask for something else: colour, kind, size.' },
      rounds: [r('hue', 3, 6), r('food', 3, 6), r('size', 3, 6)] },
  ]),
  ...unit(2, [
    { title: { ro: 'Forme', en: 'Shapes' }, tip: { ro: 'Eticheta gri arată o formă: intră toate culorile care au forma aceea.', en: 'A grey label shows a shape: every colour of that shape goes in.' },
      rounds: [r('shape', 2, 6), r('shape', 3, 9, { vary: { hue: 2 } })] },
    { title: { ro: 'Regula se schimbă', en: 'The Rule Changes' }, tip: { ro: 'Aceleași jucării, altă regulă: etichetele se întorc. Uită-te din nou!', en: 'The same toys, a new rule: the labels turn over. Look again!' },
      rounds: [r('hue', 2, 6, { vary: { size: 2 } }), again('size'), r('shape', 2, 6, { vary: { hue: 2 } }), again('hue')] },
    { title: { ro: 'Intrusul', en: 'The Odd One Out' }, tip: { ro: 'Ce nu se potrivește cu nicio etichetă merge în coșul cu semnul punctat.', en: 'What fits no label goes into the basket with the dotted sign.' },
      rounds: [r('food', 3, 7, { other: 2 }), r('hue', 3, 8, { other: 2 })] },
    { title: { ro: 'Două deodată', en: 'Two at Once' }, tip: { ro: 'O etichetă poate cere două lucruri deodată: mare ȘI roșu. Uită-te la amândouă.', en: 'A label can ask two things at once: big AND red. Check them both.' },
      rounds: [r(['hue', 'size'], 3, 6), r(['hue', 'shape'], 3, 9)] },
    { title: { ro: 'Câte trei', en: 'Three in Each' }, tip: { ro: 'Punctele spun câte lucruri încap. Numără: câte trei în fiecare!', en: 'The dots say how many things fit. Count: three in each!' },
      rounds: [r(null, 2, 6, { count: true, vary: { hue: 2 } }), r(null, 3, 9, { count: true, vary: { hue: 3 } })] },
    { title: { ro: 'Masa plină', en: 'A Full Table' }, tip: { ro: 'Multe lucruri pe masă. Ia-le pe rând, fără grabă: un șir fără greșeli aduce mai multe puncte.', en: 'A lot on the table. Take them one by one, no hurry: a row without a slip is worth more.' },
      rounds: [r('hue', 3, 12, { vary: { shape: 3 } }), r('shape', 3, 12, { vary: { hue: 3 } })] },
    { title: { ro: 'Toate etichetele', en: 'Every Label' }, tip: { ro: 'Fiecare rundă are alt fel de etichetă. Citește-o înainte să începi.', en: 'Every round has another kind of label. Read it before you begin.' },
      rounds: [r('food', 3, 7, { other: 2 }), r(['shape', 'size'], 3, 6), r('hue', 3, 7, { count: true }), r('size', 3, 6, { vary: { hue: 2 } })] },
    { title: { ro: 'Rafturi pline', en: 'Full Shelves' },
      rounds: [r('hue', 3, 8, { vary: { size: 2 } }), again('size'), r(['hue', 'shape'], 4, 9, { other: 3 }), r('food', 3, 8, { count: true })] },
  ]),
  ...unit(3, [
    { title: { ro: 'Raftul pornește', en: 'The Shelf Starts' }, tip: { ro: 'Lucrurile vin pe raft. Ia-le înainte să plece; dacă pleacă, mai vin o dată.', en: 'Things ride along the shelf. Take each before it leaves; if it does, it comes round again.' },
      rounds: [r('hue', 2, 8, { shelf: 20 })] },
    { title: { ro: 'Trei pe raft', en: 'Three on the Shelf' }, tip: { ro: 'Trei borcane și raftul care merge. Ochii pe etichetă, apoi pe raft.', en: 'Three jars and a moving shelf. Eyes on the label, then on the shelf.' },
      rounds: [r('food', 3, 10, { shelf: 18 })] },
    { title: { ro: 'Puțin mai repede', en: 'A Little Faster' }, tip: { ro: 'Raftul merge mai repede. Începe cu lucrul cel mai aproape de capăt.', en: 'The shelf moves faster. Start with the thing closest to the end.' },
      rounds: [r('shape', 3, 12, { shelf: 13, vary: { hue: 2 } })] },
    { title: { ro: 'Intrusul de pe raft', en: 'The Odd One on the Shelf' }, tip: { ro: 'Printre jucării vin și intruși. Ei merg în coșul cu semnul punctat.', en: 'Odd ones ride in among the toys. They go into the basket with the dotted sign.' },
      rounds: [r('hue', 3, 12, { other: 3, shelf: 15 })] },
    { title: { ro: 'Mărimi pe raft', en: 'Sizes on the Shelf' }, tip: { ro: 'Mic, mijlociu sau mare? Pe raft trebuie să vezi mărimea din mers.', en: 'Small, medium or large? On the shelf you have to tell the size as it goes.' },
      rounds: [r('size', 3, 12, { shelf: 15, vary: { hue: 2 } })] },
    { title: { ro: 'Două deodată pe raft', en: 'Two at Once on the Shelf' }, tip: { ro: 'Etichete cu două lucruri, pe raftul care merge: culoare ȘI mărime.', en: 'Labels with two things, on the moving shelf: colour AND size.' },
      rounds: [r(['hue', 'size'], 3, 12, { shelf: 15 })] },
    { title: { ro: 'Pauză, etichetă nouă', en: 'A Pause, a New Label' }, tip: { ro: 'Când raftul se oprește, etichetele se întorc: altă regulă. Uită-te înainte să pornească iar.', en: 'When the shelf stops, the labels turn over: a new rule. Look before it starts again.' },
      rounds: [r('hue', 3, 8, { shelf: 14 }), r('shape', 3, 8, { shelf: 14 }), r('food', 3, 8, { shelf: 14 })] },
    { title: { ro: 'Raftul cel lung', en: 'The Long Shelf' },
      rounds: [r('food', 4, 10, { shelf: 14 }), r(['hue', 'shape'], 3, 9, { shelf: 14 }), r('size', 3, 9, { shelf: 13, of: 'food' }), r('hue', 3, 12, { other: 3, shelf: 13 })] },
  ]),
  ...unit(4, [
    { title: { ro: 'Lucruri aurii', en: 'Golden Things' }, tip: { ro: 'Lucrurile care strălucesc valorează de trei ori mai mult. Merg după etichetă, ca toate celelalte.', en: 'The things that shine are worth three times as much. They go by their label like the rest.' },
      rounds: [r('food', 3, 9, { golden: 2 }), r('hue', 3, 9, { golden: 3 })] },
    { title: { ro: 'Altă regulă la fiecare rundă', en: 'A New Rule Every Round' }, tip: { ro: 'Culoare, apoi mărime, apoi formă: aceleași jucării de fiecare dată. Privește cum se întorc etichetele.', en: 'Colour, then size, then shape: the same toys every time. Watch the labels turn over.' },
      rounds: [r('hue', 2, 8, { vary: { size: 2, shape: 2 } }), again('size'), again('shape'), r('food', 3, 9)] },
    { title: { ro: 'Patru etichete duble', en: 'Four Double Labels' }, tip: { ro: 'Patru borcane, câte două lucruri pe fiecare etichetă. Verifică-le pe amândouă.', en: 'Four jars, two things on every label. Check them both.' },
      rounds: [r(['hue', 'size'], 4, 12), r(['shape', 'size'], 4, 12, { vary: { hue: 2 } })] },
    { title: { ro: 'Câte încap?', en: 'How Many Fit?' }, tip: { ro: 'Două borcane cer același lucru, dar nu același număr. Numără punctele!', en: 'Two jars ask for the same thing, but not the same number. Count the dots!' },
      rounds: [r('hue', 3, 9, { count: true }), r('food', 4, 12, { count: true })] },
    { title: { ro: 'Numărăm pe raft', en: 'Counting on the Shelf' }, tip: { ro: 'Un borcan plin nu mai primește nimic. Pe raft, numeri din mers.', en: 'A full jar takes no more. On the shelf you count as you go.' },
      rounds: [r(null, 3, 9, { count: true, shelf: 16, vary: { hue: 3 } }), r('hue', 3, 10, { count: true, shelf: 15 })] },
    { title: { ro: 'Aproape la fel', en: 'Nearly the Same' }, tip: { ro: 'Unele seamănă: culoarea bună, forma greșită. Acelea merg în coș.', en: 'Some look almost right: the right colour, the wrong shape. Those go into the basket.' },
      rounds: [r(['hue', 'shape'], 3, 10, { other: 4 }), r(['food', 'size'], 4, 12, { other: 3 })] },
    { title: { ro: 'Raft iute, lucruri aurii', en: 'A Quick Shelf, Golden Things' }, tip: { ro: 'Raftul e iute și aduce lucruri aurii. Nu le lăsa să facă turul!', en: 'The shelf is quick and brings golden things. Do not let them go round!' },
      rounds: [r('hue', 4, 10, { shelf: 11, golden: 2 }), r('shape', 3, 10, { shelf: 11, golden: 2, vary: { hue: 2 } }), r('food', 4, 10, { shelf: 11, golden: 2 })] },
    { title: { ro: 'Curățenia cea mare', en: 'The Great Tidy-Up' },
      rounds: [
        r('hue', 3, 8, { vary: { size: 2, shape: 2 }, golden: 2 }), again('size'), again('shape'), r('food', 3, 8, { count: true }),
        r(['hue', 'size'], 4, 10, { shelf: 13, golden: 2 }), r('food', 4, 10, { other: 3, shelf: 12, golden: 2 }),
      ] },
  ]),
  ...PLANS.flatMap((p, i) => built(TAUGHT.length + i + 1, p)),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
