import type { GoalKind, LevelDef, Text } from './types';

/**
 * The adventure: 3 units of 8 towers, each tower teaching one thing. Unit 1 is the plank and the tap (what the saw
 * takes, the perfect drop, planks that grow back, the two sides, the star plank), unit 2 the balance (the gift, planks
 * that ease and wait, the log that is never sawn and the spirit level that shows the lean), unit 3 the windy heights
 * (gusts, narrow starts, changing paces, long towers). The last tower of each unit is its boss: taller, with all the
 * unit taught. A tower's floors are written in signs, read in turn and again from the start: the kinds `p` plain,
 * `b` bonus (a star), `g` gift, `l` log; the motions `s` steady, `e` easing, `h` waiting at the ends, `v` changing pace.
 */
export const UNITS: ReadonlyArray<{ unit: 1 | 2 | 3; title: Text; about: Text }> = [
  { unit: 1, title: { ro: 'Primele scânduri', en: 'The First Planks' }, about: { ro: 'Lasă scândura să cadă chiar pe turn, cu o singură atingere.', en: 'Let the plank drop right on the tower, with a single tap.' } },
  { unit: 2, title: { ro: 'Echilibrul', en: 'Balance' }, about: { ro: 'Buștenii nu se taie: ține turnul drept.', en: 'Logs are never sawn: keep the tower straight.' } },
  { unit: 3, title: { ro: 'Înălțimi cu vânt', en: 'The Windy Heights' }, about: { ro: 'Sus bate vântul. Așteaptă clipa bună.', en: 'Up high the wind blows. Wait for the right moment.' } },
];

interface Row {
  title: Text;
  tip?: Text;
  /** Floors to build, unless `goal` says otherwise. */
  n: number;
  goal?: GoalKind;
  kinds?: string;
  motions?: string;
  speed: number;
  gain?: number;
  start?: number;
  amp?: number;
  sides?: 'left' | 'both';
  logPace?: number;
  balance?: boolean;
  wind?: { every: number; push: number };
  streak?: number;
  slips?: number;
}

function unit(n: 1 | 2 | 3, rows: Row[]): LevelDef[] {
  return rows.map((r, i) => {
    const boss = i === rows.length - 1;
    return {
      id: `u${n}-${i + 1}`,
      unit: n,
      index: i + 1,
      ...(boss ? { boss: true } : {}),
      title: r.title,
      ...(r.tip ? { tip: r.tip } : {}),
      goal: [r.goal ?? 'floors', r.n],
      kinds: r.kinds ?? 'p',
      motions: r.motions ?? 's',
      speed: r.speed,
      ...(r.gain ? { gain: r.gain } : {}),
      ...(r.start ? { start: r.start } : {}),
      ...(r.amp ? { amp: r.amp } : {}),
      ...(r.sides ? { sides: r.sides } : {}),
      ...(r.logPace ? { logPace: r.logPace } : {}),
      ...(r.balance !== undefined ? { balance: r.balance } : {}),
      ...(r.wind ? { wind: r.wind } : {}),
      ...(r.streak ? { streak: r.streak } : {}),
      ...(r.slips !== undefined ? { slips: r.slips } : boss ? { slips: 1 } : {}),
    };
  });
}

export const LEVELS: readonly LevelDef[] = [
  ...unit(1, [
    { title: { ro: 'Prima scândură', en: 'The First Plank' }, tip: { ro: 'Așteaptă până când scândura e chiar deasupra turnului, apoi las-o să cadă: turnul crește.', en: 'Wait until the plank is right over the tower, then let it drop: the tower grows.' },
      n: 6, speed: 2.5, amp: 3, sides: 'left' },
    { title: { ro: 'Fierăstrăul', en: 'The Saw' }, tip: { ro: 'Ce iese în afară se taie. Scândura următoare e cât a rămas.', en: 'What hangs over is sawn off. The next plank is as wide as what stayed.' },
      n: 8, speed: 2.7, amp: 3, sides: 'left' },
    { title: { ro: 'Chiar pe mijloc', en: 'Right on the Middle' }, tip: { ro: 'Las-o chiar pe mijloc: nu se taie nimic și sună un clopoțel.', en: 'Drop it right on the middle: nothing is cut and a bell rings.' },
      n: 8, speed: 2.8, amp: 3, sides: 'left' },
    { title: { ro: 'Trei la rând', en: 'Three in a Row' }, tip: { ro: 'Trei scânduri perfecte la rând și scândura crește la loc.', en: 'Three perfect planks in a row and the plank grows back.' },
      n: 10, speed: 2.8, amp: 3, sides: 'left', start: 3.6 },
    { title: { ro: 'Din ambele părți', en: 'From Both Sides' }, tip: { ro: 'Scândurile vin pe rând din stânga și din dreapta.', en: 'Planks come in turn from the left and from the right.' },
      n: 10, speed: 3 },
    { title: { ro: 'Scândura cu stea', en: 'The Star Plank' }, tip: { ro: 'Scândura scurtă duce o stea. Las-o pe mijloc și steaua e a ta!', en: 'The short plank carries a star. Drop it on the middle and the star is yours!' },
      n: 10, speed: 3, kinds: 'ppbpp' },
    { title: { ro: 'Mai iute', en: 'A Little Faster' }, tip: { ro: 'Scândura cu potcoavă e fermecată: las-o aproape de mijloc și ea trage la mijloc următoarele cinci.', en: 'The plank with the horseshoe is magic: drop it near the middle and it draws the next five to the middle.' },
      n: 12, speed: 3.5, kinds: 'pmpbpp' },
    { title: { ro: 'Turnul de veghe', en: 'The Lookout' }, tip: { ro: 'Un turn înalt, cu tot ce ai învățat. Fără grabă: scândura te așteaptă.', en: 'A tall tower with all you have learnt. No hurry: the plank will wait for you.' },
      n: 18, speed: 3.2, kinds: 'pppbpp' },
  ]),
  ...unit(2, [
    { title: { ro: 'Cadoul', en: 'The Gift' }, tip: { ro: 'Scândura cu fundă se deschide într-o platformă nouă, lată.', en: 'The plank with a bow opens into a new, wide platform.' },
      n: 12, speed: 3.4, start: 3.2, kinds: 'pppgpppp', balance: false },
    { title: { ro: 'Încet la margini', en: 'Slow at the Ends' }, tip: { ro: 'Scândura asta trece iute peste mijloc și încetinește la margini.', en: 'This plank is quick over the middle and slows at the ends.' },
      n: 12, speed: 2.6, motions: 'e', kinds: 'ppppbp', balance: false },
    { title: { ro: 'Bușteanul', en: 'The Log' }, tip: { ro: 'Bușteanul nu se taie: rămâne întreg și apleacă turnul. Privește bula din nivelă!', en: 'A log is never sawn: it stays whole and tips the tower. Watch the bubble in the level!' },
      n: 10, speed: 3.2, kinds: 'ppl', logPace: 0.7 },
    { title: { ro: 'Bușteni și scânduri', en: 'Logs and Planks' }, tip: { ro: 'Dacă turnul se apleacă într-o parte, pune bușteanul următor puțin spre cealaltă.', en: 'When the tower leans to one side, put the next log a little to the other.' },
      n: 12, speed: 3.4, kinds: 'plpbl' },
    { title: { ro: 'Stă pe gânduri', en: 'Thinking It Over' }, tip: { ro: 'Scândura asta se oprește o clipă la fiecare margine.', en: 'This plank stops for a moment at each end.' },
      n: 12, speed: 3.6, motions: 'h', kinds: 'pppl' },
    { title: { ro: 'Cinci perfecte', en: 'Five Perfect' }, tip: { ro: 'Aici nu contează înălțimea: lasă cinci scânduri chiar pe mijloc.', en: 'Height does not count here: drop five planks right on the middle.' },
      n: 5, goal: 'perfects', speed: 3.4, kinds: 'pppppppg', motions: 'sse', streak: 3 },
    { title: { ro: 'Vânătoarea de stele', en: 'The Star Hunt' }, tip: { ro: 'Adună patru stele de pe scândurile scurte.', en: 'Gather four stars from the short planks.' },
      n: 4, goal: 'stars', speed: 3.4, kinds: 'pbplpbpg', motions: 'sseh', streak: 2 },
    { title: { ro: 'Foișorul', en: 'The Watchtower' }, tip: { ro: 'Scânduri, bușteni și cadouri: ține bula la mijloc până sus.', en: 'Planks, logs and gifts: keep the bubble in the middle all the way up.' },
      n: 20, speed: 3.6, kinds: 'pplpbplpgp', motions: 'sseh' },
  ]),
  ...unit(3, [
    { title: { ro: 'Rafala', en: 'The Gust' }, tip: { ro: 'Săgeata arată de unde vine vântul. Rafala împinge scândura: așteaptă să treacă.', en: 'The arrow shows where the wind comes from. A gust pushes the plank: wait for it to pass.' },
      n: 12, speed: 3.6, wind: { every: 5, push: 1 } },
    { title: { ro: 'Început îngust', en: 'A Narrow Start' }, tip: { ro: 'Scândura e îngustă de la început. Cu trei perfecte la rând, crește.', en: 'The plank is narrow from the start. Three perfect in a row make it grow.' },
      n: 12, speed: 3.4, start: 2.4, kinds: 'pppppbpg' },
    { title: { ro: 'Când iute, când încet', en: 'Now Fast, Now Slow' }, tip: { ro: 'Scândura asta își schimbă mersul. Privește-o o dată, apoi las-o.', en: 'This plank keeps changing its pace. Watch it once, then let go.' },
      n: 14, speed: 3.2, motions: 'v', kinds: 'pppbpl' },
    { title: { ro: 'Vânt și bușteni', en: 'Wind and Logs' },
      n: 14, speed: 3.5, kinds: 'pplmbpl', motions: 'sse', wind: { every: 6, push: 1 } },
    { title: { ro: 'Turnul înalt', en: 'The Tall Tower' },
      n: 24, speed: 3.8, gain: 0.03, kinds: 'ppmbplpppg', motions: 'ssehv' },
    { title: { ro: 'Șase sute', en: 'Six Hundred' }, tip: { ro: 'Aici contează punctele: scândurile perfecte la rând aduc tot mai multe.', en: 'Points count here: perfect planks in a row bring more and more.' },
      n: 600, goal: 'score', speed: 3.8, kinds: 'ppbpplppbg', motions: 'sevh', streak: 3, wind: { every: 8, push: 0.9 } },
    { title: { ro: 'Printre nori', en: 'Among the Clouds' },
      n: 26, speed: 4, gain: 0.03, start: 3.2, kinds: 'pplmbpppg', motions: 'sevhs', wind: { every: 6, push: 1.1 } },
    { title: { ro: 'Până la stele', en: 'Up to the Stars' }, tip: { ro: 'Cel mai înalt turn din poiană. Vânt, bușteni și scânduri grăbite: ia-le pe rând.', en: 'The tallest tower in the meadow. Wind, logs and hasty planks: take them one at a time.' },
      n: 36, speed: 4, gain: 0.03, kinds: 'ppbplppgpl', motions: 'ssevh', wind: { every: 7, push: 1.1 } },
  ]),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
