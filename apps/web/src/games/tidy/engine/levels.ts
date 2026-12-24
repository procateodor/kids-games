import type { FriendId } from '../../kit/cast';
import { roundThings } from './deal';
import type { Attr, LevelDef, RoundDef, Text } from './types';

/**
 * The path: 8 units of 8 levels (D-192, D-193). Units 1 to 4 teach, one idea a level, written by hand: one thing to
 * look at and a container for each (colours, kinds, sizes); a second look (shapes, a rule that changes over the same
 * things, the odd one out, two things on one sign, signs that count); all of it on a shelf that moves; then golden
 * things and the signs mixed. In units 5 to 8 every level is an errand of its own, which its name and tip tell: a string
 * of beads, a recipe, a jar with one of each, a shelf that runs backwards, baubles for the tree. They ask for nothing
 * that was not taught; the unit grows a little from its first level to its last, and its shelf a little quicker. The
 * last level of each unit is its boss. A level says what its signs sort by and how much there is to sort; which
 * colours, shapes and kinds, and where things lie, come from the seed, so no two plays look the same. No level can
 * be lost.
 */
export const UNIT_COUNT = 8;

/** A round in a line: what the signs sort by, the containers, the things, and whatever else the round has. */
const r = (by: Attr | readonly Attr[] | null, bins: number, things: number, more: Partial<RoundDef> = {}): RoundDef =>
  ({ by: by === null ? [] : typeof by === 'string' ? [by] : by, bins, things, ...more });
/** The things of the round before, sorted again by another attribute. */
const again = (by: Attr, shelf?: number, back = false): RoundDef => ({ by: [by], bins: 0, things: 0, same: true, ...(shelf ? { shelf } : {}), ...(back ? { back } : {}) });
/** Sharing out: a round of so many containers, each wanting one of so many kinds. */
const each = (by: Attr, bins: number, kinds: number, more: Partial<RoundDef> = {}): RoundDef => r(null, bins, bins * kinds, { each: by, ...more });

interface Row { title: Text; tip?: Text; guest?: FriendId; rounds: RoundDef[] }

function unit(n: number, rows: Row[]): LevelDef[] {
  return rows.map((row, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: row.title,
    ...(row.tip ? { tip: row.tip } : {}),
    ...(row.guest ? { guest: row.guest } : {}),
    rounds: row.rounds,
    // the youngest may slip twice and keep the star, later once, twice on a boss; and on a long level one thing in ten
    // (one slip in forty things was a star that no child had from unit 4 on)
    misses: Math.max(n === 1 || i === rows.length - 1 ? 2 : 1, Math.round(roundThings(row.rounds).reduce((a, b) => a + b, 0) / 10)),
  }));
}

/* ---------------- the path ---------------- */

const CHAPTERS: ReadonlyArray<{ title: Text; about: Text }> = [
  { title: { ro: 'Culori și feluri', en: 'Colours and Kinds' }, about: { ro: 'Fiecare lucru în borcanul lui: după culoare, după fel, după mărime.', en: 'Each thing into its own jar: by colour, by kind, by size.' } },
  { title: { ro: 'Uită-te de două ori', en: 'Look Twice' }, about: { ro: 'Forme, reguli care se schimbă, intruși și etichete care numără.', en: 'Shapes, rules that change, odd ones out and labels that count.' } },
  { title: { ro: 'Raftul care merge', en: 'The Moving Shelf' }, about: { ro: 'Lucrurile vin pe un raft care se mișcă încet. Ia-le pe rând!', en: 'Things come along a slow moving shelf. Take them one by one!' } },
  { title: { ro: 'Marea curățenie', en: 'The Big Tidy-Up' }, about: { ro: 'Lucruri aurii și toate etichetele, amestecate.', en: 'Golden things and all the labels, mixed.' } },
  { title: { ro: 'Coșuri de toamnă', en: 'Autumn Baskets' }, about: { ro: 'Mărgele, rețete, coșuri împărțite frățește și târgul de toamnă.', en: 'Beads, recipes, baskets shared out fairly and the autumn fair.' } },
  { title: { ro: 'Raftul grăbit', en: 'The Busy Shelf' }, about: { ro: 'Trenuri de lucruri pe raft: colorate, aurii, unele chiar merg de-a-ndoaselea.', en: 'Trains of things along the shelf: coloured ones, golden ones, and some that run backwards.' } },
  { title: { ro: 'Etichete istețe', en: 'Clever Labels' }, about: { ro: 'Etichete duble, borcane în scăriță, curcubee în borcan și lucruri care seamănă.', en: 'Double labels, jars in steps, rainbows in a jar and things that look alike.' } },
  { title: { ro: 'Cămara de iarnă', en: 'The Winter Pantry' }, about: { ro: 'Globuri, turtă dulce și câte o pungă pentru fiecare: totul e gata până vine zăpada.', en: 'Baubles, gingerbread and a bag for everyone: all of it ready before the snow.' } },
];

export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> =
  CHAPTERS.map((u, i) => ({ unit: i + 1, title: u.title, about: u.about }));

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
      rounds: [r('food', 4, 8, { shelf: 13 }), r(['hue', 'shape'], 3, 6, { shelf: 13 }), r('size', 3, 6, { shelf: 12, of: 'food' }), r('hue', 3, 8, { other: 2, shelf: 12 })] },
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
  // (gold in every round from here on: one thing in units 5 and 6, two in units 7 and 8, and a whole train of it once)
  ...unit(5, [
    { title: { ro: 'Primul coș', en: 'The First Basket' }, tip: { ro: 'Am cules fructe și ghinde! Întâi fiecare fel în coșul lui, apoi pe mărimi.', en: 'We have been picking! First each kind into its own basket, then by size.' },
      rounds: [r('food', 3, 8, { golden: 1 }), r('size', 3, 8, { of: 'food', golden: 1 })] },
    { title: { ro: 'Șiragul de mărgele', en: 'A String of Beads' }, tip: { ro: 'Mărgelele stau pe șirag: una, alta, una, alta. Ia-le pe rând și spune ce urmează!', en: 'The beads are on a string: this one, that one, this one, that one. Take them in turn and say what comes next!' },
      rounds: [r('hue', 3, 9, { as: { shape: 0 }, march: 'turns', golden: 1 }), r('shape', 3, 9, { march: 'turns', golden: 1 })] },
    { title: { ro: 'Rețeta de compot', en: 'The Compote Recipe' }, tip: { ro: 'Rețeta cere patru dintr-un fel, trei din altul și două din al treilea. Punctele îți arată câte.', en: 'The recipe asks for four of one kind, three of another and two of the third. The dots show how many.' },
      rounds: [r('food', 3, 9, { counts: [4, 3, 2], golden: 1 }), r(['food', 'size'], 3, 9, { counts: [2, 4, 3], golden: 1 })] },
    { title: { ro: 'Cine nu e de aici?', en: 'Who Does Not Belong?' }, tip: { ro: 'S-au rătăcit câteva lucruri printre ale noastre. Ce nu are etichetă merge în coșul cu semnul punctat.', en: 'A few things have strayed in among ours. What has no label goes into the basket with the dotted sign.' },
      rounds: [r('hue', 3, 10, { other: 3, vary: { shape: 2 }, golden: 1 }), r('shape', 3, 10, { other: 3, near: true, vary: { hue: 2 }, golden: 1 })] },
    { title: { ro: 'Împărțim frățește', en: 'Fair Shares' }, tip: { ro: 'Toate coșurile vor la fel: câte unul din fiecare! Ce au deja se șterge de pe etichetă.', en: 'Every basket wants the same: one of each! What it already has fades from the label.' },
      rounds: [each('food', 3, 3, { golden: 1 }), each('hue', 3, 3, { golden: 1 }), each('shape', 4, 3, { golden: 1 })] },
    { title: { ro: 'Se întorc etichetele', en: 'The Labels Turn' }, tip: { ro: 'Aceleași jucării de trei ori: după culoare, după formă, după mărime. Doar etichetele se schimbă!', en: 'The same toys three times over: by colour, by shape, by size. Only the labels change!' },
      rounds: [r('hue', 3, 11, { vary: { size: 2, shape: 3 }, golden: 1 }), again('shape'), again('size')] },
    { title: { ro: 'Coșuri pline', en: 'Full Baskets' }, tip: { ro: 'Patru coșuri și o masă plină. Lucrurile stau gata grămăjoare: golește-le una câte una.', en: 'Four baskets and a full table. Things lie in little heaps already: empty them one by one.' },
      rounds: [r('food', 4, 12, { march: 'blocks', golden: 1 }), r(['food', 'size'], 4, 12, { march: 'blocks', golden: 1 }), r(['hue', 'shape'], 3, 9, { golden: 1 })] },
    { title: { ro: 'Târgul de toamnă', en: 'The Autumn Fair' }, tip: { ro: 'La târg e de toate: mărgele, o rețetă, coșuri împărțite frățește și câte un rătăcit. Oac se uită la tine!', en: 'There is everything at the fair: beads, a recipe, fair shares and a stray or two. Oac is watching you!' }, guest: 'oac',
      rounds: [r('hue', 3, 9, { march: 'turns', golden: 1 }), r('food', 3, 9, { counts: [2, 4, 3], golden: 1 }), each('shape', 3, 3, { golden: 1 }), r('size', 3, 10, { vary: { hue: 2 }, golden: 1 })] },
  ]),
  ...unit(6, [
    { title: { ro: 'Trenul colorat', en: 'The Coloured Train' }, tip: { ro: 'Vagoanele vin câte trei la fel, unul după altul. Când se schimbă culoarea, schimbă și borcanul!', en: 'The wagons come alike, one after another. When the colour changes, change the jar too!' },
      rounds: [r('hue', 3, 9, { march: 'blocks', shelf: 14, golden: 1 }), r('food', 3, 9, { march: 'blocks', shelf: 14, golden: 1 })] },
    { title: { ro: 'Raftul merge de-a-ndoaselea', en: 'The Shelf Runs Backwards' }, tip: { ro: 'Ia te uită: raftul vine din partea cealaltă! Capătul e acum în stânga.', en: 'Look at that: the shelf comes from the other side! Now it ends on the left.' },
      rounds: [r('shape', 3, 9, { back: true, vary: { hue: 2 }, shelf: 13.5, golden: 1 }), r('size', 3, 9, { back: true, of: 'food', shelf: 13.5, golden: 1 })] },
    { title: { ro: 'Un intrus în tren', en: 'An Odd One on the Train' }, tip: { ro: 'Cineva s-a urcat în trenul greșit! Cine nu are etichetă coboară în coșul cu semnul punctat.', en: 'Somebody got on the wrong train! Whoever has no label gets off at the basket with the dotted sign.' },
      rounds: [r('food', 3, 9, { other: 3, shelf: 13, golden: 1 }), r('hue', 3, 9, { other: 3, shelf: 13, golden: 1 })] },
    { title: { ro: 'Mici și mari, la rând', en: 'Small and Large, in Line' }, tip: { ro: 'Merg ca în parada poienii: mic, mijlociu, mare, și iar de la capăt. Cine vine acum?', en: 'They march as in the meadow’s parade: small, medium, large, and over again. Who comes next?' },
      rounds: [r('size', 3, 9, { march: 'turns', vary: { hue: 2 }, shelf: 12.5, golden: 1 }), r(['shape', 'size'], 4, 11, { march: 'turns', shelf: 12.5, golden: 1 })] },
    { title: { ro: 'Trenul de aur', en: 'The Golden Train' }, tip: { ro: 'Trenul ăsta aduce o mulțime de lucruri aurii. Fiecare valorează cât trei!', en: 'This train brings plenty of golden things. Each is worth as much as three!' },
      rounds: [r('hue', 3, 10, { shelf: 12, golden: 5 }), r('food', 3, 10, { shelf: 12, golden: 5 }), r('shape', 3, 10, { shelf: 12, golden: 5 })] },
    { title: { ro: 'Două pe etichetă', en: 'Two on the Label' }, tip: { ro: 'Eticheta arată două lucruri deodată. Un măr mare nu merge la merele mici!', en: 'The label shows two things at once. A large apple does not go with the small ones!' },
      rounds: [r(['food', 'size'], 3, 10, { shelf: 11.5, golden: 1 }), r(['hue', 'size'], 3, 11, { shelf: 11.5, golden: 1 }), r(['hue', 'shape'], 4, 12, { shelf: 11.5, golden: 1 })] },
    { title: { ro: 'Dus și întors', en: 'There and Back' }, tip: { ro: 'Trenul pleacă plin și se întoarce cu aceleași lucruri, din partea cealaltă. Dar etichetele sunt altele!', en: 'The train leaves full and comes back with the same things, from the other side. But the labels are new!' },
      rounds: [r('hue', 3, 9, { vary: { size: 2 }, shelf: 11, golden: 1 }), again('size', 11, true), r('shape', 3, 8, { vary: { hue: 2 }, shelf: 11, golden: 1 }), again('hue', 11, true)] },
    { title: { ro: 'Trenul plin', en: 'The Full Train' }, tip: { ro: 'Vagoane la fel, o paradă, un drum de-a-ndoaselea și un intrus: tot ce ai văzut pe raft, într-un singur tren.', en: 'Matching wagons, a parade, a trip backwards and an odd one: all you have seen on the shelf, in one train.' },
      rounds: [r('food', 4, 10, { march: 'blocks', shelf: 10.5, golden: 1 }), r('size', 3, 9, { march: 'turns', back: true, vary: { hue: 2 }, shelf: 10.5, golden: 1 }), r(['hue', 'shape'], 4, 9, { shelf: 10.5, golden: 1 }), r('hue', 3, 9, { other: 3, shelf: 10.5, golden: 1 })] },
  ]),
  ...unit(7, [
    { title: { ro: 'Citește de două ori', en: 'Read It Twice' }, tip: { ro: 'Fiecare etichetă cere două lucruri deodată. Uită-te întâi la unul, apoi la celălalt.', en: 'Every label asks for two things at once. Look at the one first, then at the other.' },
      rounds: [r(['hue', 'size'], 3, 9, { golden: 2 }), r(['food', 'size'], 4, 9, { shelf: 13, golden: 2 }), r(['hue', 'shape'], 3, 9, { golden: 2 })] },
    { title: { ro: 'Borcane în scăriță', en: 'Jars in Steps' }, tip: { ro: 'Primul borcan vrea unul, al doilea două, al treilea trei, al patrulea patru: ca o scăriță. Numără!', en: 'The first jar wants one, the second two, the third three, the fourth four: like steps. Count!' },
      rounds: [r(null, 4, 10, { counts: [1, 2, 3, 4], vary: { hue: 3 }, golden: 2 }), r('hue', 3, 9, { counts: [2, 3, 4], shelf: 12.5, golden: 2 }), r('food', 3, 8, { counts: [1, 3, 4], golden: 2 })] },
    { title: { ro: 'Seamănă, dar nu e', en: 'It Looks Right, but No' }, tip: { ro: 'Unele se prefac: forma e bună, culoarea nu. Pe cele care doar seamănă pune-le în coș.', en: 'Some are pretending: the right shape, the wrong colour. The ones that only look right go into the basket.' },
      rounds: [r(['hue', 'shape'], 4, 10, { other: 3, golden: 2 }), r('shape', 3, 10, { other: 3, near: true, vary: { hue: 3 }, shelf: 12, golden: 2 }), r(['food', 'size'], 4, 10, { other: 3, golden: 2 })] },
    { title: { ro: 'Regula cea nouă', en: 'The Brand New Rule' }, tip: { ro: 'Aceleași lucruri, întâi pe masă, apoi pe raft, apoi iar pe masă. De fiecare dată regula e alta.', en: 'The same things, first on the table, then on the shelf, then on the table again. Each time the rule is new.' },
      rounds: [r('hue', 3, 10, { vary: { size: 2, shape: 2 }, golden: 2 }), again('size', 12), again('shape')] },
    { title: { ro: 'Curcubeul din borcan', en: 'A Rainbow in Every Jar' }, tip: { ro: 'Mimi vrea câte un curcubeu în fiecare borcan: câte una din fiecare culoare! Apoi din fiecare formă și din fiecare bunătate.', en: 'Mimi wants a rainbow in every jar: one of every colour! Then one of every shape, and one of every treat.' }, guest: 'mimi',
      rounds: [each('hue', 3, 4, { golden: 2 }), each('shape', 3, 4, { shelf: 11.5, golden: 2 }), each('food', 3, 4, { golden: 2 })] },
    { title: { ro: 'Numără din mers', en: 'Count on the Go' }, tip: { ro: 'Raftul merge, borcanele numără. Când ultimul punct se umple, caută alt borcan.', en: 'The shelf moves and the jars count. When the last dot fills, look for another jar.' },
      rounds: [r(null, 3, 9, { count: true, vary: { shape: 3 }, shelf: 11.5, golden: 2 }), r('food', 4, 10, { count: true, shelf: 11.5, golden: 2 }), r('hue', 3, 9, { count: true, shelf: 11.5, golden: 2 }), r('size', 3, 6, { counts: [3, 1, 2], shelf: 11.5, golden: 2 })] },
    { title: { ro: 'Toate de aceeași culoare', en: 'All in One Colour' }, tip: { ro: 'S-a vărsat vopseaua și toate au aceeași culoare! Acum doar forma și mărimea te mai ajută.', en: 'The paint has spilled and everything is one colour! Now only the shape and the size can help you.' },
      rounds: [r('shape', 4, 12, { golden: 2 }), r(['shape', 'size'], 4, 12, { shelf: 11, golden: 2 }), r('size', 3, 12, { golden: 2 })] },
    { title: { ro: 'Maestrul etichetelor', en: 'Master of Labels' }, tip: { ro: 'Cinci runde, cinci feluri de etichete. Citește-o pe fiecare înainte să începi.', en: 'Five rounds, five kinds of label. Read each one before you begin.' },
      rounds: [r(['hue', 'size'], 4, 8, { golden: 2 }), r(null, 3, 8, { counts: [1, 3, 4], vary: { hue: 3 }, shelf: 10.5, golden: 2 }), r('shape', 3, 8, { other: 3, near: true, vary: { hue: 2 }, golden: 2 }), each('hue', 4, 2, { shelf: 10.5, golden: 2 }), r('food', 4, 8, { count: true, golden: 2 })] },
  ]),
  ...unit(8, [
    { title: { ro: 'Globuri pentru brad', en: 'Baubles for the Tree' }, tip: { ro: 'Împodobim bradul! Globurile merg pe culori, apoi mari și mici, iar la urmă steluțele, pe mărimi.', en: 'We are trimming the tree! The baubles go by colour, then big and small, and last the little stars, by size.' },
      rounds: [r('hue', 4, 10, { as: { shape: 0 }, golden: 2 }), r(['hue', 'size'], 4, 10, { as: { shape: 0 }, golden: 2 }), r('size', 3, 10, { as: { shape: 3, hue: 2 }, shelf: 12, golden: 2 })] },
    { title: { ro: 'Borcane pentru iarnă', en: 'Jars for Winter' }, tip: { ro: 'Punem provizii: fiecare fel în borcanul lui, apoi cele mari de cele mici, apoi după rețeta bunicii.', en: 'We are laying in supplies: each kind in its jar, then the big from the small, then by Grandma’s recipe.' },
      rounds: [r('food', 4, 10, { march: 'blocks', shelf: 11.5, golden: 2 }), r(['food', 'size'], 4, 10, { golden: 2 }), r('food', 4, 10, { counts: [4, 3, 2, 1], golden: 2 })] },
    { title: { ro: 'Câte o pungă pentru fiecare', en: 'A Bag for Everyone' }, tip: { ro: 'Martinel duce pungi cu daruri la toți prietenii. În fiecare pungă: câte unul din fiecare!', en: 'Martinel is taking gift bags to all the friends. In every bag: one of each!' }, guest: 'martinel',
      rounds: [each('hue', 4, 3, { golden: 2 }), each('food', 4, 3, { shelf: 11, golden: 2 }), each('shape', 3, 3, { golden: 2 })] },
    { title: { ro: 'Musafiri pe raft', en: 'Guests on the Shelf' }, tip: { ro: 'Țup a venit în vizită și i-a adus și pe alții! Musafirii fără etichetă stau în coșul cu semnul punctat.', en: 'Țup has come to visit, and brought others along! Guests without a label sit in the basket with the dotted sign.' }, guest: 'tup',
      rounds: [r('hue', 4, 11, { other: 4, shelf: 10.5, golden: 2 }), r('food', 4, 11, { other: 4, shelf: 10.5, golden: 2 }), r(['hue', 'shape'], 4, 11, { other: 4, shelf: 10.5, golden: 2 })] },
    { title: { ro: 'Forme de turtă dulce', en: 'Gingerbread Shapes' }, tip: { ro: 'Turta dulce abia a ieșit din cuptor, toată aurie-gălbuie. Pune-o pe forme, apoi mari și mici, apoi inimioarele.', en: 'The gingerbread is fresh from the oven, all of it golden yellow. Sort it by shape, then big and small, then the little hearts.' },
      rounds: [r('shape', 4, 12, { as: { hue: 2 }, golden: 2 }), r(['shape', 'size'], 4, 12, { as: { hue: 2 }, golden: 2 }), r('size', 3, 12, { as: { hue: 0, shape: 4 }, shelf: 10, golden: 2 })] },
    { title: { ro: 'Se schimbă vremea', en: 'The Weather Turns' }, tip: { ro: 'Bate vântul din altă parte: raftul se întoarce, etichetele se întorc și ele. Lucrurile sunt aceleași!', en: 'The wind has changed: the shelf turns round, and so do the labels. The things are the same!' },
      rounds: [r('hue', 3, 9, { vary: { size: 2, shape: 2 }, shelf: 10, golden: 2 }), again('shape', 10, true), again('size', 10), r('food', 4, 9, { shelf: 10, back: true, golden: 2 })] },
    { title: { ro: 'Ultimele borcane', en: 'The Last Jars' }, tip: { ro: 'Mai sunt puține locuri: unu, două, trei și patru. Numără punctele înainte să dai drumul.', en: 'Few places are left: one, two, three and four. Count the dots before you let go.' },
      rounds: [r(null, 4, 10, { counts: [1, 2, 3, 4], vary: { shape: 3 }, golden: 2 }), r(['food', 'size'], 4, 12, { counts: [1, 5, 2, 4], golden: 2 }), r(['hue', 'size'], 4, 12, { counts: [4, 2, 5, 1], shelf: 9.5, golden: 2 })] },
    { title: { ro: 'Cămara e gata!', en: 'The Pantry Is Ready!' }, tip: { ro: 'Încă puțin și vine zăpada: globuri, daruri, provizii și un drum de-a-ndoaselea. Apoi cămara e gata!', en: 'A little more and the snow will come: baubles, gifts, supplies and a trip backwards. Then the pantry is ready!' },
      rounds: [r('hue', 4, 8, { as: { shape: 0 }, march: 'turns', shelf: 9, golden: 2 }), each('food', 4, 2, { golden: 2 }), r(['shape', 'size'], 4, 8, { back: true, shelf: 9, golden: 2 }), r('food', 3, 8, { counts: [1, 3, 4], golden: 2 }), r('shape', 3, 8, { other: 3, near: true, vary: { hue: 3 }, golden: 2 })] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
