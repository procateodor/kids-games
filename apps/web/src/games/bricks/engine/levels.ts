import { FLIGHT } from './game';
import type { LevelDef, Text } from './types';

/**
 * The adventure: 3 units of 8 walls, each wall teaching one thing. Unit 1 is the ball and the paddle (moving, aiming,
 * tough blocks, the first gifts, combos, coins), unit 2 the stones that never break and the gifts that help round
 * them, unit 3 the walls that come down. The last wall of each unit is its boss: bigger, with everything the unit
 * taught. A wall is drawn in signs, ten a row: `.` nothing, a–f a plain block (red, orange, yellow, green, blue,
 * purple), T tough, S stone, * golden, and the gifts W (wide paddle), M (three balls), L (slow ball), N (net), K (the kite: the
 * ball flies to where the paddle is) and C (the comet: a ball that flies through the blocks). The comet hangs low in the biggest walls, where a full wall is over it.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Primele cuburi', en: 'First Blocks' }, about: { ro: 'Mișcă paleta, țintește și prinde cadourile.', en: 'Move the paddle, aim and catch the gifts.' } },
  { unit: 2, title: { ro: 'Zidul de piatră', en: 'The Stone Wall' }, about: { ro: 'Pietrele nu se sparg: găsește drumul pe lângă ele.', en: 'Stones never break: find the way round them.' } },
  { unit: 3, title: { ro: 'Zidul coboară', en: 'The Wall Comes Down' }, about: { ro: 'Zidul se apropie încet. Dărâmă-l la timp!', en: 'The wall creeps closer. Bring it down in time!' } },
];

interface Row {
  title: Text;
  tip?: Text;
  wall: string[];
  top?: number;
  sink?: number;
  drops?: number;
  /** The dandelions that wait on the paddle at the start. */
  blooms?: number;
}

/** The ball's pace and the paddle's width in each unit: slower and wider at first. */
const PACE = { 1: { speed: [5.4, 7], paddle: 2.7 }, 2: { speed: [6.2, 8], paddle: 2.4 }, 3: { speed: [6.8, 8.8], paddle: 2.3 } } as const;

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    layout: r.wall,
    top: r.top ?? 2,
    speed: [PACE[n].speed[0], PACE[n].speed[1]],
    paddle: PACE[n].paddle,
    // (dandelions from the level that sends the ball behind the wall on)
    ...(n > 1 || i >= 4 ? { bloom: FLIGHT, ...(r.blooms ? { blooms: r.blooms } : {}) } : {}),
    ...(r.sink ? { sinkSec: r.sink } : {}),
    ...(r.drops !== undefined ? { drops: r.drops } : i === rows.length - 1 ? { drops: 1 } : {}),
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Prima minge', en: 'First Ball' }, tip: { ro: 'Du paleta sub minge, ca să o trimiți înapoi în cuburi.', en: 'Bring the paddle under the ball to send it back into the blocks.' },
      wall: ['..aaaaaa..', '..bbbbbb..'] },
    { title: { ro: 'Țintește', en: 'Take Aim' }, tip: { ro: 'Mingea pleacă spre partea paletei pe care cade: la margine pleacă pieziș.', en: 'The ball leaves towards the side of the paddle it lands on: near the edge it flies off slanted.' },
      wall: ['aaa....aaa', 'bbb....bbb', 'ccc....ccc'] },
    { title: { ro: 'Cuburi tari', en: 'Tough Blocks' }, tip: { ro: 'Cuburile cu bandă se sparg din două lovituri.', en: 'A block with a band breaks at the second hit.' },
      wall: ['..dddddd..', '..dTTTTd..', '..dddddd..'] },
    { title: { ro: 'Cadoul', en: 'The Gift' }, tip: { ro: 'Sparge cadoul și prinde ce cade: paleta se lățește.', en: 'Break the gift and catch what falls: the paddle grows wider.' },
      wall: ['eeeeeeeeee', 'fffWffWfff', 'eeeeeeeeee'] },
    { title: { ro: 'În spatele zidului', en: 'Behind the Wall' }, tip: { ro: 'Trimite mingea prin culoar, în spatele zidului: trei cuburi la rând fac o păpădie!', en: 'Send the ball up the lane, behind the wall: three blocks in a row make a dandelion!' },
      wall: ['.aaaaaaaaa', '.bbbbbbbbb', '.ccccccccc'], blooms: 1 },
    { title: { ro: 'Trei mingi', en: 'Three Balls' }, tip: { ro: 'Cadoul acesta face din mingea ta trei.', en: 'This gift turns your ball into three.' },
      wall: ['a.a.a.a.a.', '.b.b.b.b.b', 'c.c.M.c.c.', '.d.d.d.d.d'], blooms: 1 },
    { title: { ro: 'Bănuți', en: 'Coins' }, tip: { ro: 'Cuburile aurii lasă să cadă un bănuț. Prinde-l cu paleta!', en: 'Golden blocks let a coin fall. Catch it with the paddle!' },
      wall: ['..e*ee*e..', '.eeeeeeee.', '..e*ee*e..'], blooms: 1 },
    { title: { ro: 'Castelul', en: 'The Castle' }, tip: { ro: 'Un castel întreg: sparge turnurile și prinde cadourile.', en: 'A whole castle: break the towers and catch the gifts.' },
      wall: ['a.a.aa.a.a', 'aaaaaaaaaa', 'bTb*bb*bTb', 'bbbWbbMbbb', 'cc.cccc.cc', 'cc.cCcc.cc'], top: 1 },
  ]),
  ...unit(2, [
    { title: { ro: 'Piatra', en: 'Stone' }, tip: { ro: 'Pietrele gri nu se sparg. Trimite mingea pe lângă ele.', en: 'Grey stones never break. Send the ball round them.' },
      wall: ['dddddddddd', 'eeeeeeeeee', '..SS..SS..'] },
    { title: { ro: 'Încet, încet', en: 'Nice and Slow' }, tip: { ro: 'Cadoul cu melc încetinește mingea o vreme.', en: 'The snail gift slows the ball for a while.' },
      wall: ['ffffffffff', 'aaaLaaLaaa', 'bbbbbbbbbb', 'cccccccccc'] },
    { title: { ro: 'Plasa', en: 'The Net' }, tip: { ro: 'Plasa de sub paletă prinde o minge scăpată.', en: 'The net under the paddle saves one ball you miss.' },
      wall: ['T.T.T.T.T.', 'dddNddNddd', '.T.T.T.T.T', 'eeeeeeeeee'] },
    { title: { ro: 'Tabla de șah', en: 'Chessboard' }, tip: { ro: 'Cadoul cu zmeu: mingea zboară pe sfoară, încotro duci paleta.', en: 'The kite gift: the ball flies on a string, wherever you take the paddle.' },
      wall: ['a.b.c.d.e.', '.a.b.c.d.e', 'f.a.b.c.d.', '.f.K.b.M.d', 'e.f.a.b.c.'] },
    { title: { ro: 'Dinții de piatră', en: 'Stone Teeth' }, tip: { ro: 'Țintește printre pietre, ca să ajungi la cuburile de sus.', en: 'Aim between the stones to reach the blocks above.' },
      wall: ['ffffffffff', 'S.S.SS.S.S', 'eeeeeeeeee', 'dd*dddd*dd'] },
    { title: { ro: 'Piramida', en: 'The Pyramid' }, tip: { ro: 'Cadoul cu cometă: mingea trece prin cuburi și le sparge pe toate.', en: 'The comet gift: the ball flies through the blocks and breaks them all.' },
      wall: ['....aa....', '...bTTb...', '..cccccc..', '.dddWMddd.', 'eeeeCeeeee'] },
    { title: { ro: 'Inima', en: 'The Heart' },
      wall: ['.aa....aa.', 'aaaa..aaaa', 'aaaaaaaaaa', 'aaa*aa*aaa', '.aaaaaaaa.', '..aaWaaa..', '...aaaa...', '....aa....'], top: 1 },
    { title: { ro: 'Cetatea', en: 'The Fortress' }, tip: { ro: 'Ziduri tari, pietre și cadouri: folosește tot ce ai învățat.', en: 'Tough walls, stones and gifts: use all you have learnt.' },
      wall: ['T.T.TT.T.T', 'TTTTTTTTTT', 'b*bbLMbb*b', 'bSbbbbbbSb', 'cccNccWccc', 'cc.SccS.cc', 'ddddCddddd'], top: 1 },
  ]),
  ...unit(3, [
    { title: { ro: 'Coboară!', en: 'Here It Comes!' }, tip: { ro: 'Zidul coboară câte un rând. Dărâmă-l înainte să ajungă jos.', en: 'The wall comes down a row at a time. Bring it down before it reaches the bottom.' },
      wall: ['eeeeeeeeee', 'ffffffffff', 'aaaaaaaaaa'], top: 1, sink: 12 },
    { title: { ro: 'Porțile', en: 'The Gates' },
      wall: ['a.bb..bb.a', 'aabb..bbaa', '.Tbb**bbT.', 'aabbWKbbaa'], top: 1, sink: 12 },
    { title: { ro: 'Zigzag', en: 'Zigzag' },
      wall: ['aaa.......', '..bbb.....', '....ccc...', '......ddd.', '....eeN...', '..fff.....', 'aa*.......'], top: 1, sink: 14 },
    { title: { ro: 'Diamantul', en: 'The Diamond' },
      wall: ['....TT....', '...a**a...', '..bbbbbb..', '.ccMccLcc.', '..dddddd..', '...eeee...', '....ff....'], top: 1, sink: 14 },
    { title: { ro: 'Curcubeul', en: 'The Rainbow' }, tip: { ro: 'Sparge mai întâi rândurile de jos: sunt cele mai aproape de tine.', en: 'Break the lowest rows first: they are the nearest to you.' },
      wall: ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccWccNccc', 'dddddddddd', 'eeeeeeeeee', 'fffffCffff'], top: 1, sink: 14 },
    { title: { ro: 'Labirintul', en: 'The Maze' },
      wall: ['aaaaaaaaaa', 'S.SSbbSS.S', 'cccc..cccc', 'dSd.MW.dSd', 'eeeeeeeeee'], top: 1, sink: 16 },
    { title: { ro: 'Ploaia de cadouri', en: 'Raining Gifts' }, tip: { ro: 'Nu poți prinde tot: alege cadoul care te ajută acum.', en: 'You cannot catch them all: pick the gift that helps you now.' },
      wall: ['W.M.L.N.W.', '.a.b.c.d.e', 'M.C.N.W.K.', '.f.a.b.c.d', '*.*.*.*.*.'], top: 1, sink: 14 },
    { title: { ro: 'Marele zid', en: 'The Great Wall' }, tip: { ro: 'Cel mai mare zid din poiană. Ține mingea în joc și prinde cadourile!', en: 'The biggest wall in the meadow. Keep the ball in play and catch the gifts!' },
      wall: ['TTTTTTTTTT', 'a*aaTTaa*a', 'bbSbbbbSbb', 'ccccMLcccc', 'dTdddddTdd', 'eeeNeeWeee', 'fSffffffSf', 'aaaC..aaaa'], top: 1, sink: 18 },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
