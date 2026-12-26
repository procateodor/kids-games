import type { Course, Goal, LevelDef, PowerKind, Text } from './types';

/**
 * The adventure: 3 units of 8 flights. Unit 1 is the meadow (rocks on the grass and in the air, fireflies, rings, the
 * landing, the first burrs), unit 2 the cave (rocks from above as well, narrow passes, the shield and the magnet),
 * unit 3 the windy heights (currents of air, bobbing burrs, double points). The last flight of each unit is its boss:
 * longer, with everything the unit taught. A course's gates come from its seed (its id), so it is the same course
 * every time; `levels.test.ts` flies every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Poiana', en: 'The Meadow' }, about: { ro: 'Două motoare, licurici și prima aterizare.', en: 'Two thrusters, fireflies and a first landing.' } },
  { unit: 2, title: { ro: 'Peștera', en: 'The Cave' }, about: { ro: 'Stânci de sus și de jos, treceri înguste.', en: 'Rocks from above and below, and narrow passes.' } },
  { unit: 3, title: { ro: 'Printre nori', en: 'Among the Clouds' }, about: { ro: 'Curenți de aer și scaieți care se mișcă.', en: 'Currents of air, and burrs that move.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  time?: number;
  course: Course;
  powers?: PowerKind[];
  every?: number;
  /** Fireflies for the second star. */
  /** The second star: the fireflies to catch or, on a flight whose goal is to catch them or to make points, which gives them too, the seconds to finish in. */
  par: number;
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
    course: r.course,
    ...(r.powers ? { powerUps: r.powers, powerEvery: r.every ?? 60 } : {}),
    par: r.goal.kind === 'fireflies' || r.goal.kind === 'score' ? { fireflies: 0, seconds: r.par } : { fireflies: r.par, seconds: 0 },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Decolarea', en: 'Lift-off' }, tip: { ro: 'Ține ambele motoare ca să urci. Un singur motor întoarce racheta: apasă-l scurt, apoi din nou pe amândouă.', en: 'Hold both thrusters to climb. One thruster alone turns the rocket: tap it, then hold both again.' },
      goal: { kind: 'pad', cells: 42 }, course: { gap: 10, open: 5.5, shapes: ['floor'], fireflies: 2 }, par: 6 },
    { title: { ro: 'Licurici', en: 'Fireflies' }, tip: { ro: 'Licuricii îți arată drumul liber. Prinde-i unul după altul pentru puncte mai multe.', en: 'The fireflies show the clear way. Catch them one after another for more points.' },
      goal: { kind: 'fireflies', count: 14 }, course: { gap: 9.5, open: 5.2, shapes: ['floor'], fireflies: 3 }, par: 40 },
    { title: { ro: 'Aterizarea', en: 'The Landing' }, tip: { ro: 'Încetinește înainte de platformă: o aterizare lină aduce puncte în plus.', en: 'Slow down before the pad: a gentle landing brings extra points.' },
      goal: { kind: 'pad', cells: 60 }, course: { gap: 9.5, open: 5, shapes: ['floor'], fireflies: 2.5 }, par: 10 },
    { title: { ro: 'Insule', en: 'Islands' }, tip: { ro: 'Stâncile care plutesc pot fi ocolite pe deasupra sau pe dedesubt.', en: 'You can pass a floating rock over it or under it.' },
      goal: { kind: 'pad', cells: 70 }, course: { gap: 9, open: 5, shapes: ['floor', 'float'], fireflies: 2.5 }, par: 11 },
    { title: { ro: 'Cercuri', en: 'Rings' }, tip: { ro: 'Zboară prin mijlocul cercurilor.', en: 'Fly through the middle of the rings.' },
      goal: { kind: 'rings', count: 6 }, course: { gap: 9, open: 5, shapes: ['floor', 'float'], fireflies: 2, rings: 0.85 }, par: 8 },
    { title: { ro: 'Scaieți', en: 'Burrs' }, tip: { ro: 'Stâncile doar te opresc, dar scaieții înțeapă. Ocolește-i!', en: 'Rocks only stop you, but burrs sting. Keep clear of them!' },
      goal: { kind: 'pad', cells: 80 }, course: { gap: 9, open: 4.8, shapes: ['floor', 'float'], fireflies: 2.5, burrs: 0.6 }, par: 15 },
    { title: { ro: 'Contra timp', en: 'Against the Clock' }, tip: { ro: 'Prinde licuricii înainte să se termine timpul.', en: 'Catch the fireflies before the time runs out.' },
      goal: { kind: 'fireflies', count: 20 }, time: 60, course: { gap: 8.5, open: 4.8, shapes: ['floor', 'float'], fireflies: 3.4, burrs: 0.3 }, par: 50 },
    { title: { ro: 'Zborul cel lung', en: 'The Long Flight' },
      goal: { kind: 'pad', cells: 130 }, course: { gap: 8.5, open: 4.6, shapes: ['floor', 'float'], fireflies: 2.8, rings: 0.35, burrs: 0.5 }, powers: ['shield'], every: 55, par: 28 },
  ]),
  ...unit(2, [
    { title: { ro: 'În peșteră', en: 'Into the Cave' }, tip: { ro: 'Aici stâncile vin și de sus. Treci prin deschizătură.', en: 'Here rocks come from above too. Fly through the opening.' },
      goal: { kind: 'pad', cells: 70 }, course: { gap: 9, open: 4.4, shapes: ['both', 'floor'], fireflies: 2.5 }, par: 12 },
    { title: { ro: 'Scutul', en: 'The Shield' }, tip: { ro: 'Scutul te apără de un scaiete.', en: 'The shield saves you from one burr.' },
      goal: { kind: 'fireflies', count: 22 }, course: { gap: 8.5, open: 4.2, shapes: ['both', 'floor'], fireflies: 3, burrs: 0.8 }, powers: ['shield'], every: 30, par: 55 },
    { title: { ro: 'Treceri înguste', en: 'Narrow Passes' },
      goal: { kind: 'pad', cells: 85 }, course: { gap: 8.5, open: 3.8, shapes: ['both'], fireflies: 2.5 }, par: 17 },
    { title: { ro: 'Slalom', en: 'Slalom' },
      goal: { kind: 'rings', count: 10 }, course: { gap: 8.5, open: 4, shapes: ['both', 'float'], fireflies: 2, rings: 0.9, burrs: 0.3 }, par: 14 },
    { title: { ro: 'Scaieți săltăreți', en: 'Bobbing Burrs' }, tip: { ro: 'Unii scaieți se mișcă în sus și în jos. Rămâi pe linia licuricilor.', en: 'Some burrs bob up and down. Stay on the line of fireflies.' },
      goal: { kind: 'pad', cells: 90 }, course: { gap: 8.5, open: 4, shapes: ['both', 'float'], fireflies: 2.5, burrs: 1, movers: 0.7 }, par: 18 },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage licuricii spre tine.', en: 'The magnet pulls the fireflies to you.' },
      goal: { kind: 'score', score: 1200 }, course: { gap: 8.5, open: 4, shapes: ['both', 'floor'], fireflies: 3.5, burrs: 0.4 }, powers: ['magnet'], every: 35, par: 60 },
    { title: { ro: 'Grăbit', en: 'In a Hurry' },
      goal: { kind: 'pad', cells: 90 }, time: 110, course: { gap: 8.5, open: 3.8, shapes: ['both', 'float'], fireflies: 2.5, burrs: 0.6, movers: 0.3 }, par: 18 },
    { title: { ro: 'Inima peșterii', en: 'The Heart of the Cave' },
      goal: { kind: 'pad', cells: 150 }, course: { gap: 8.5, open: 3.6, shapes: ['both', 'both', 'float'], fireflies: 2.8, rings: 0.35, burrs: 0.9, movers: 0.4 }, powers: ['shield', 'magnet'], every: 55, par: 35 },
  ]),
  ...unit(3, [
    { title: { ro: 'Curenți de aer', en: 'Air Currents' }, tip: { ro: 'Vântul te împinge în sus sau în jos. Ține racheta pe linia licuricilor.', en: 'The wind pushes you up or down. Keep the rocket on the line of fireflies.' },
      goal: { kind: 'pad', cells: 80 }, course: { gap: 9, open: 4.2, shapes: ['floor', 'float', 'both'], fireflies: 2.5, wind: 0.6 }, par: 15 },
    { title: { ro: 'Puncte duble', en: 'Double Points' }, tip: { ro: 'Cu ×2 fiecare licurici valorează dublu.', en: 'With ×2 every firefly counts twice.' },
      goal: { kind: 'score', score: 1800 }, course: { gap: 8.5, open: 4, shapes: ['both', 'float'], fireflies: 3.4, rings: 0.3, burrs: 0.5, wind: 0.25 }, powers: ['double'], every: 35, par: 62 },
    { title: { ro: 'Furtuna de scaieți', en: 'Burr Storm' }, tip: { ro: 'La lumina felinarului scaieții nu mai înțeapă: ei și bobocii se deschid în flori. Du-te spre ei!', en: 'In the lantern’s light burrs do not sting: they and the buds open into flowers. Fly over to them!' },
      goal: { kind: 'pad', cells: 100 }, course: { gap: 8.5, open: 3.8, shapes: ['both', 'float'], fireflies: 2.5, burrs: 1.3, movers: 0.5 }, powers: ['lantern'], every: 35, par: 17 },
    { title: { ro: 'Cercuri în vânt', en: 'Rings in the Wind' },
      goal: { kind: 'rings', count: 12 }, course: { gap: 8.5, open: 3.8, shapes: ['both', 'float'], fireflies: 2, rings: 0.9, wind: 0.5 }, par: 20 },
    { title: { ro: 'Printre stânci', en: 'Between the Rocks' },
      goal: { kind: 'pad', cells: 110 }, course: { gap: 8, open: 3.2, shapes: ['both'], fireflies: 2.5, burrs: 0.5, wind: 0.2 }, par: 22 },
    { title: { ro: 'Vânătoarea de licurici', en: 'Firefly Hunt' },
      goal: { kind: 'fireflies', count: 40 }, course: { gap: 8, open: 3.6, shapes: ['both', 'float'], fireflies: 3.4, burrs: 0.8, movers: 0.5, wind: 0.2 }, powers: ['magnet', 'double'], every: 40, par: 85 },
    { title: { ro: 'Ultimul minut', en: 'The Last Minute' },
      goal: { kind: 'score', score: 1000 }, time: 100, course: { gap: 8, open: 3.6, shapes: ['both', 'float'], fireflies: 3.4, rings: 0.4, burrs: 0.6, movers: 0.4, wind: 0.2 }, powers: ['double', 'magnet'], every: 30, par: 60 },
    { title: { ro: 'Până la lună', en: 'To the Moon' },
      goal: { kind: 'pad', cells: 160 }, course: { gap: 8, open: 3.4, shapes: ['both', 'both', 'float'], fireflies: 2.8, rings: 0.35, burrs: 1, movers: 0.5, wind: 0.3 }, powers: ['shield', 'magnet', 'double', 'lantern'], every: 50, par: 36 },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
