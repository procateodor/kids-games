import type { Course, Goal, LevelDef, PowerKind, Text } from './types';

/**
 * The adventure: 3 units of 8 roads. Unit 1 is the test track, five cells wide (the two thrusters, the glide, the
 * strawberries, both thrusters at once, the shield), unit 2 the rocky road, six wide (rocks between the gates, the
 * magnet, double points, narrow gates), unit 3 the great race (gates whose openings slide, speed, slow-motion).
 * The last road of each unit is its boss: longer, with everything the unit taught. A road's gates come from its seed
 * (its id), so it is the same road every time; `levels.test.ts` drives every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Pista de probă', en: 'The Test Track' }, about: { ro: 'Două motoare, porți largi și primele căpșuni.', en: 'Two thrusters, wide gates and the first strawberries.' } },
  { unit: 2, title: { ro: 'Drumul cu pietre', en: 'The Rocky Road' }, about: { ro: 'Pietre între porți și porți mai strâmte.', en: 'Rocks between the gates, and narrower gates.' } },
  { unit: 3, title: { ro: 'Marea cursă', en: 'The Great Race' }, about: { ro: 'Porți care se mișcă și viteză mare.', en: 'Gates that move, and high speed.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  time?: number;
  speed: [start: number, max: number, accel?: number];
  course: Course;
  berries: number;
  golden?: number;
  powers?: PowerKind[];
  every?: number;
  /** The score for the third star, and for the second the berries to gather (or, on a level whose goal is to gather them or to make points, which gives them too, the seconds to finish in). */
  par: [score: number, berriesOrSeconds: number];
}

const WIDTH = { 1: 5, 2: 6, 3: 6 } as const;

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    width: WIDTH[n],
    goal: r.goal,
    ...(r.time ? { timeLimitSec: r.time } : {}),
    speed: { start: r.speed[0], max: r.speed[1], accel: r.speed[2] ?? 0.04 },
    course: r.course,
    berries: r.berries,
    ...(r.golden ? { goldenChance: r.golden } : {}),
    ...(r.powers ? { powerUps: r.powers, powerEvery: r.every ?? 80 } : {}),
    par: r.goal.kind === 'berries' || r.goal.kind === 'score' ? { score: r.par[0], berries: 0, seconds: r.par[1] } : { score: r.par[0], berries: r.par[1], seconds: 0 },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Pornește motoarele', en: 'Start the Thrusters' }, tip: { ro: 'Motorul din stânga întoarce mașina spre dreapta, iar cel din dreapta spre stânga. Apasă scurt și treci prin porți!', en: 'The left thruster turns the car to the right, and the right one to the left. Tap them, and drive through the gates!' },
      goal: { kind: 'distance', cells: 100 }, speed: [3.8, 4.2], course: { gap: 12, open: [2.3, 2.5], swing: 0.3 }, berries: 0.8, par: [250, 9] },
    { title: { ro: 'Căpșuni', en: 'Strawberries' }, tip: { ro: 'Căpșunile îți arată drumul prin porți. Adună-le una după alta pentru puncte mai multe.', en: 'The strawberries show the way through the gates. Gather them one after another for more points.' },
      goal: { kind: 'berries', count: 20 }, speed: [4, 4.5], course: { gap: 11.5, open: [2.5, 2.7], swing: 0.35 }, berries: 0.85, par: [500, 35] },
    { title: { ro: 'Îndreaptă mașina', en: 'Straighten Up' }, tip: { ro: 'Un motor ținut apăsat tot întoarce mașina. Îndreapt-o cu celălalt motor înainte de poartă.', en: 'A thruster held keeps turning the car. Straighten it with the other one before the gate.' },
      goal: { kind: 'distance', cells: 150 }, speed: [4.2, 4.8], course: { gap: 11, open: [2.4, 2.6], swing: 0.4 }, berries: 0.75, par: [700, 17] },
    { title: { ro: 'Porți', en: 'Gates' },
      goal: { kind: 'gates', count: 12 }, speed: [4.5, 5], course: { gap: 10.5, open: [2.3, 2.6], swing: 0.4 }, berries: 0.75, par: [700, 17] },
    { title: { ro: 'Amândouă deodată', en: 'Both at Once' }, tip: { ro: 'Cu amândouă motoarele pornite mașina merge drept înainte, mai repede.', en: 'With both thrusters on the car goes straight on, faster.' },
      goal: { kind: 'distance', cells: 190 }, time: 50, speed: [4.5, 5], course: { gap: 12, open: [2.4, 2.6], swing: 0.35 }, berries: 0.75, par: [950, 23] },
    { title: { ro: 'Scutul', en: 'The Shield' }, tip: { ro: 'Cu scutul, o lovitură nu te oprește.', en: 'With the shield, one bump does not stop you.' },
      goal: { kind: 'distance', cells: 180 }, speed: [4.8, 5.4], course: { gap: 10.5, open: [2.2, 2.5], swing: 0.45 }, berries: 0.75, powers: ['shield'], every: 55, par: [700, 19] },
    { title: { ro: 'Culesul', en: 'The Harvest' },
      goal: { kind: 'berries', count: 35 }, speed: [5, 5.5], course: { gap: 10.5, open: [2.3, 2.6], swing: 0.45 }, berries: 0.9, golden: 0.06, par: [1350, 45] },
    { title: { ro: 'Pista cea mare', en: 'The Big Track' },
      goal: { kind: 'distance', cells: 300 }, speed: [5, 6], course: { gap: 10.5, open: [2.2, 2.5], swing: 0.45 }, berries: 0.8, golden: 0.05, powers: ['shield'], every: 90, par: [1900, 39] },
  ]),
  ...unit(2, [
    { title: { ro: 'Pietre', en: 'Rocks' }, tip: { ro: 'Pe drum sunt pietre. Ocolește-le: căpșunile arată pe unde.', en: 'There are rocks on the road. Steer round them: the strawberries show where.' },
      goal: { kind: 'distance', cells: 180 }, speed: [5, 5.6], course: { gap: 11, open: [2.6, 3], swing: 0.4, rocks: 0.7 }, berries: 0.75, par: [700, 18] },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage căpșunile spre tine.', en: 'The magnet pulls the strawberries to you.' },
      goal: { kind: 'berries', count: 40 }, speed: [5.2, 5.8], course: { gap: 10.5, open: [2.5, 2.9], swing: 0.45, rocks: 0.4 }, berries: 0.9, golden: 0.06, powers: ['magnet'], every: 45, par: [1850, 50] },
    { title: { ro: 'Slalom', en: 'Slalom' }, tip: { ro: 'Porțile vin când într-o parte, când în alta. Pornește din timp spre următoarea.', en: 'The gates come now on one side, now on the other. Start for the next one early.' },
      goal: { kind: 'gates', count: 18 }, speed: [5.5, 6], course: { gap: 10.5, open: [2.4, 2.8], swing: 0.6, rocks: 0.25 }, berries: 0.75, par: [800, 20] },
    { title: { ro: 'Contra timp', en: 'Against the Clock' }, tip: { ro: 'Pe drum drept ține amândouă motoarele pornite, ca să câștigi timp.', en: 'On a straight stretch keep both thrusters on to gain time.' },
      goal: { kind: 'distance', cells: 230 }, time: 50, speed: [5.5, 6.2], course: { gap: 11.5, open: [2.6, 3], swing: 0.35, rocks: 0.3 }, berries: 0.75, par: [1250, 29] },
    { title: { ro: 'Puncte duble', en: 'Double Points' }, tip: { ro: 'Cu ×2 fiecare căpșună valorează dublu.', en: 'With ×2 every strawberry counts twice.' },
      goal: { kind: 'score', score: 4000 }, speed: [5.5, 6.2], course: { gap: 10.5, open: [2.4, 2.8], swing: 0.45, rocks: 0.4 }, berries: 0.9, golden: 0.08, powers: ['double'], every: 45, par: [4000, 38] },
    { title: { ro: 'Strâmt', en: 'Narrow' }, tip: { ro: 'Porțile sunt strâmte: îndreaptă mașina înainte de ele.', en: 'The gates are narrow: straighten the car before them.' },
      goal: { kind: 'distance', cells: 220 }, speed: [5.5, 6.2], course: { gap: 11, open: [1.9, 2.2], swing: 0.4, rocks: 0.3 }, berries: 0.75, powers: ['shield'], every: 70, par: [1000, 23] },
    { title: { ro: 'Recolta', en: 'The Crop' },
      goal: { kind: 'berries', count: 50 }, speed: [5.8, 6.5], course: { gap: 10.5, open: [2.5, 2.9], swing: 0.45, rocks: 0.3 }, berries: 0.9, golden: 0.08, powers: ['magnet', 'double'], every: 55, par: [1750, 60] },
    { title: { ro: 'Drumul pietros', en: 'The Stony Way' },
      goal: { kind: 'distance', cells: 260 }, speed: [5.5, 6.3], course: { gap: 10.5, open: [2.55, 2.95], swing: 0.42, rocks: 0.35 }, berries: 0.8, golden: 0.06, powers: ['shield', 'magnet'], every: 80, par: [1800, 37] },
  ]),
  ...unit(3, [
    { title: { ro: 'Porți mișcătoare', en: 'Moving Gates' }, tip: { ro: 'Unele porți se mișcă. Uită-te unde va fi deschiderea când ajungi la ea.', en: 'Some gates move. Look where the opening will be when you get there.' },
      goal: { kind: 'distance', cells: 200 }, speed: [5.5, 6.2], course: { gap: 11.5, open: [2.5, 2.9], swing: 0.4, sliders: 0.6 }, berries: 0.75, par: [700, 17] },
    { title: { ro: 'Încetinire', en: 'Slow Motion' }, tip: { ro: 'Ceasul încetinește totul pentru câteva clipe.', en: 'The clock slows everything down for a few moments.' },
      goal: { kind: 'gates', count: 20 }, speed: [6.5, 7.5], course: { gap: 10.5, open: [2.2, 2.6], swing: 0.5, rocks: 0.3, sliders: 0.3 }, berries: 0.75, powers: ['slow'], every: 45, par: [900, 24] },
    { title: { ro: 'Viteză', en: 'Speed' },
      goal: { kind: 'distance', cells: 280 }, speed: [7, 8.5, 0.06], course: { gap: 12, open: [2.4, 2.8], swing: 0.45, rocks: 0.3 }, berries: 0.75, powers: ['shield'], every: 80, par: [1300, 30] },
    { title: { ro: 'Zigzag', en: 'Zigzag' },
      goal: { kind: 'gates', count: 24 }, speed: [6, 6.6], course: { gap: 11, open: [2.7, 3.1], swing: 0.5, rocks: 0.2, sliders: 0.2 }, berries: 0.8, par: [1300, 31] },
    { title: { ro: 'Printre pietre', en: 'Between the Rocks' }, tip: { ro: 'Când ai jeleu, porțile și pietrele sunt moi: treci drept prin ele, pentru puncte.', en: 'When you have jelly, gates and rocks are soft: drive right through them, for points.' },
      goal: { kind: 'distance', cells: 260 }, speed: [6.2, 7.2], course: { gap: 11, open: [2.4, 2.8], swing: 0.45, rocks: 0.7, sliders: 0.25 }, berries: 0.75, powers: ['jelly'], every: 70, par: [1200, 29] },
    { title: { ro: 'Recolta cea mare', en: 'The Big Crop' },
      goal: { kind: 'berries', count: 45 }, speed: [6.5, 7.5], course: { gap: 10.5, open: [2.5, 2.9], swing: 0.45, rocks: 0.2, sliders: 0.2 }, berries: 0.9, golden: 0.1, powers: ['magnet', 'double'], every: 50, par: [2200, 48] },
    { title: { ro: 'Ultimul minut', en: 'The Last Minute' },
      goal: { kind: 'score', score: 4000 }, time: 70, speed: [6.8, 7.8], course: { gap: 10.5, open: [2.2, 2.6], swing: 0.5, rocks: 0.4, sliders: 0.2 }, berries: 0.9, golden: 0.1, powers: ['double', 'magnet'], every: 40, par: [4000, 30] },
    { title: { ro: 'Marea cursă', en: 'The Great Race' },
      goal: { kind: 'distance', cells: 270 }, speed: [6, 7.2, 0.04], course: { gap: 10.5, open: [2.5, 2.9], swing: 0.42, rocks: 0.45, sliders: 0.25 }, berries: 0.8, golden: 0.08, powers: ['jelly', 'shield', 'magnet', 'double', 'slow'], every: 70, par: [1650, 32] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
