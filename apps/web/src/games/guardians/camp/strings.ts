import { enCount, roCount } from '../../kit/strings';
import type { Locale } from '../../kit/types';
import type { PartId, PilotId, RocketId } from '../engine/data';

/** The camp's words (D-200), Romanian first, English second. They load with the camp, not with the game. */
export interface CampStrings {
  tabs: { label: string; rocket: string; pilot: string; parts: string; map: string };
  drops: (n: number) => string;
  dropsAbout: string;
  inUse: string;
  choose: (name: string) => string;
  opensAt: (sky: number, stage: number) => string;
  rocket: Record<RocketId, string>;
  pilot: Record<PilotId, string>;
  paints: string;
  paintLocked: (stars: number) => string;
  part: Record<PartId, { name: string; about: string }>;
  tier: (n: number, of: number) => string;
  now: string;
  next: string;
  stat: {
    power: (n: number) => string; strength: (pct: number) => string; bubbles: (n: number) => string; magnet: (m: number) => string; speed: (pct: number) => string;
    flashes: (n: number) => string; need: (n: number) => string;
  };
  buy: (name: string, price: number) => string;
  price: (price: number) => string;
  missing: (n: number) => string;
  full: string;
  bought: (name: string, tier: number) => string;
  map: { stars: (n: number, of: number) => string; stages: (n: number, of: number) => string; clouds: string; boss: string; beams: string; opens: string; notYet: string; sky: (n: number) => string };
}

export const CAMP_STRINGS: Record<Locale, CampStrings> = {
  ro: {
    tabs: { label: 'Hangarul', rocket: 'Rachetă', pilot: 'Pilot', parts: 'Piese', map: 'Hartă' },
    drops: (n) => roCount(n, 'strop', 'stropi'),
    dropsAbout: 'Stropii de ploaie adunați în zbor sunt banii hangarului. Îi câștigi doar jucând.',
    inUse: 'În folosință',
    choose: (name) => `Alege ${name}`,
    opensAt: (sky, stage) => `Se deschide după cerul ${sky}, etapa ${stage}`,
    rocket: {
      scanteia: 'Prima rachetă: sprintenă și echilibrată.',
      bondar: 'Rotundă și rezistentă: două baloane-scut în plus, dar zboară mai domol.',
      randunica: 'Foarte iute și adună stropii de mai departe, dar are un balon-scut mai puțin.',
      sapunel: 'Pornește cu șuvoiul de baloane, care trece prin nori, și cu un nivel de putere în plus.',
    },
    pilot: {
      sori: 'Aduce de acasă o sclipire a soarelui în plus.',
      nori: 'Blând cu norii: când racheta e atinsă, raza nu își pierde puterea.',
      tup: 'Iute de picior: seria ține mai mult și fiecare nor dă cu o zecime mai multe puncte.',
      oac: 'Prinde tot: stropii vin de mai departe, iar cadourile cad mai încet.',
    },
    paints: 'Vopseaua rachetei',
    paintLocked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')}`,
    part: {
      nose: { name: 'Vârful', about: 'De aici pornește raza: cu un vârf mai bun pornești cu mai multă putere și gâdili mai bine.' },
      hull: { name: 'Carcasa', about: 'Câte baloane-scut are racheta la start.' },
      wings: { name: 'Aripile', about: 'De cât de departe vin stropii singuri la rachetă.' },
      engine: { name: 'Motorul', about: 'Cât de iute zboară racheta dintr-o parte în alta.' },
      lamp: { name: 'Lampa', about: 'Câte sclipiri ale soarelui ai la start și câți stropi îți trebuie pentru încă una.' },
    },
    tier: (n, of) => `Treapta ${n} din ${of}`,
    now: 'Acum',
    next: 'Treapta următoare',
    stat: {
      power: (n) => `putere ${n} la start`, strength: (pct) => `gâdilă cu ${pct}% mai bine`, bubbles: (n) => roCount(n, 'balon-scut', 'baloane-scut'),
      magnet: (m) => `stropii vin de la ${m.toLocaleString('ro')} pași`, speed: (pct) => `viteză ${pct}%`,
      flashes: (n) => roCount(n, 'sclipire', 'sclipiri'), need: (n) => `încă una la ${roCount(n, 'strop', 'stropi')}`,
    },
    buy: (name, price) => `Cumpără ${name}: ${roCount(price, 'strop', 'stropi')}`,
    price: (price) => roCount(price, 'strop', 'stropi'),
    missing: (n) => `Îți mai trebuie ${roCount(n, 'strop', 'stropi')}`,
    full: 'Treapta cea mai înaltă',
    bought: (name, tier) => `${name}: treapta ${tier}.`,
    map: {
      stars: (n, of) => `${n} din ${roCount(of, 'stea', 'stele')}`, stages: (n, of) => `${n} din ${roCount(of, 'etapă', 'etape')}`,
      clouds: 'Nori noi', boss: 'Norul cel mare', beams: 'Raze', opens: 'A deschis', notYet: 'Încă nu ai ajuns aici', sky: (n) => `Cerul ${n}`,
    },
  },
  en: {
    tabs: { label: 'The hangar', rocket: 'Rocket', pilot: 'Pilot', parts: 'Parts', map: 'Map' },
    drops: (n) => enCount(n, 'raindrop', 'raindrops'),
    dropsAbout: 'The raindrops gathered in flight are the hangar’s coins. They are only ever won by playing.',
    inUse: 'In use',
    choose: (name) => `Choose ${name}`,
    opensAt: (sky, stage) => `Opens after sky ${sky}, stage ${stage}`,
    rocket: {
      scanteia: 'The first rocket: nimble and even.',
      bondar: 'Round and sturdy: two more shield bubbles, but it flies more gently.',
      randunica: 'Very quick, and it gathers raindrops from further off, but it has one shield bubble fewer.',
      sapunel: 'It starts with the bubble stream, which passes through clouds, and one more power level.',
    },
    pilot: {
      sori: 'Brings one more sun flash from home.',
      nori: 'Kind to clouds: when the rocket is bumped, the beam keeps its power.',
      tup: 'Quick on his feet: a streak holds longer and every cloud gives a tenth more points.',
      oac: 'Catches everything: raindrops come from further off, and gifts fall more slowly.',
    },
    paints: 'The rocket’s paint',
    paintLocked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')}`,
    part: {
      nose: { name: 'The Nose', about: 'The beam starts here: a better nose starts with more power and tickles better.' },
      hull: { name: 'The Hull', about: 'How many shield bubbles the rocket starts with.' },
      wings: { name: 'The Wings', about: 'From how far raindrops come to the rocket by themselves.' },
      engine: { name: 'The Engine', about: 'How quickly the rocket flies from side to side.' },
      lamp: { name: 'The Lamp', about: 'How many sun flashes you start with, and how many raindrops one more takes.' },
    },
    tier: (n, of) => `Tier ${n} of ${of}`,
    now: 'Now',
    next: 'Next tier',
    stat: {
      power: (n) => `power ${n} at the start`, strength: (pct) => `tickles ${pct}% better`, bubbles: (n) => enCount(n, 'shield bubble', 'shield bubbles'),
      magnet: (m) => `raindrops come from ${m} steps away`, speed: (pct) => `speed ${pct}%`,
      flashes: (n) => enCount(n, 'sun flash', 'sun flashes'), need: (n) => `one more per ${enCount(n, 'raindrop', 'raindrops')}`,
    },
    buy: (name, price) => `Buy ${name}: ${enCount(price, 'raindrop', 'raindrops')}`,
    price: (price) => enCount(price, 'raindrop', 'raindrops'),
    missing: (n) => `${enCount(n, 'raindrop', 'raindrops')} more to go`,
    full: 'The highest tier',
    bought: (name, tier) => `${name}: tier ${tier}.`,
    map: {
      stars: (n, of) => `${n} of ${enCount(of, 'star', 'stars')}`, stages: (n, of) => `${n} of ${enCount(of, 'stage', 'stages')}`,
      clouds: 'New clouds', boss: 'The big cloud', beams: 'Beams', opens: 'Opened', notYet: 'You have not been here yet', sky: (n) => `Sky ${n}`,
    },
  },
};
