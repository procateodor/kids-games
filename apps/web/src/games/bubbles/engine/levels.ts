import type { Goal, LevelDef, Preview, Text } from './types';

/**
 * The adventure: 3 units of 8 clusters, each teaching one thing. Unit 1 is the aim and the pop (three alike, letting
 * a bunch fall, the wall, the swap, fireflies, shots in a row), with the shot's whole way shown; unit 2 the pond's
 * tricks (more colours, the rainbow bubble, stones, the splash bubble), with the line shown up to the first wall;
 * unit 3 the deep pond (six colours, a short line, a ceiling that comes down). The last of each unit is its boss.
 *
 * A cluster is drawn in signs, a row a line: 10 signs in the long rows, 9 in the short ones between them (written
 * half a bubble in). `.` nothing, a–f a colour (red heart, blue drop, yellow star, green leaf, purple ring, orange
 * moon), R a rainbow bubble, S a stone, B a splash bubble, F a firefly's bubble.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Primele bule', en: 'First Bubbles' }, about: { ro: 'Țintește, potrivește trei și privește-le cum pocnesc.', en: 'Aim, match three and watch them pop.' } },
  { unit: 2, title: { ro: 'Trucurile iazului', en: 'Pond Tricks' }, about: { ro: 'Bule-curcubeu, pietre și stropi: iazul are trucurile lui.', en: 'Rainbow bubbles, stones and splashes: the pond has its tricks.' } },
  { unit: 3, title: { ro: 'Iazul adânc', en: 'The Deep Pond' }, about: { ro: 'Șase culori, o linie scurtă și un tavan care coboară.', en: 'Six colours, a short line and a ceiling that comes down.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  rows: string[];
  goal?: Goal;
  /** Shots for the level, the shots to have left for the third star and the score for the second. */
  shots: number;
  spare: number;
  par: number;
  preview?: Preview;
  sink?: number;
  rainbow?: number;
  splash?: number;
  paint?: number;
}

/** So many bubbles gone with one shot leave a long breath (D-283), from the first unit's last level on; endless asks for more (config.ts). */
export const BREATH_AT = 6;
export const FIRST_BREATH = 'u1-8';

/** How much of the shot's way each unit shows. */
const SHOWN: Record<1 | 2 | 3, Preview> = { 1: 'full', 2: 'bounce', 3: 'short' };

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    layout: r.rows,
    goal: r.goal ?? { kind: 'clear' },
    shots: r.shots,
    spare: r.spare,
    par: r.par,
    preview: r.preview ?? SHOWN[n],
    ...(r.sink ? { sinkEvery: r.sink } : {}),
    ...(r.rainbow ? { rainbowEvery: r.rainbow } : {}),
    ...(r.splash ? { splashEvery: r.splash } : {}),
    ...(r.paint ? { paintEvery: r.paint } : {}),
    ...(`u${n}-${i + 1}` >= FIRST_BREATH ? { breath: BREATH_AT } : {}),
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Prima bulă', en: 'First Bubble' }, tip: { ro: 'Țintește spre două bule de aceeași culoare și suflă a treia: trei la un loc pocnesc.', en: 'Aim at two bubbles of the same colour and blow a third: three together pop.' },
      rows: ['.aa.bb.aa.'], shots: 24, spare: 18, par: 300 },
    { title: { ro: 'Lasă-le să cadă', en: 'Let Them Fall' }, tip: { ro: 'Pocnește bulele de sus: tot ce atârna de ele cade în apă și aduce puncte în plus.', en: 'Pop the bubbles on top: everything hanging from them falls into the water for extra points.' },
      rows: ['.aa.bb.aa.', ' .b.....b.', '.bb....bb.'], shots: 22, spare: 14, par: 400 },
    { title: { ro: 'Trei culori', en: 'Three Colours' }, tip: { ro: 'Fiecare culoare are semnul ei: inimă, picătură, stea. Potrivește semnele.', en: 'Each colour has its own sign: a heart, a drop, a star. Match the signs.' },
      rows: ['aabbccbbaa', ' abbcccbba', '.a.b..b.a.'], shots: 36, spare: 26, par: 850 },
    { title: { ro: 'Din perete', en: 'Off the Wall' }, tip: { ro: 'Bula sare din perete. Țintește spre perete ca să ajungi după colț, la bulele de sus.', en: 'A bubble bounces off the wall. Aim at the wall to reach round the corner, to the bubbles on top.' },
      rows: ['..aabbcc..', ' ..a.b.c..', '..aabbcc..', ' ..a.b.c..', '.bbccaabb.'], shots: 24, spare: 15, par: 450 },
    { title: { ro: 'Schimbă bula', en: 'Swap' }, tip: { ro: 'Atinge bula care așteaptă lângă Oac (sau apasă S) și cele două își schimbă locul.', en: 'Tap the bubble waiting beside Oac (or press S) and the two change places.' },
      rows: ['aa..bb..cc', ' a...b...c', '.b...c...a'], shots: 28, spare: 20, par: 500 },
    { title: { ro: 'Licuricii', en: 'The Fireflies' }, tip: { ro: 'Pocnește bulele de lângă un licurici sau lasă-i bula să cadă: licuriciul zboară liber.', en: 'Pop the bubbles next to a firefly, or let its bubble fall: the firefly flies free.' },
      rows: ['..aa..bb..', ' ..F...F..', '..cc..cc..'], goal: { kind: 'flies', n: 2 }, shots: 12, spare: 7, par: 350 },
    { title: { ro: 'Una după alta', en: 'One After Another' }, tip: { ro: 'Dacă pocnești ceva cu fiecare bulă, punctele cresc: ×2, ×3, până la ×5.', en: 'Pop something with every bubble and the points grow: ×2, ×3, up to ×5.' },
      rows: ['aabbccaabb', ' bccaabbcc', 'ccaabbccaa', ' abbccaabb'], goal: { kind: 'score', n: 800 }, shots: 22, spare: 9, par: 950 },
    { title: { ro: 'Ciorchinele mare', en: 'The Big Bunch' }, tip: { ro: 'Șase dintr-o suflare și Oac păstrează una lungă! Atinge frunza când vrei s-o sufli.', en: 'Six in one breath and Oac keeps a long one! Tap the leaf when you want to blow it.' },
      rows: ['aabbccbbaa', ' abFcccFba', 'ccaabbaacc', ' c.ab.ba.c', '....aa....'], shots: 30, spare: 14, par: 1350 },
  ]),
  ...unit(2, [
    { title: { ro: 'Patru culori', en: 'Four Colours' }, tip: { ro: 'A apărut frunza verde. Uită-te ce bulă urmează și gândește cu un pas înainte.', en: 'The green leaf joins in. Look at the bubble that comes next and think one step ahead.' },
      rows: ['aabbccddaa', ' cddaabbcc', 'aabbccddaa', ' c.d.a.b.c'], shots: 75, spare: 32, par: 1750 },
    { title: { ro: 'Bula-curcubeu', en: 'The Rainbow Bubble' }, tip: { ro: 'Bula-curcubeu ține loc de orice culoare: pune-o lângă două la fel.', en: 'The rainbow bubble stands for any colour: put it next to two alike.' },
      rows: ['.aa.bb.cc.', ' .dd.R.dd.', '..c.aa.b..'], rainbow: 3, shots: 20, spare: 10, par: 500 },
    { title: { ro: 'Cinci culori', en: 'Five Colours' }, tip: { ro: 'Inelul mov e a cincea culoare. Schimbă bula când cea din față nu are pereche.', en: 'The purple ring is the fifth colour. Swap when the bubble in front has no match.' },
      rows: ['aabbccddee', ' cddeeaabb', 'ee.abb.cdd', ' b...d...a'], shots: 85, spare: 40, par: 1750 },
    { title: { ro: 'Pietrele', en: 'The Stones' }, tip: { ro: 'Pietrele nu pocnesc. Cad doar când pocnești bulele de care atârnă.', en: 'Stones never pop. They only fall when you pop the bubbles they hang from.' },
      rows: ['aabbccddee', ' S.S.S.S.S', 'eeaabbccdd', ' c.d.e.a.b'], shots: 75, spare: 40, par: 1750 },
    { title: { ro: 'Pe după pietre', en: 'Round the Stones' }, tip: { ro: 'Nu ajungi direct la bulele de sus: trimite bula din perete, pe deasupra pietrelor.', en: 'You cannot reach the top bubbles straight on: send the bubble off the wall, over the stones.' },
      rows: ['...aabb...', ' ...acb...', '...aabb...', ' ...acb...', '...SSSS...', ' .bb...dd.'], preview: 'full', shots: 22, spare: 13, par: 500 },
    { title: { ro: 'Bula cu stropi', en: 'The Splash Bubble' }, tip: { ro: 'Bula cu stropi pocnește tot ce o atinge: toate bulele din jurul ei.', en: 'The splash bubble pops everything it touches: all the bubbles round it.' },
      rows: ['aabcddcbaa', ' aBbcdcbBa', 'aab.cc.baa'], splash: 4, shots: 38, spare: 18, par: 900 },
    { title: { ro: 'Roiul', en: 'The Swarm' }, tip: { ro: 'Nu trebuie să golești tot: eliberează licuricii cu cât mai puține bule.', en: 'No need to clear it all: free the fireflies with as few bubbles as you can.' },
      rows: ['aabbccddee', ' F.F.F.F.F', 'eeddaabbcc'], goal: { kind: 'flies', n: 4 }, shots: 23, spare: 15, par: 650 },
    { title: { ro: 'Comoara iazului', en: 'The Pond’s Treasure' }, tip: { ro: 'Curcubeu, pietre, stropi și licurici la un loc. Caută bulele care țin ciorchinele.', en: 'Rainbows, stones, splashes and fireflies together. Look for the bubbles that hold the bunch up.' },
      rows: ['bbccddeeaa', ' dSeabbbSc', 'aabbccddee', ' cdFeBaFbb', 'eeaaRRccdd', ' b.cd.ee.a'], rainbow: 5, shots: 96, spare: 33, par: 2400 },
  ]),
  ...unit(3, [
    { title: { ro: 'Șase culori', en: 'Six Colours' }, tip: { ro: 'Luna portocalie e a șasea culoare. Cu atâtea culori, schimbul de bule te scapă des.', en: 'The orange moon is the sixth colour. With so many colours, swapping saves you often.' },
      rows: ['aabbccddee', ' cddeeffaa', 'ee.faa.bcc', ' a...c...e'], preview: 'bounce', shots: 100, spare: 52, par: 2000 },
    { title: { ro: 'Linia scurtă', en: 'The Short Line' }, tip: { ro: 'De acum linia arată doar începutul drumului. Închipuie-ți restul înainte să sufli.', en: 'From now on the line shows only the start of the way. Picture the rest before you blow.' },
      rows: ['ccddeeffaa', ' abbccddee', 'ee.faa.bcc', ' .d.....f.'], shots: 100, spare: 50, par: 2000 },
    { title: { ro: 'Tavanul coboară', en: 'The Ceiling Comes Down' }, tip: { ro: 'La câteva bule suflate tavanul coboară un rând. Când tremură, urmează să coboare.', en: 'Every few bubbles the ceiling comes down a row. When it trembles, it is about to.' },
      rows: ['aabbccddee', ' cddeeffaa', 'eeffaabbcc', ' abb.c.dee'], sink: 9, shots: 61, spare: 14, par: 1700 },
    { title: { ro: 'Licurici grăbiți', en: 'Fireflies in a Hurry' },
      rows: ['aabbccddee', ' cFdeeFfaa', 'eeffaabbcc', ' aFbccdFee', 'cc.dFee.aa'], goal: { kind: 'flies', n: 4 }, sink: 6, shots: 31, spare: 11, par: 650 },
    { title: { ro: 'Ciorchinele uriaș', en: 'The Giant Bunch' }, tip: { ro: 'Culorile se țin în șiruri lungi: o bulă bine pusă pocnește un șir întreg.', en: 'The colours run in long strings: one well-placed bubble pops a whole string.' },
      rows: ['aabbccddee', ' cddeeffaa', 'eeffaabbcc', ' abbccddee', 'ccddeeffaa', ' effaabbcc', 'aa.bb..dd.'], sink: 12, rainbow: 6, shots: 70, spare: 18, par: 2500 },
    { title: { ro: 'Pietre sub tavan', en: 'Stones under the Ceiling' }, tip: { ro: 'Bula-pensulă vopsește tot ce atinge într-o singură culoare și le pocnește pe toate.', en: 'The paint bubble paints all it touches one colour, and pops them all.' },
      rows: ['ccddeeffaa', ' abbccddee', 'eeffaabbcc', ' cSdeefSaa', 'aab....dee'], sink: 12, rainbow: 6, paint: 5, shots: 80, spare: 27, par: 2150 },
    { title: { ro: 'De toate', en: 'A Bit of Everything' },
      rows: ['aabbccddee', ' cBdeeffBa', 'eeffRRbbcc', ' aFbccdFee', 'ccddeeffaa', ' e.fa.bb.c'], sink: 7, rainbow: 5, splash: 7, paint: 8, shots: 60, spare: 20, par: 1550 },
    { title: { ro: 'Adâncul iazului', en: 'The Deep of the Pond' }, tip: { ro: 'Cel mai mare ciorchine din iaz. Începe de jos și nu lăsa tavanul să te prindă.', en: 'The biggest bunch in the pond. Start from below and do not let the ceiling catch you.' },
      rows: ['aabbccddee', ' cFdeeffSa', 'eeffaabbcc', ' aSbcFddee', 'ccddeeffaa', ' efBaabbFc', 'aabbccddee', ' c.d.e.f.a'], sink: 10, rainbow: 6, splash: 9, paint: 11, shots: 82, spare: 24, par: 3550 },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
