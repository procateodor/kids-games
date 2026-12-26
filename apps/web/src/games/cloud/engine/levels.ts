import type { Course, Goal, LevelDef, PowerKind, Text } from './types';

/**
 * The adventure: 3 units of 8 skies. Unit 1 is the clear sky (the puff, raindrops, tall openings, the shield), unit 2
 * the storm (small storm clouds between the gates, the magnet, double points, lower openings), unit 3 the wind (gates
 * whose openings slide up and down, speed, slow-motion). The last sky of each unit is its boss: longer, with everything
 * the unit taught. A sky's gates come from its seed (its id), so it is the same sky every time; `levels.test.ts` flies
 * every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Cer senin', en: 'Clear Sky' }, about: { ro: 'Un puf ca să urci, copaci de ocolit și primele picături.', en: 'A puff to climb, trees to pass and the first raindrops.' } },
  { unit: 2, title: { ro: 'Furtuna', en: 'The Storm' }, about: { ro: 'Nori de furtună și treceri mai joase.', en: 'Storm clouds, and lower openings.' } },
  { unit: 3, title: { ro: 'Vântul', en: 'The Wind' }, about: { ro: 'Copaci care se leagănă și zbor iute.', en: 'Trees that sway, and fast flying.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  time?: number;
  speed: [start: number, max: number, accel?: number];
  course: Course;
  drops: number;
  golden?: number;
  powers?: PowerKind[];
  every?: number;
  /** The score for the third star, and for the second the drops to gather (or, on a level whose goal is to gather them or to make points, which gives them too, the seconds to finish in). */
  par: [score: number, dropsOrSeconds: number];
}

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    goal: r.goal,
    ...(r.time ? { timeLimitSec: r.time } : {}),
    speed: { start: r.speed[0], max: r.speed[1], accel: r.speed[2] ?? 0.02 },
    course: r.course,
    drops: r.drops,
    ...(r.golden ? { goldenChance: r.golden } : {}),
    ...(r.powers ? { powerUps: r.powers, powerEvery: r.every ?? 60 } : {}),
    par: r.goal.kind === 'drops' || r.goal.kind === 'score' ? { score: r.par[0], drops: 0, seconds: r.par[1] } : { score: r.par[0], drops: r.par[1], seconds: 0 },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Primul zbor', en: 'First Flight' }, tip: { ro: 'Cu fiecare puf, Nori urcă puțin. Dacă nu faci nimic, coboară. Treci printre copac și creangă!', en: 'With every puff Nori climbs a little. Do nothing, and he sinks. Fly between the tree and the bough!' },
      goal: { kind: 'distance', cells: 60 }, speed: [2.6, 2.8], course: { gap: 9, open: [3.8, 4], swing: 0.2 }, drops: 0.8, par: [100, 6] },
    { title: { ro: 'Picături', en: 'Raindrops' }, tip: { ro: 'Picăturile îți arată drumul. Adună-le una după alta pentru puncte mai multe.', en: 'The raindrops show the way. Gather them one after another for more points.' },
      goal: { kind: 'drops', count: 14 }, speed: [2.7, 2.9], course: { gap: 8.5, open: [3.6, 3.9], swing: 0.25 }, drops: 0.9, par: [350, 35] },
    { title: { ro: 'Printre copaci', en: 'Between the Trees' },
      goal: { kind: 'gates', count: 10 }, speed: [2.8, 3], course: { gap: 8.5, open: [3.4, 3.7], swing: 0.3 }, drops: 0.75, par: [450, 11] },
    { title: { ro: 'Sus și jos', en: 'Up and Down' }, tip: { ro: 'Nu te grăbi cu puful: lasă-l pe Nori să coboare singur până la deschidere.', en: 'Do not hurry the puff: let Nori sink to the opening by himself.' },
      goal: { kind: 'distance', cells: 100 }, speed: [2.8, 3.1], course: { gap: 8, open: [3.4, 3.7], swing: 0.4 }, drops: 0.75, par: [450, 15] },
    { title: { ro: 'Scutul', en: 'The Shield' }, tip: { ro: 'Cu scutul, o lovitură nu te oprește.', en: 'With the shield, one bump does not stop you.' },
      goal: { kind: 'distance', cells: 110 }, speed: [3, 3.2], course: { gap: 8, open: [3.2, 3.5], swing: 0.35 }, drops: 0.75, powers: ['shield'], every: 35, par: [500, 14] },
    { title: { ro: 'Contra timp', en: 'Against the Clock' }, tip: { ro: 'Adună picăturile una după alta: așa punctele cresc repede, înainte să se termine timpul.', en: 'Gather the raindrops one after another: that way the points grow fast, before the time runs out.' },
      goal: { kind: 'score', score: 800 }, time: 60, speed: [3, 3.3], course: { gap: 8.5, open: [3.3, 3.6], swing: 0.3 }, drops: 0.85, par: [800, 30] },
    { title: { ro: 'Ploaia', en: 'The Rain' },
      goal: { kind: 'drops', count: 30 }, speed: [3, 3.3], course: { gap: 8, open: [3.2, 3.5], swing: 0.35 }, drops: 0.95, golden: 0.06, par: [950, 45] },
    { title: { ro: 'Cerul cel mare', en: 'The Big Sky' },
      goal: { kind: 'distance', cells: 190 }, speed: [3, 3.5], course: { gap: 8, open: [3.1, 3.4], swing: 0.4 }, drops: 0.8, golden: 0.05, powers: ['shield'], every: 60, par: [1350, 30] },
  ]),
  ...unit(2, [
    { title: { ro: 'Norii negri', en: 'Dark Clouds' }, tip: { ro: 'Ocolește norii negri de furtună: picăturile arată pe unde.', en: 'Keep clear of the dark storm clouds: the raindrops show where.' },
      goal: { kind: 'distance', cells: 110 }, speed: [3.1, 3.4], course: { gap: 8.5, open: [3.2, 3.5], swing: 0.3, storms: 0.7 }, drops: 0.75, par: [250, 12] },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage picăturile spre tine.', en: 'The magnet pulls the raindrops to you.' },
      goal: { kind: 'drops', count: 35 }, speed: [3.2, 3.5], course: { gap: 8, open: [3.1, 3.4], swing: 0.35, storms: 0.4 }, drops: 0.95, golden: 0.06, powers: ['magnet'], every: 30, par: [1600, 50] },
    { title: { ro: 'Sus, jos, sus', en: 'Up, Down, Up' }, tip: { ro: 'Deschiderile vin când sus, când jos. Privește la următoarea din timp.', en: 'The openings come now high, now low. Look at the next one early.' },
      goal: { kind: 'gates', count: 16 }, speed: [3.3, 3.6], course: { gap: 8, open: [3, 3.3], swing: 0.45, storms: 0.25 }, drops: 0.75, par: [550, 18] },
    { title: { ro: 'Puncte duble', en: 'Double Points' }, tip: { ro: 'Cu ×2 fiecare picătură valorează dublu.', en: 'With ×2 every raindrop counts twice.' },
      goal: { kind: 'score', score: 2000 }, speed: [3.3, 3.6], course: { gap: 8, open: [3, 3.3], swing: 0.35, storms: 0.4 }, drops: 0.95, golden: 0.08, powers: ['double'], every: 30, par: [2000, 36] },
    { title: { ro: 'Trecere joasă', en: 'A Low Way Through' }, tip: { ro: 'Deschiderile sunt mici: un singur puf, la timp.', en: 'The openings are small: one puff, in time.' },
      goal: { kind: 'distance', cells: 130 }, speed: [3.2, 3.5], course: { gap: 8.5, open: [2.7, 2.9], swing: 0.3, storms: 0.3 }, drops: 0.75, powers: ['shield'], every: 45, par: [600, 18] },
    { title: { ro: 'Grăbit', en: 'In a Hurry' },
      goal: { kind: 'distance', cells: 150 }, speed: [3.8, 4.2], course: { gap: 8.5, open: [3.1, 3.4], swing: 0.3, storms: 0.3 }, drops: 0.75, par: [750, 19] },
    { title: { ro: 'Ploaia de vară', en: 'Summer Rain' }, tip: { ro: 'Când plouă din Nori, el e mai ușor și sub el cresc flori. Cu cât zboară mai jos, cu atât sunt mai mari.', en: 'When Nori rains he is lighter, and flowers grow under him. The lower he flies, the bigger they are.' },
      goal: { kind: 'drops', count: 45 }, speed: [3.4, 3.8], course: { gap: 8, open: [3, 3.3], swing: 0.4, storms: 0.4 }, drops: 0.95, golden: 0.08, powers: ['rain'], every: 40, par: [1750, 60] },
    { title: { ro: 'Inima furtunii', en: 'The Heart of the Storm' },
      goal: { kind: 'distance', cells: 190 }, speed: [3.4, 4], course: { gap: 8, open: [3.1, 3.4], swing: 0.35, storms: 0.45 }, drops: 0.8, golden: 0.06, powers: ['shield', 'magnet'], every: 55, par: [1600, 30] },
  ]),
  ...unit(3, [
    { title: { ro: 'Copaci care se leagănă', en: 'Swaying Trees' }, tip: { ro: 'Unii copaci se leagănă. Uită-te unde va fi deschiderea când ajungi la ea.', en: 'Some trees sway. Look where the opening will be when you get there.' },
      goal: { kind: 'distance', cells: 130 }, speed: [3.3, 3.6], course: { gap: 8.5, open: [3.2, 3.5], swing: 0.3, sliders: 0.6 }, drops: 0.75, par: [350, 12] },
    { title: { ro: 'Încetinire', en: 'Slow Motion' }, tip: { ro: 'Ceasul încetinește totul pentru câteva clipe.', en: 'The clock slows everything down for a few moments.' },
      goal: { kind: 'gates', count: 18 }, speed: [3.8, 4.3], course: { gap: 8, open: [2.9, 3.2], swing: 0.4, storms: 0.3, sliders: 0.3 }, drops: 0.75, powers: ['slow'], every: 35, par: [550, 17] },
    { title: { ro: 'Vânt puternic', en: 'A Strong Wind' },
      goal: { kind: 'distance', cells: 170 }, speed: [4.2, 4.8, 0.03], course: { gap: 9, open: [3.1, 3.4], swing: 0.35, storms: 0.3 }, drops: 0.75, powers: ['shield'], every: 55, par: [650, 17] },
    { title: { ro: 'Zigzag', en: 'Zigzag' },
      goal: { kind: 'gates', count: 22 }, speed: [3.6, 4], course: { gap: 8.5, open: [3.3, 3.6], swing: 0.42, storms: 0.2, sliders: 0.2 }, drops: 0.8, par: [1050, 26] },
    { title: { ro: 'Printre nori', en: 'Between the Clouds' },
      goal: { kind: 'distance', cells: 160 }, speed: [3.6, 4.1], course: { gap: 8.5, open: [2.8, 3.1], swing: 0.4, storms: 0.85, sliders: 0.25 }, drops: 0.75, powers: ['shield', 'slow'], every: 50, par: [800, 23] },
    { title: { ro: 'Ploaia cea mare', en: 'The Great Rain' },
      goal: { kind: 'drops', count: 45 }, speed: [3.7, 4.2], course: { gap: 8, open: [3.3, 3.6], swing: 0.35, storms: 0.2, sliders: 0.2 }, drops: 0.95, golden: 0.1, powers: ['rain', 'magnet', 'double'], every: 35, par: [2300, 62] },
    { title: { ro: 'Ultimul minut', en: 'The Last Minute' },
      goal: { kind: 'score', score: 2500 }, time: 70, speed: [3.8, 4.3], course: { gap: 8, open: [2.9, 3.2], swing: 0.4, storms: 0.4, sliders: 0.2 }, drops: 0.95, golden: 0.1, powers: ['double', 'magnet'], every: 30, par: [2500, 32] },
    { title: { ro: 'Marele zbor', en: 'The Great Flight' },
      goal: { kind: 'distance', cells: 220 }, speed: [3.7, 4.5, 0.03], course: { gap: 8, open: [3, 3.3], swing: 0.38, storms: 0.45, sliders: 0.25 }, drops: 0.8, golden: 0.08, powers: ['shield', 'magnet', 'slow', 'double'], every: 50, par: [1500, 33] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
