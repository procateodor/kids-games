import { hashString, rand, type HasRng } from '../../kit/rng';
import { BOSSES, CLOUDS, SKIES, beamsOfSky } from './data';
import { BOSS_NAMES, CLOUD_NAMES, CLOUD_TIPS, SKY_NAMES } from './names';
import type { CloudKind, LevelDef, Text, WaveSpec } from './types';
import { bossWave, formWave, skyWave, stageNumbers, twistWave } from './waves';

/**
 * The journey (D-200): twelve skies of eight stages, from the meadow to the sun's palace. The first sky teaches the
 * game one thing a stage and is written out; the eleven after it are built from each sky's tables by one function
 * and a seed of the stage's own, so a stage is the same every time it is played. In every sky: its first new cloud,
 * a flock that only drops raindrops, its second new cloud, a star shower, the wind, a gap between two cloud walls,
 * everything together, and the sky's big cloud.
 */
export const UNIT_COUNT = 12;
export const UNITS: ReadonlyArray<{ unit: number; title: Text; about: Text }> = SKY_NAMES.map((s, i) => ({ unit: i + 1, ...s }));

const P = (n: number): CloudKind[] => Array.from({ length: n }, () => 'pouter');
const mixed = (signs: string): CloudKind[] => [...signs].map((c) => (c === 'h' ? 'hailer' : 'pouter'));

/**
 * How much more than a little combo's worth the third star asks for, in percent, a row for each sky (D-211, no star for
 * nothing: before, nearly every win had it). Measured, stage by stage: a careful middling player reaches it in about
 * three wins of four, one who steers without looking seldom (oftener in the gentle first sky), and a good one can
 * without the hangar's best parts. A stage whose waves change wants its number measured again; `campaign.test.ts` holds the balance.
 */
export const PAR_K: ReadonlyArray<readonly number[]> = [
  [111, 102, 124, 123, 104, 122, 139, 121],
  [125, 151, 140, 155, 158, 130, 148, 155],
  [200, 172, 158, 165, 185, 184, 147, 131],
  [114, 135, 121, 128, 126, 118, 115, 134],
  [154, 197, 152, 156, 153, 138, 132, 138],
  [110, 136, 118, 104, 118, 127, 123, 110],
  [114, 138, 125, 118, 119, 106, 128, 134],
  [123, 140, 133, 148, 137, 128, 136, 134],
  [146, 193, 137, 137, 139, 154, 148, 142],
  [114, 123, 152, 132, 129, 130, 129, 128],
  [121, 100, 103, 111, 101, 115, 100, 138],
  [156, 142, 156, 130, 131, 125, 146, 124],
];

/** What a stage is worth with a little combo, times `pointsK`: the third star asks for this. */
export function parScore(waves: readonly WaveSpec[], pointsK = 1): number {
  let sum = 0;
  waves.forEach((w, i) => {
    for (const k of w.kinds) sum += k === 'boss' ? CLOUDS.boss.pts : CLOUDS[k].pts * 1.9 + (k === 'puffer' ? 12 : 0);
    if (w.type === 'bonus') sum += 40;
    sum += 20 * (i + 1);
  });
  return Math.round((sum * pointsK) / 10) * 10;
}

interface Row { title: Text; tip: Text; waves: WaveSpec[]; pace?: number }

/** The first sky, written out: move, the beam fires itself, gifts and power, a marching formation, hail, the sun flash, another beam, the boss. */
const FIRST: Row[] = [
  { title: { ro: 'Primul zbor', en: 'First Flight' },
    tip: { ro: 'Racheta merge după degetul tău sau după mouse. Du-o în dreptul norișorilor: când râd, se fac albi și pleacă.', en: 'The rocket follows your finger or the mouse. Line it up with the little clouds: when they giggle they turn white and float away.' },
    waves: [formWave('rows', 'still', P(3)), formWave('rows', 'still', P(5)), formWave('vee', 'still', P(5)), formWave('rows', 'still', P(7)), formWave('arc', 'still', P(9))] },
  { title: { ro: 'Razele pornesc singure', en: 'The Beams Fire Themselves' },
    tip: { ro: 'Nu apeși nimic ca să tragi: razele de soare pornesc singure. Tu doar ții racheta în dreptul norilor.', en: 'You press nothing to fire: the sunbeams go by themselves. You only keep the rocket in line with the clouds.' },
    waves: [formWave('rows', 'sway', P(5)), formWave('vee', 'sway', P(7), { entry: 1 }), formWave('arc', 'still', P(7), { entry: 2 }), formWave('rows', 'sway', P(9), { entry: 3 }), formWave('vee', 'sway', P(9))] },
  { title: { ro: 'Cadourile', en: 'The Gifts' },
    tip: { ro: 'Unii nori lasă să cadă un cadou. Culoarea razei tale îi crește puterea: raze mai multe și mai tari.', en: 'Some clouds let a gift fall. Your own beam’s colour raises its power: more beams, and stronger ones.' },
    waves: [formWave('rows', 'still', P(6), { gifts: ['beam'] }), formWave('arc', 'sway', P(8), { gifts: ['beam'], entry: 1 }), formWave('vee', 'still', P(9), { gifts: ['beam', 'magnet'], entry: 2 }),
      twistWave('bonus', 8), formWave('rows', 'sway', P(12), { gifts: ['beam'], entry: 3 })] },
  { title: { ro: 'Marșul norilor', en: 'The Cloud March' },
    tip: { ro: 'Norii mărșăluiesc și se apropie câte o treaptă. Uneori unul vine în picaj, pe drumul cu puncte: dă-te la o parte.', en: 'The clouds march and come a step nearer at a time. Now and then one swoops along the dotted path: move aside.' },
    waves: [formWave('rows', 'march', P(8), { gifts: ['beam'] }), formWave('rows', 'march', P(10), { dive: 300, entry: 1 }), formWave('arc', 'march', P(10), { dive: 260, gifts: ['beam'], entry: 2 }),
      formWave('rows', 'march', P(12), { dive: 240, gifts: ['shield'], entry: 3 }), formWave('vee', 'sway', P(11), { dive: 240, gifts: ['beam'] })] },
  { title: CLOUD_NAMES.hailer, tip: CLOUD_TIPS.hailer,
    waves: [formWave('rows', 'still', mixed('phpph'), { gifts: ['beam'] }), formWave('arc', 'sway', mixed('hppphpph'), { entry: 1 }), formWave('rows', 'sway', mixed('phphphppp'), { gifts: ['beam'], dive: 300, entry: 2 }),
      formWave('vee', 'still', mixed('hpphpphpp'), { gifts: ['slow'], entry: 3 }), formWave('rows', 'march', mixed('hphphppppp'), { gifts: ['beam'], dive: 280 })] },
  { title: { ro: 'Sclipirea soarelui', en: 'The Sun Flash' },
    tip: { ro: 'Când e prea aglomerat, aprinde sclipirea soarelui: tot ce cade dispare și toți norii sunt gâdilați puțin. Stropii de ploaie îți aduc încă o sclipire.', en: 'When it gets crowded, set off the sun flash: everything falling vanishes and every cloud gets a little tickle. Raindrops earn you another flash.' },
    waves: [formWave('rows', 'sway', mixed('hphph'), { gifts: ['beam'] }), twistWave('bonus', 8), twistWave('meteor', 9), formWave('arc', 'sway', mixed('hphphphph'), { gifts: ['beam'], entry: 1 }),
      formWave('vee', 'still', mixed('phphphphp'), { gifts: ['beam'], entry: 3 }),
      formWave('rows', 'march', mixed('hhpphhpphh'), { gifts: ['shield'], dive: 280, entry: 2 })] },
  { title: { ro: 'Altă rază', en: 'Another Beam' },
    tip: { ro: 'Un cadou de altă culoare îți schimbă raza: evantaiul de scântei acoperă mai mult cer. Puterea rămâne aceeași.', en: 'A gift of another colour changes your beam: the fan of sparks covers more sky. Its power stays the same.' },
    waves: [formWave('rows', 'still', P(6), { gifts: ['change'] }), formWave('arc', 'sway', mixed('hppppph'), { gifts: ['beam'], entry: 1 }), formWave('rows', 'sway', mixed('phpphpphpp'), { gifts: ['beam'], dive: 280, entry: 2 }),
      twistWave('gap', 10), formWave('vee', 'sway', mixed('hpphpphpphp'), { gifts: ['change', 'double'], dive: 260, entry: 3 }), formWave('rows', 'march', mixed('hphphphphphp'), { gifts: ['beam'], dive: 260 })] },
  { title: BOSS_NAMES[0]!,
    tip: { ro: 'Moș Pufnilă lasă grindina să cadă pe dungile luminate: stai pe dunga liberă. Când râde, gâdilă-l cât poți!', en: 'Old Huffy lets hail fall down the lit lanes: stay in the free lane. When he laughs, tickle him all you can!' },
    waves: [formWave('rows', 'sway', mixed('hpphpph'), { gifts: ['beam'] }), formWave('arc', 'march', mixed('phphphphp'), { gifts: ['beam', 'shield'], dive: 280, entry: 1 }), bossWave(0)] },
];

/** The names of the stages that every later sky has, by their place in it. */
const NAMES: ReadonlyArray<Text | null> = [
  null,
  { ro: 'Stolul cu stropi', en: 'The Raindrop Flock' },
  null,
  { ro: 'Ploaia de stele', en: 'The Star Shower' },
  { ro: 'Vântul', en: 'The Wind' },
  { ro: 'Poarta dintre nori', en: 'The Gap in the Clouds' },
  { ro: 'Marele zbor', en: 'The Great Flight' },
  null,
];
const TIPS: ReadonlyArray<Text | null> = [
  null,
  { ro: 'Un stol care nu aruncă nimic rău: adună cât mai mulți stropi pentru hangar.', en: 'A flock that drops nothing nasty: gather as many raindrops as you can for the hangar.' },
  null,
  { ro: 'Stelele căzătoare vin pe dungile luminate. Nu ai ce gâdila: doar ferește-te.', en: 'Shooting stars come down the lit lanes. There is nothing to tickle: just keep clear.' },
  { ro: 'Săgeata îți arată încotro va sufla vântul. Împinge racheta în partea cealaltă.', en: 'The arrow shows which way the wind will blow. Push the rocket the other way.' },
  { ro: 'Două ziduri de nori cu o poartă între ele. Du racheta prin poartă.', en: 'Two walls of cloud with a gap between them. Fly the rocket through the gap.' },
  { ro: 'Tot ce are cerul acesta, într-un singur zbor: vânt, o surpriză și un stol cu stropi înainte de sfârșit.', en: 'All this sky has, in one flight: wind, a surprise and a raindrop flock before the end.' },
  null,
];

/** How many clouds more than usual come in a stage's last wave (the last two skies' waves are full as they are). */
const FINALE = 6;

/** A stage of a later sky (`unit` from 2, `index` from 1), from its tables and its own seed. */
/**
 * Stages where the sky's new cloud hides or aims so much that a careful child at the keys lost four to six first
 * flights in ten, against none or one in the stages beside them (D-234): this many clouds fewer in each of their waves.
 */
const LEANER: Readonly<Record<string, number>> = { 'u6-1': 3, 'u6-4': 3 };

function generated(unit: number, index: number): Row {
  const sky = unit - 1;
  const g = sky * 8 + index - 1;
  const def = SKIES[sky]!;
  const h: HasRng = { rng: hashString(`paznicii-${unit}-${index}`) };
  const [a, b] = [def.clouds[0]!, def.clouds[1]!];
  const fresh = index === 1 || index === 2 ? [a] : index === 3 ? [b] : [a, b];
  const wind = (): number => (rand(h) < 0.5 ? -1 : 1);
  const waves: WaveSpec[] = [];
  if (index === 8) {
    waves.push(skyWave(h, sky, g, [a]), skyWave(h, sky, g, [b], { gifts: ['beam', 'shield'] }), skyWave(h, sky, g, [a, b]), bossWave(sky));
    return { title: BOSS_NAMES[sky]!, tip: bossTip(sky), waves };
  }
  const count = 6 + (g >= 72 ? 1 : 0) + (index === 7 && g >= 30 && g < 80 ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const mid = i === Math.floor(count / 2);
    if (index === 2 && mid) waves.push(twistWave('bonus', 10));
    else if (index === 4 && mid) waves.push(twistWave('meteor', 10 + Math.min(4, sky * 0.4)));
    else if (index === 6 && mid) waves.push(twistWave('gap', 11));
    else if (index === 7 && i === 2) waves.push(twistWave(sky % 2 ? 'meteor' : 'gap', 10));
    else if (index === 7 && i === count - 2) waves.push(twistWave('bonus', 9));
    else waves.push(skyWave(h, sky, g, fresh, index === 5 && i % 2 === 1 ? { wind: wind() } : index === 7 && i === 1 ? { wind: wind() } : {}, (i === count - 1 && g < 80 ? FINALE : 0) - (LEANER[`u${unit}-${index}`] ?? 0)));
  }
  // the first wave of a stage always brings a beam's gift, so the rocket grows from the start
  if (waves[0]!.type === 'form' && !waves[0]!.gifts.includes('beam')) waves[0]!.gifts.push('beam');
  const title = index === 1 ? CLOUD_NAMES[a] : index === 3 ? CLOUD_NAMES[b] : NAMES[index - 1]!;
  const tip = index === 1 ? CLOUD_TIPS[a] : index === 3 ? CLOUD_TIPS[b] : TIPS[index - 1];
  return { title, waves, ...(tip ? { tip } : {}) } as Row;
}

/** A boss's tip: what it does, in the order of its first phase. */
const MOVE_TIPS = {
  rain: { ro: 'lasă grindina să cadă pe dungile luminate', en: 'lets hail fall down the lit lanes' },
  fan: { ro: 'scutură evantaie de fulgi', en: 'shakes out fans of snowflakes' },
  bolts: { ro: 'trimite mici fulgere pe dungile luminate', en: 'sends little lightning down the lit lanes' },
  swoop: { ro: 'coboară în picaj pe drumul cu puncte', en: 'swoops along the dotted path' },
  call: { ro: 'își cheamă norișorii', en: 'calls its little clouds' },
  spiral: { ro: 'învârte o spirală de pietricele', en: 'spins a spiral of pebbles' },
  gust: { ro: 'suflă racheta într-o parte', en: 'blows the rocket sideways' },
  walls: { ro: 'trimite ziduri de nori cu o poartă', en: 'sends walls of cloud with a gap' },
  veil: { ro: 'se face ceață, apare în alt loc și lasă o perdea de fulgi cu o deschidere', en: 'turns to mist, comes back elsewhere and lets down a curtain of flakes with an opening' },
  puffs: { ro: 'suflă pufuri care se sparg în fulgi acolo unde vezi un cerc', en: 'blows puffballs that burst into flakes where you see a ring' },
  shelter: { ro: 'își deschide umbrela: grindina cade peste tot, numai în dreptul ei nu', en: 'opens an umbrella: it hails everywhere but in its shelter' },
  snore: { ro: 'sforăie două șiruri de pietricele care șerpuiesc: stai între ele', en: 'snores two winding rows of pebbles: stay between them' },
  glass: { ro: 'luminează dunga ta și pe cea din oglindă', en: 'lights your lane and its reflection' },
  icicles: { ro: 'lasă țurțurii să cadă pe rând, dintr-o parte în alta, în afară de doi', en: 'lets its icicles go one by one from side to side, all but two' },
  comb: { ro: 'aprinde dungile din două în două', en: 'lights every other lane, then the ones between' },
  stars: { ro: 'agață stele care sclipesc, apoi cad toate odată', en: 'hangs stars that twinkle, then all fall together' },
  comet: { ro: 'trece în goană ca o cometă și lasă fulgi în urmă', en: 'races across like a comet and leaves flakes behind' },
  hoops: { ro: 'trimite inele de pietricele, deschise la mijloc: treci prin ele', en: 'sends rings of pebbles, open in the middle: fly through them' },
  parade: { ro: 'își trimite străjerii în picaj, unul câte unul', en: 'sends its guards swooping one by one' },
} as const;
function bossTip(sky: number): Text {
  const moves = BOSSES[sky]!.phases[0]!;
  const list = (loc: 'ro' | 'en') => moves.map((m) => MOVE_TIPS[m][loc]).join(loc === 'ro' ? ' și ' : ' and ');
  return {
    ro: `${BOSS_NAMES[sky]!.ro} ${list('ro')}. Ferește-te, apoi gâdilă norul cât râde!`,
    en: `${BOSS_NAMES[sky]!.en} ${list('en')}. Keep clear, then tickle while it laughs!`,
  };
}

function stage(unit: number, index: number): LevelDef {
  const sky = unit - 1;
  const g = sky * 8 + index - 1;
  const row = unit === 1 ? FIRST[index - 1]! : generated(unit, index);
  const num = stageNumbers(g);
  const clouds: CloudKind[] = [];
  for (const w of row.waves) for (const k of w.kinds) if (k !== 'boss' && !clouds.includes(k)) clouds.push(k);
  return {
    id: `u${unit}-${index}`, unit, index, ...(index === 8 ? { boss: true } : {}),
    title: row.title, ...(row.tip ? { tip: row.tip } : {}),
    sky, waves: row.waves, hp: num.hp, pace: num.pace,
    // the fan of sparks waits for the stage that teaches it
    beams: unit === 1 && index < 7 ? ['sun'] : beamsOfSky(sky),
    par: parScore(row.waves, PAR_K[sky]![index - 1]! / 100), clouds,
  };
}

export const LEVELS: readonly LevelDef[] = Array.from({ length: UNIT_COUNT * 8 }, (_, i) => stage(Math.floor(i / 8) + 1, (i % 8) + 1));

const BY_ID = new Map(LEVELS.map((l) => [l.id, l] as const));
export const levelById = (id: string): LevelDef | undefined => BY_ID.get(id);
/** A stage's number along the path, from 1 (0: not a stage). */
export const stageNumber = (id: string): number => LEVELS.findIndex((l) => l.id === id) + 1;
