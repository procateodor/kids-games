import type { Course, Goal, LevelDef, PowerKind, RowKind, Text } from './types';

/**
 * The adventure: 3 units of 8 paths. Unit 1 is the glade's path (the three lanes, bushes and rocks to go round, logs
 * to jump, carrots, the shield); unit 2 the grove (low boughs to slide under, puddles that slow, rows where a child
 * chooses between a jump and a slide, the magnet and double points, berries); unit 3 the forest (faster, with things
 * that move: a log that rolls towards the runner and a hedgehog crossing the path, slow-motion, acorns). The last path
 * of each unit is its boss: longer, with everything the unit taught. A path's rows come from its seed (its id), so it
 * is the same path every time; `levels.test.ts` runs every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Poteca din poiană', en: 'The Glade Path' }, about: { ro: 'Trei benzi, tufișuri de ocolit, bușteni de sărit și morcovi.', en: 'Three lanes, bushes to go round, logs to jump and carrots.' } },
  { unit: 2, title: { ro: 'Crângul', en: 'The Grove' }, about: { ro: 'Crengi joase pe sub care aluneci și bălți care te încetinesc.', en: 'Low boughs to slide under and puddles that slow you down.' } },
  { unit: 3, title: { ro: 'Pădurea', en: 'The Forest' }, about: { ro: 'Goană iute, bușteni care se rostogolesc și un arici pe potecă.', en: 'A fast dash, logs that roll and a hedgehog on the path.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  time?: number;
  /** Metres a second: at the start, at most, and gained every 100 m. */
  speed: [start: number, max: number, accel?: number];
  every: [number, number];
  rows: Partial<Record<RowKind, number>>;
  items?: number;
  golden?: number;
  powers?: PowerKind[];
  powerEvery?: number;
  /** The score for the third star, and for the second the things to gather (or, on a path whose goal is to gather, the seconds to finish in). */
  par: [score: number, second: number];
}

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => {
    const course: Course = { every: r.every, rows: r.rows };
    return {
      id: `u${n}-${i + 1}`,
      unit: n,
      index: i + 1,
      ...(i === rows.length - 1 ? { boss: true } : {}),
      title: r.title,
      ...(r.tip ? { tip: r.tip } : {}),
      goal: r.goal,
      ...(r.time ? { timeLimitSec: r.time } : {}),
      speed: { start: r.speed[0], max: r.speed[1], accel: r.speed[2] ?? 0.25 },
      course,
      items: r.items ?? 0.85,
      ...(r.golden ? { goldenChance: r.golden } : {}),
      ...(r.powers ? { powerUps: r.powers, powerEvery: r.powerEvery ?? 140 } : {}),
      par: r.goal.kind === 'items' ? { score: r.par[0], items: 0, seconds: r.par[1] } : { score: r.par[0], items: r.par[1], seconds: 0 },
    };
  });
}

const m = (metres: number): Goal => ({ kind: 'distance', metres });
const gather = (count: number): Goal => ({ kind: 'items', count });
const clean = (metres: number): Goal => ({ kind: 'clean', metres });

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Primii pași', en: 'First Steps' }, tip: { ro: 'Prietenul tău aleargă singur. Tu îl muți la stânga sau la dreapta, ca să ocolească tufișurile și pietrele.', en: 'Your friend runs by itself. You move it left or right, round the bushes and the rocks.' },
      goal: m(220), speed: [6.4, 7], every: [1.9, 2.4], rows: { side: 1 }, items: 0.9, par: [1400, 35] },
    { title: { ro: 'Morcovi', en: 'Carrots' }, tip: { ro: 'Morcovii îți arată pe unde e drumul liber. Adună-i unul după altul pentru puncte mai multe.', en: 'The carrots show where the way is open. Gather them one after another for more points.' },
      goal: gather(60), speed: [6.5, 7.2], every: [1.8, 2.3], rows: { side: 3, pair: 1 }, items: 0.95, par: [1750, 50] },
    { title: { ro: 'Hop peste buștean', en: 'Over the Log' }, tip: { ro: 'Un buștean de-a latul potecii nu se ocolește: sari peste el!', en: 'A log across the path cannot be gone round: jump over it!' },
      goal: m(260), speed: [6.6, 7.3], every: [1.8, 2.3], rows: { side: 2, logs: 2 }, par: [1750, 51] },
    { title: { ro: 'Stânga, dreapta', en: 'Left, Right' }, tip: { ro: 'Când două benzi sunt închise, treci pe a treia. Poți schimba două benzi una după alta.', en: 'When two lanes are filled, take the third. You can change two lanes one after the other.' },
      goal: m(300), speed: [6.8, 7.6], every: [1.7, 2.2], rows: { side: 2, pair: 3, logs: 1 }, par: [1550, 46] },
    { title: { ro: 'Scutul', en: 'The Shield' }, tip: { ro: 'Cu scutul, o lovitură nu te face să te împiedici.', en: 'With the shield, one knock does not make you stumble.' },
      goal: m(320), speed: [7, 7.8], every: [1.7, 2.2], rows: { side: 2, pair: 2, logs: 2, hop: 1 }, powers: ['shield'], powerEvery: 110, par: [2900, 74] },
    { title: { ro: 'Fără să te împiedici', en: 'No Stumbling' }, tip: { ro: 'Aici nu ai voie să te împiedici nici măcar o dată. Privește departe, pe potecă.', en: 'Here you may not stumble even once. Look far ahead along the path.' },
      goal: clean(240), speed: [6.8, 7.4], every: [1.8, 2.3], rows: { side: 3, pair: 1, logs: 2 }, powers: ['shield'], powerEvery: 90, par: [2000, 46] },
    { title: { ro: 'Recolta', en: 'The Harvest' },
      goal: gather(110), speed: [7, 7.8], every: [1.7, 2.1], rows: { side: 2, pair: 2, logs: 2, hop: 2 }, items: 0.95, golden: 0.1, par: [3750, 64] },
    { title: { ro: 'Poteca cea lungă', en: 'The Long Path' },
      goal: m(480), speed: [7.2, 8.2], every: [1.5, 2], rows: { side: 2, pair: 3, logs: 3, hop: 3 }, golden: 0.06, powers: ['shield'], powerEvery: 160, par: [6400, 125] },
  ]),
  ...unit(2, [
    { title: { ro: 'Pe sub creangă', en: 'Under the Bough' }, tip: { ro: 'O creangă joasă nu se sare: alunecă pe sub ea (săgeata jos sau trage cu degetul în jos).', en: 'A low bough cannot be jumped: slide under it (the down arrow, or swipe down).' },
      goal: m(300), speed: [7.4, 8], every: [1.7, 2.2], rows: { side: 2, bough: 3, logs: 1 }, par: [2100, 51] },
    { title: { ro: 'Bălți', en: 'Puddles' }, tip: { ro: 'Bălțile te încetinesc și îți rup șirul. Ocolește-le sau sari peste ele.', en: 'Puddles slow you down and break your streak. Go round them or jump over.' },
      goal: m(320), speed: [7.5, 8.2], every: [1.6, 2.1], rows: { puddles: 4, side: 2, logs: 1, bough: 1 }, par: [2300, 53] },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage spre tine fructele de pe toate benzile.', en: 'The magnet pulls the berries of every lane to you.' },
      goal: gather(120), speed: [7.6, 8.4], every: [1.6, 2], rows: { side: 2, pair: 2, logs: 2, bough: 2 }, items: 0.95, golden: 0.08, powers: ['magnet'], powerEvery: 100, par: [4400, 66] },
    { title: { ro: 'Sus sau jos', en: 'Up or Down' }, tip: { ro: 'Un buștean pe o bandă, o creangă pe alta: alegi tu dacă sari sau aluneci.', en: 'A log in one lane, a bough over another: you choose whether to jump or to slide.' },
      goal: m(340), speed: [7.6, 8.5], every: [1.6, 2], rows: { pick: 3, hop: 2, duck: 2, logs: 1, bough: 1 }, powers: ['shield'], powerEvery: 120, par: [3700, 79] },
    { title: { ro: 'Puncte duble', en: 'Double Points' }, tip: { ro: 'Cu ×2 tot ce aduni valorează dublu.', en: 'With ×2 everything you gather counts twice.' },
      goal: m(360), speed: [7.8, 8.6], every: [1.5, 2], rows: { side: 2, pair: 2, logs: 2, bough: 2, pick: 1, puddles: 1 }, items: 0.95, golden: 0.08, powers: ['double'], powerEvery: 100, par: [7150, 86] },
    { title: { ro: 'Cu grijă', en: 'Carefully' },
      goal: clean(300), speed: [7.4, 8.2], every: [1.6, 2.1], rows: { side: 2, pair: 1, logs: 2, bough: 2, duck: 1, puddles: 2 }, powers: ['shield'], powerEvery: 120, par: [2000, 60] },
    { title: { ro: 'Ploaie de fructe', en: 'Berry Rain' },
      goal: gather(150), speed: [7.8, 8.8], every: [1.5, 1.9], rows: { side: 2, pair: 2, logs: 2, bough: 2, hop: 1, duck: 1, pick: 1 }, items: 1, golden: 0.12, powers: ['magnet', 'double'], powerEvery: 110, par: [7400, 73] },
    { title: { ro: 'Inima crângului', en: 'The Heart of the Grove' },
      goal: m(560), speed: [8, 9.4], every: [1.35, 1.8], rows: { side: 2, pair: 3, logs: 2, hop: 2, bough: 2, duck: 2, pick: 3, puddles: 2 }, golden: 0.08, powers: ['shield', 'magnet'], powerEvery: 150, par: [6800, 122] },
  ]),
  ...unit(3, [
    { title: { ro: 'Bușteanul care vine', en: 'The Rolling Log' }, tip: { ro: 'Unii bușteni se rostogolesc spre tine și ajung mai repede decât crezi. Sari sau schimbă banda din timp.', en: 'Some logs roll towards you and arrive sooner than you think. Jump, or change lane early.' },
      goal: m(360), speed: [8.4, 9.2], every: [1.6, 2], rows: { roller: 3, side: 2, logs: 1, bough: 1 }, par: [2250, 60] },
    { title: { ro: 'Ariciul', en: 'The Hedgehog' }, tip: { ro: 'Ariciul traversează poteca. Uită-te pe ce bandă va fi când ajungi la el, sau sari peste el.', en: 'The hedgehog crosses the path. See which lane it will be in when you reach it, or jump over it.' },
      goal: m(360), speed: [8.6, 9.4], every: [1.6, 2], rows: { hog: 3, side: 2, pair: 1, logs: 1, bough: 1 }, par: [3300, 71] },
    { title: { ro: 'Încetinire', en: 'Slow Motion' }, tip: { ro: 'Ceasul încetinește goana pentru câteva clipe.', en: 'The clock slows the dash down for a few moments.' },
      goal: m(440), speed: [10, 11], every: [1.3, 1.7], rows: { side: 2, pair: 3, logs: 2, bough: 2, pick: 2, roller: 1 }, powers: ['slow'], powerEvery: 110, par: [3600, 77] },
    { title: { ro: 'Zigzag', en: 'Zigzag' }, tip: { ro: 'Zmeul te ridică peste toate. Cât zbori, virează după ghindele din aer.', en: 'The kite lifts you over everything. While you fly, steer after the acorns in the air.' },
      goal: gather(130), speed: [9, 10], every: [1.3, 1.7], rows: { pair: 4, hop: 2, duck: 2, roller: 1, hog: 1 }, items: 0.95, golden: 0.08, powers: ['kite'], powerEvery: 120, par: [4550, 59] },
    { title: { ro: 'Fără greș', en: 'Flawless' },
      goal: clean(380), speed: [8.8, 9.8], every: [1.4, 1.8], rows: { side: 2, pair: 2, logs: 2, bough: 2, pick: 2, puddles: 1, roller: 2, hog: 2 }, powers: ['shield'], powerEvery: 110, par: [3000, 76] },
    { title: { ro: 'Ghinde de aur', en: 'Golden Acorns' },
      goal: gather(170), speed: [9.2, 10.4], every: [1.3, 1.7], rows: { side: 2, pair: 2, logs: 2, bough: 2, hop: 1, duck: 1, roller: 1, hog: 1 }, items: 1, golden: 0.2, powers: ['magnet', 'double'], powerEvery: 110, par: [8050, 75] },
    { title: { ro: 'Contra timp', en: 'Against the Clock' }, tip: { ro: 'Adună ghindele înainte să se termine timpul. Bălțile și căzăturile te costă secunde.', en: 'Gather the acorns before the time runs out. Puddles and stumbles cost you seconds.' },
      goal: gather(118), time: 60, speed: [10, 11.5], every: [1.25, 1.6], rows: { side: 2, pair: 2, logs: 2, bough: 2, puddles: 3, roller: 2 }, powers: ['shield'], powerEvery: 170, par: [3800, 53] },
    { title: { ro: 'Marea goană', en: 'The Great Dash' },
      goal: m(700), speed: [9.6, 12], every: [1.15, 1.6], rows: { side: 2, pair: 3, logs: 2, hop: 2, bough: 2, duck: 2, pick: 3, puddles: 2, roller: 3, hog: 3 }, golden: 0.1, powers: ['shield', 'magnet', 'slow', 'double', 'kite'], powerEvery: 130, par: [10000, 147] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
