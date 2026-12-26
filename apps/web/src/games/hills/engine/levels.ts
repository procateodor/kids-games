import type { Course, Goal, LevelDef, PowerKind, Text } from './types';

/**
 * The adventure: 3 units of 8 drives. Unit 1 is the rolling hills (the two pedals, acorns, the first ramps, bumps and
 * logs), unit 2 the forest (bigger jumps, mud, strips of arrows, the shield and the magnet), unit 3 the mountain (steep
 * climbs, deep valleys, long jumps, double points). What each asks of the hands (D-153 and D-154, after the product
 * owner got through every drive on the gas alone and asked for a balance of the two pedals): no drive can be finished
 * with the gas held down, because the gas lifts the nose until the car goes over; easing off when the nose comes up,
 * and letting go in the air from the fourth drive on (the ramps), finishes units 1 and 2; the mountain also asks for
 * the brake.
 * The last drive of each unit is its boss: longer, with everything the unit taught. A drive's land comes from its seed
 * (its id), so it is the same land every time; `levels.test.ts` drives every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Dealuri line', en: 'Rolling Hills' }, about: { ro: 'Două pedale, ghinde și primele dealuri.', en: 'Two pedals, acorns and the first hills.' } },
  { unit: 2, title: { ro: 'Pădurea', en: 'The Forest' }, about: { ro: 'Trambuline, sărituri și noroi.', en: 'Ramps, jumps and mud.' } },
  { unit: 3, title: { ro: 'Muntele', en: 'The Mountain' }, about: { ro: 'Urcușuri abrupte și sărituri lungi.', en: 'Steep climbs and long jumps.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  time?: number;
  course: Course;
  powers?: PowerKind[];
  every?: number;
  /** For the second star the points to make, or 0 for a drive with no turning over (where the goal is points or jumps, more of them only means a longer drive); the seconds for the third. */
  par: [score: number, seconds: number];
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
    ...(r.powers ? { powerUps: r.powers, powerEvery: r.every ?? 70 } : {}),
    par: { score: r.par[0], seconds: r.par[1] },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Primul drum', en: 'First Drive' }, tip: { ro: 'Gazul te duce înainte, dar ridică botul mașinii: nu-l ține apăsat mereu. Ia degetul o clipă sau frânează și mașina se așază la loc.', en: 'The gas drives you on, but it lifts the car’s nose: do not hold it down all the time. Let go for a moment, or brake, and the car settles.' },
      goal: { kind: 'flag', cells: 104 }, course: { shapes: ['hill'], size: 0.6, acorns: 2 }, par: [600, 25] },
    { title: { ro: 'Ghinde', en: 'Acorns' }, tip: { ro: 'Adună ghindele una după alta pentru puncte mai multe.', en: 'Gather the acorns one after another for more points.' },
      goal: { kind: 'acorns', count: 24 }, course: { shapes: ['hill', 'dip'], size: 0.7, acorns: 3 }, par: [700, 25] },
    { title: { ro: 'Sus și jos', en: 'Up and Down' }, tip: { ro: 'La vale mașina prinde viteză. Frânează dacă merge prea repede.', en: 'Downhill the car picks up speed. Brake if it goes too fast.' },
      goal: { kind: 'flag', cells: 134 }, course: { shapes: ['rise', 'fall', 'hill'], size: 0.8, acorns: 2.5 }, par: [1000, 35] },
    { title: { ro: 'Prima săritură', en: 'First Jump' }, tip: { ro: 'De pe trambulină mașina zboară. În aer ia degetul de pe gaz, altfel botul se ridică și aterizezi pe spate.', en: 'Off a ramp the car flies. Let go of the gas in the air, or the nose comes up and you land on your back.' },
      goal: { kind: 'flag', cells: 144 }, course: { shapes: ['ramp', 'hill', 'ramp', 'dip'], size: 0.9, acorns: 2.5 }, par: [800, 40] },
    { title: { ro: 'Contra timp', en: 'Against the Clock' }, tip: { ro: 'Ajunge la sosire înainte să se termine timpul.', en: 'Reach the finish before the time runs out.' },
      goal: { kind: 'flag', cells: 154 }, time: 60, course: { shapes: ['hill', 'ramp', 'bumps', 'fall', 'rise'], size: 0.9, acorns: 2.5 }, par: [1200, 40] },
    { title: { ro: 'Bușteni', en: 'Logs' }, tip: { ro: 'Peste bușteni mașina saltă. Treci mai încet și nu pățești nimic.', en: 'The car hops over logs. Take them slower and nothing happens.' },
      goal: { kind: 'flag', cells: 164 }, course: { shapes: ['logs', 'hill', 'ramp', 'bumps', 'logs'], size: 1, acorns: 2.5 }, par: [1350, 50] },
    { title: { ro: 'Culesul', en: 'The Harvest' },
      goal: { kind: 'acorns', count: 45 }, course: { shapes: ['hill', 'dip', 'ramp', 'bumps', 'rise', 'fall'], size: 1, acorns: 3.2 }, par: [1400, 45] },
    { title: { ro: 'Drumul cel lung', en: 'The Long Road' },
      goal: { kind: 'flag', cells: 264 }, course: { shapes: ['hill', 'dip', 'ramp', 'rise', 'fall', 'bumps', 'logs', 'ramp'], size: 1.1, acorns: 2.8 }, powers: ['magnet'], every: 80, par: [2450, 70] },
  ]),
  ...unit(2, [
    { title: { ro: 'Trambulina', en: 'The Ramp' }, tip: { ro: 'În aer, gazul ridică botul mașinii, iar frâna îl coboară. Aterizează pe roți!', en: 'In the air the gas lifts the car’s nose and the brake drops it. Land on the wheels!' },
      goal: { kind: 'flag', cells: 154 }, course: { shapes: ['ramp', 'hill', 'ramp', 'dip'], size: 1.1, acorns: 2.5 }, par: [1390, 40] },
    { title: { ro: 'Noroi', en: 'Mud' }, tip: { ro: 'Noroiul te încetinește. Ia-ți avânt înainte de el.', en: 'Mud slows you down. Get up speed before it.' },
      goal: { kind: 'flag', cells: 164 }, course: { shapes: ['rise', 'hill', 'dip', 'fall', 'ramp'], size: 1.16, acorns: 2.5, mud: 0.6 }, par: [1200, 50] },
    { title: { ro: 'Sărituri', en: 'Jumps' }, tip: { ro: 'O săritură se numără când aterizezi pe roți.', en: 'A jump counts when you land on the wheels.' },
      goal: { kind: 'jumps', count: 6 }, course: { shapes: ['ramp', 'ramp', 'hill'], size: 1.1, acorns: 2.5 }, par: [0, 50] },
    { title: { ro: 'Scutul', en: 'The Shield' }, tip: { ro: 'Cu scutul, mașina răsturnată se întoarce o dată pe roți.', en: 'With the shield, a car on its roof is put back on its wheels once.' },
      goal: { kind: 'flag', cells: 184 }, course: { shapes: ['ramp', 'logs', 'hill', 'dip'], size: 1.4, acorns: 2.5, mud: 0.15 }, powers: ['shield'], every: 45, par: [1500, 55] },
    { title: { ro: 'Săgeți', en: 'Arrows' }, tip: { ro: 'Săgețile te împing înainte: săritura de după ele e mai lungă.', en: 'The arrows push you on: the jump after them is a longer one.' },
      goal: { kind: 'flag', cells: 184 }, course: { shapes: ['fall', 'ramp', 'hill', 'ramp'], size: 1.2, acorns: 2.5, boost: 0.6 }, par: [1580, 42] },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage ghindele spre tine.', en: 'The magnet pulls the acorns to you.' },
      goal: { kind: 'score', score: 2600 }, course: { shapes: ['hill', 'dip', 'ramp', 'bumps', 'rise', 'fall'], size: 1.26, acorns: 3.4, mud: 0.15 }, powers: ['magnet'], every: 45, par: [0, 55] },
    { title: { ro: 'Grăbit', en: 'In a Hurry' },
      goal: { kind: 'flag', cells: 204 }, time: 90, course: { shapes: ['ramp', 'hill', 'logs', 'dip', 'fall', 'rise'], size: 1.26, acorns: 2.5, mud: 0.2, boost: 0.3 }, par: [1900, 62] },
    { title: { ro: 'Inima pădurii', en: 'The Heart of the Forest' },
      goal: { kind: 'flag', cells: 284 }, course: { shapes: ['hill', 'ramp', 'dip', 'logs', 'ramp', 'fall', 'bumps', 'rise'], size: 1.4, acorns: 2.8, mud: 0.2, boost: 0.25 }, powers: ['shield', 'magnet'], every: 50, par: [2880, 92] },
  ]),
  ...unit(3, [
    { title: { ro: 'Urcușul', en: 'The Climb' }, tip: { ro: 'Pe pantele abrupte botul se ridică. Ia degetul de pe gaz o clipă și mașina se așază la loc.', en: 'On steep slopes the nose comes up. Let go of the gas for a moment and the car settles.' },
      goal: { kind: 'flag', cells: 184 }, course: { shapes: ['dip', 'rise', 'fall', 'rise', 'ramp'], size: 1.5, acorns: 2.5 }, powers: ['shield'], every: 60, par: [1400, 55] },
    { title: { ro: 'Puncte duble', en: 'Double Points' }, tip: { ro: 'Cu ×2 fiecare ghindă valorează dublu.', en: 'With ×2 every acorn counts twice.' },
      goal: { kind: 'score', score: 3600 }, course: { shapes: ['fall', 'ramp', 'dip', 'hill', 'rise'], size: 1.38, acorns: 3.4, boost: 0.2 }, powers: ['double'], every: 45, par: [0, 50] },
    { title: { ro: 'Coborârea', en: 'The Descent' },
      goal: { kind: 'flag', cells: 204 }, course: { shapes: ['fall', 'dip', 'ramp', 'fall', 'hill', 'ramp'], size: 1.64, acorns: 2.5 }, powers: ['shield'], every: 70, par: [1750, 60] },
    { title: { ro: 'Zboruri lungi', en: 'Long Flights' },
      goal: { kind: 'jumps', count: 8 }, course: { shapes: ['fall', 'ramp', 'dip', 'fall', 'ramp'], size: 1.55, acorns: 2.5, boost: 0.5 }, par: [0, 68] },
    { title: { ro: 'Văi adânci', en: 'Deep Valleys' }, tip: { ro: 'Baloanele duc mașina peste văi. Gazul o urcă, frâna o coboară: culege ghindele din aer.', en: 'The balloons carry the car over the valleys. The gas takes it up, the brake takes it down: gather the acorns in the air.' },
      goal: { kind: 'flag', cells: 194 }, course: { shapes: ['dip', 'hill', 'dip', 'logs', 'rise'], size: 1.5, acorns: 2.5, mud: 0.2 }, powers: ['balloon'], every: 80, par: [2620, 65] },
    { title: { ro: 'Recolta cea mare', en: 'The Big Harvest' },
      goal: { kind: 'acorns', count: 55 }, course: { shapes: ['bumps', 'dip', 'fall', 'ramp', 'hill', 'rise'], size: 1.36, acorns: 3.4, mud: 0.15, boost: 0.2 }, powers: ['magnet', 'double'], every: 50, par: [3900, 55] },
    { title: { ro: 'Ultimul minut', en: 'The Last Minute' },
      goal: { kind: 'score', score: 4000 }, time: 100, course: { shapes: ['dip', 'fall', 'rise', 'ramp', 'hill', 'logs'], size: 1.47, acorns: 3.4, mud: 0.15, boost: 0.3 }, powers: ['double', 'magnet'], every: 40, par: [0, 60] },
    { title: { ro: 'Vârful', en: 'The Summit' },
      goal: { kind: 'flag', cells: 284 }, course: { shapes: ['rise', 'rise', 'hill', 'dip', 'ramp', 'ramp', 'logs', 'fall'], size: 1.38, acorns: 2.8, mud: 0.2, boost: 0.25 }, powers: ['balloon', 'shield', 'magnet', 'double'], every: 45, par: [3890, 82] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
