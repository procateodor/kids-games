import type { Goal, LevelDef, PowerKind, Text, Traffic } from './types';

/**
 * The adventure: 3 units of 8 roads. Unit 1 is a country road with three lanes (changing lane, carrots, trucks, the
 * shield), unit 2 a town with four (indicators, the magnet, the siren, double points), unit 3 the motorway with five (speed,
 * slow-motion, walls of trucks). The last road of each unit is its boss: longer, with everything the unit taught.
 * A road's waves come from its seed (its id), so it is the same road every time; `levels.test.ts` drives every one.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Drum de țară', en: 'Country Road' }, about: { ro: 'Schimbă banda, adună morcovi, ocolește camioanele.', en: 'Change lane, gather carrots, steer round the trucks.' } },
  { unit: 2, title: { ro: 'Prin oraș', en: 'Through Town' }, about: { ro: 'Patru benzi și mașini care semnalizează.', en: 'Four lanes, and cars that indicate.' } },
  { unit: 3, title: { ro: 'Autostrada', en: 'The Motorway' }, about: { ro: 'Cinci benzi, viteză mare și ziduri de camioane.', en: 'Five lanes, high speed and walls of trucks.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  goal: Goal;
  time?: number;
  speed: [start: number, max: number, accel?: number];
  traffic: Traffic;
  carrots: number;
  golden?: number;
  powers?: PowerKind[];
  every?: number;
  /** The score for the third star, and for the second the carrots to gather (or, on a level whose goal is to gather them or to make points, which gives them too, the seconds to finish in). */
  par: [score: number, carrotsOrSeconds: number];
}

const LANES = { 1: 3, 2: 4, 3: 5 } as const;

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => ({
    id: `u${n}-${i + 1}`,
    unit: n,
    index: i + 1,
    ...(i === rows.length - 1 ? { boss: true } : {}),
    title: r.title,
    ...(r.tip ? { tip: r.tip } : {}),
    lanes: LANES[n],
    goal: r.goal,
    ...(r.time ? { timeLimitSec: r.time } : {}),
    speed: { start: r.speed[0], max: r.speed[1], accel: r.speed[2] ?? 0.04 },
    traffic: r.traffic,
    carrots: r.carrots,
    ...(r.golden ? { goldenChance: r.golden } : {}),
    ...(r.powers ? { powerUps: r.powers, powerEvery: r.every ?? 80 } : {}),
    par: r.goal.kind === 'carrots' || r.goal.kind === 'score' ? { score: r.par[0], carrots: 0, seconds: r.par[1] } : { score: r.par[0], carrots: r.par[1], seconds: 0 },
  }));
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Pornim!', en: 'Off We Go!' }, tip: { ro: 'Schimbă banda la stânga sau la dreapta, ca să ocolești mașinile.', en: 'Change lane to the left or to the right to steer round the cars.' },
      goal: { kind: 'distance', cells: 120 }, speed: [4.5, 5], traffic: { gap: 10, block: [1, 1] }, carrots: 0.8, par: [140, 7] },
    { title: { ro: 'Morcovi', en: 'Carrots' }, tip: { ro: 'Morcovii îți arată drumul liber. Adună-i unul după altul pentru puncte mai multe.', en: 'The carrots show the clear way. Gather them one after another for more points.' },
      goal: { kind: 'carrots', count: 12 }, speed: [5, 5.5], traffic: { gap: 9.5, block: [1, 1] }, carrots: 0.85, par: [190, 35] },
    { title: { ro: 'Camioane', en: 'Trucks' }, tip: { ro: 'Camioanele sunt lungi: treci de ele înainte să te întorci pe bandă.', en: 'Trucks are long: get past them before you move back.' },
      goal: { kind: 'distance', cells: 160 }, speed: [5, 5.5], traffic: { gap: 9.5, block: [1, 1], trucks: 0.5 }, carrots: 0.75, par: [380, 11] },
    { title: { ro: 'Două deodată', en: 'Two at Once' }, tip: { ro: 'Uneori rămâne o singură bandă liberă.', en: 'Sometimes only one lane stays clear.' },
      goal: { kind: 'distance', cells: 180 }, speed: [5.5, 6], traffic: { gap: 9.5, block: [1, 2] }, carrots: 0.75, par: [430, 12] },
    { title: { ro: 'Scutul', en: 'The Shield' }, tip: { ro: 'Scutul te apără de o lovitură. Depășește mașinile ca să câștigi.', en: 'The shield saves you from one bump. Overtake the cars to win.' },
      goal: { kind: 'pass', count: 14 }, speed: [5.5, 6], traffic: { gap: 9, block: [1, 2], trucks: 0.2 }, carrots: 0.7, powers: ['shield'], every: 40, par: [240, 7] },
    { title: { ro: 'Mai repede', en: 'Faster' },
      goal: { kind: 'distance', cells: 220 }, speed: [6, 7, 0.05], traffic: { gap: 9, block: [1, 2], trucks: 0.3 }, carrots: 0.7, par: [390, 12] },
    { title: { ro: 'Contra timp', en: 'Against the Clock' }, tip: { ro: 'Adună morcovii înainte să se termine timpul.', en: 'Gather the carrots before the time runs out.' },
      goal: { kind: 'carrots', count: 18 }, time: 60, speed: [6.5, 7], traffic: { gap: 8.5, block: [1, 2], trucks: 0.2 }, carrots: 0.9, par: [480, 40] },
    { title: { ro: 'Drumul lung', en: 'The Long Road' },
      goal: { kind: 'distance', cells: 360 }, speed: [6, 7.5, 0.05], traffic: { gap: 8.5, block: [1, 2], trucks: 0.35 }, carrots: 0.75, golden: 0.06, powers: ['shield'], every: 90, par: [1760, 31] },
  ]),
  ...unit(2, [
    { title: { ro: 'Patru benzi', en: 'Four Lanes' }, tip: { ro: 'Mai multe benzi: mai mult loc, dar și mai multe mașini.', en: 'More lanes: more room, and more cars.' },
      goal: { kind: 'distance', cells: 220 }, speed: [6, 7], traffic: { gap: 9, block: [1, 2], trucks: 0.2 }, carrots: 0.75, par: [660, 19] },
    { title: { ro: 'Semnalizare', en: 'Indicators' }, tip: { ro: 'O mașină care semnalizează schimbă banda. Uită-te la lumina care clipește.', en: 'A car that indicates is about to change lane. Watch for the blinking light.' },
      goal: { kind: 'pass', count: 16 }, speed: [6, 7], traffic: { gap: 9.5, block: [1, 2], movers: 0.45 }, carrots: 0.7, par: [530, 17] },
    { title: { ro: 'Magnetul', en: 'The Magnet' }, tip: { ro: 'Magnetul trage morcovii spre tine.', en: 'The magnet pulls the carrots to you.' },
      goal: { kind: 'carrots', count: 25 }, speed: [6.5, 7.5], traffic: { gap: 9, block: [1, 2], trucks: 0.2 }, carrots: 0.85, powers: ['magnet'], every: 45, par: [810, 42] },
    { title: { ro: 'Coloana', en: 'The Convoy' }, tip: { ro: 'Cu girofarul pornit, mașinile din fața ta îți fac loc.', en: 'With the siren on, the cars ahead make way for you.' },
      goal: { kind: 'distance', cells: 260 }, speed: [6.5, 7.5], traffic: { gap: 9.5, block: [2, 3], trucks: 0.4 }, carrots: 0.7, powers: ['siren'], every: 90, par: [450, 12] },
    { title: { ro: 'Ora de vârf', en: 'Rush Hour' },
      goal: { kind: 'score', score: 2400 }, speed: [7, 8, 0.05], traffic: { gap: 9, block: [2, 3], trucks: 0.25, movers: 0.2 }, carrots: 0.8, golden: 0.08, par: [2400, 38] },
    { title: { ro: 'Punctaj dublu', en: 'Double Points' }, tip: { ro: 'Cu ×2 fiecare morcov valorează dublu.', en: 'With ×2 every carrot counts twice.' },
      goal: { kind: 'score', score: 4500 }, time: 75, speed: [7, 8], traffic: { gap: 9, block: [1, 3], trucks: 0.2 }, carrots: 0.85, golden: 0.08, powers: ['double', 'magnet'], every: 50, par: [4500, 46] },
    { title: { ro: 'Grăbit', en: 'In a Hurry' },
      goal: { kind: 'pass', count: 26 }, speed: [7.5, 9, 0.06], traffic: { gap: 8.5, block: [2, 3], trucks: 0.2, movers: 0.15 }, carrots: 0.7, par: [580, 14] },
    { title: { ro: 'Traversarea', en: 'Crossing Town' },
      goal: { kind: 'distance', cells: 460 }, speed: [7, 9, 0.05], traffic: { gap: 8.5, block: [2, 3], trucks: 0.35, movers: 0.25 }, carrots: 0.75, golden: 0.08, powers: ['shield', 'magnet'], every: 90, par: [3060, 41] },
  ]),
  ...unit(3, [
    { title: { ro: 'Cinci benzi', en: 'Five Lanes' },
      goal: { kind: 'distance', cells: 280 }, speed: [8, 9], traffic: { gap: 8.5, block: [2, 3], trucks: 0.25 }, carrots: 0.75, par: [770, 21] },
    { title: { ro: 'Încetinitorul', en: 'Slow Motion' }, tip: { ro: 'Ceasul încetinește totul pentru câteva secunde.', en: 'The clock slows everything down for a few seconds.' },
      goal: { kind: 'carrots', count: 30 }, speed: [9, 10], traffic: { gap: 8.5, block: [2, 3], trucks: 0.25, movers: 0.15 }, carrots: 0.85, powers: ['slow'], every: 50, par: [1060, 46] },
    { title: { ro: 'Zid de camioane', en: 'Wall of Trucks' },
      goal: { kind: 'distance', cells: 320 }, speed: [8.5, 9.5], traffic: { gap: 9.5, block: [3, 4], trucks: 0.7 }, carrots: 0.75, powers: ['siren'], every: 140, par: [760, 19] },
    { title: { ro: 'Slalom', en: 'Slalom' },
      goal: { kind: 'pass', count: 40 }, speed: [9, 10.5, 0.05], traffic: { gap: 8.5, block: [2, 3], movers: 0.35 }, carrots: 0.7, par: [1010, 24] },
    { title: { ro: 'Vânătoarea de aur', en: 'Gold Hunt' }, tip: { ro: 'Un morcov auriu valorează cât cinci.', en: 'A golden carrot is worth five.' },
      goal: { kind: 'score', score: 3000 }, speed: [9, 10.5], traffic: { gap: 8.5, block: [2, 3], trucks: 0.3 }, carrots: 0.85, golden: 0.25, powers: ['double'], every: 60, par: [3000, 30] },
    { title: { ro: 'Viteză', en: 'Speed' },
      goal: { kind: 'distance', cells: 420 }, speed: [10, 12.5, 0.08], traffic: { gap: 8.5, block: [2, 4], trucks: 0.3 }, carrots: 0.7, powers: ['shield'], every: 110, par: [1290, 29] },
    { title: { ro: 'Ultimul minut', en: 'The Last Minute' },
      goal: { kind: 'score', score: 5600 }, time: 60, speed: [10, 12, 0.06], traffic: { gap: 8.5, block: [2, 3], trucks: 0.25, movers: 0.2 }, carrots: 0.9, golden: 0.12, powers: ['double', 'magnet'], every: 55, par: [5600, 43] },
    { title: { ro: 'Marea autostradă', en: 'The Great Motorway' },
      goal: { kind: 'distance', cells: 640 }, speed: [9, 13, 0.07], traffic: { gap: 8.5, block: [2, 4], trucks: 0.4, movers: 0.3 }, carrots: 0.75, golden: 0.1, powers: ['shield', 'magnet', 'slow', 'double'], every: 80, par: [5200, 57] },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
