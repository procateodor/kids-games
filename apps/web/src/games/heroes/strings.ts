import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale } from '../kit/types';
import type { Difficulty, LostCause, SpecialKind } from './engine/types';

/**
 * The play screen's own words for Heroes of the Meadow (D-197), Romanian first, English second, on top of the words
 * every game shares (kit/strings.ts). The names of the heroes, the Grumps and the lands are with the data
 * (engine/names.ts); the camp's words load with the camp (camp/strings.ts). What is called out beside the bar is one to
 * three words; the whole sentence goes to the screen reader's line.
 */
export interface HeroesStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (n: number) => string;
  goalBoss: (name: string) => string;
  goalBadge: (hero: string) => string;
  goalJoins: (hero: string) => string;
  goalShort: string;
  starAllUp: string;
  controlsKeys: string;
  controlsTouch: string;
  floor: (n: number) => string;
  columns: readonly [string, string, string];
  rows: readonly [string, string, string];
  place: {
    title: string; hint: string; picked: (name: string) => string; best: string; go: string; bench: string; grid: string; empty: string; take: string;
    cell: (column: string, row: string, who: string) => string; /** What a hero's key says after its name and role (which are its own words). */
    chip: (family: string, on: boolean) => string;
    count: (n: number) => string; full: string; none: string;
  };
  match: {
    portraits: string; portrait: (name: string, special: string, spark: number, state: 'ready' | 'filling' | 'resting' | 'dazed') => string;
    auto: string; autoOn: string; autoOff: string; speed: string; speedOf: (n: number) => string; ready: string; resting: string;
  };
  wheel: { title: string; line: string; cheers: (a: string, b: string) => string };
  bonus: { trio: string; full: string; rainbow: string };
  /** Called out beside the bar: short. */
  call: { ready: string; rest: (name: string) => string; up: (name: string) => string; tell: string; hush: string; mirror: string; floor: (n: number) => string; breather: string; go: string };
  /** Said to a screen reader: whole sentences. */
  say: {
    placed: (name: string, column: string, row: string) => string; removed: (name: string) => string; best: (names: string) => string; go: (n: number) => string;
    ready: (name: string, special: string, key: number) => string; special: (name: string, special: string) => string; rest: (name: string) => string; up: (name: string) => string;
    tell: (boss: string) => string; pattern: (boss: string) => string; hush: (boss: string) => string; mirror: (kind: SpecialKind) => string; gone: (name: string, left: number) => string;
    floor: (n: number, rest: boolean) => string; auto: (on: boolean) => string; speed: (n: number) => string; won: string;
  };
  lost: { title: string; hint: Record<LostCause, string> };
  intro: {
    rivals: string; team: string; power: string; recommended: string; weak: string; camp: string; campAbout: string; coins: (n: number) => string; tower: string;
  };
  gave: { coins: (n: number) => string; badge: (hero: string, n: number) => string; joined: (hero: string) => string; choice: string; sparks: (n: number) => string };
  stats: ShellStrings['stats'] & { coins: string };
  boardLabel: (p: {
    stage: 'place' | 'match'; heroes: ReadonlyArray<{ name: string; column: string; row: string; pep: number; spark: number; resting: boolean }>;
    rivals: ReadonlyArray<{ name: string; row: string; sulk: number }>; ready: readonly string[]; clock: number; floor: number; auto: boolean; paused: boolean;
  }) => string;
}

const shell = SHELL_STRINGS;
const list = (names: readonly string[], and: string): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}`);

export const STRINGS: Record<Locale, HeroesStrings> = {
  ro: {
    ...shell.ro,
    game: 'Eroii Poienii',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Turnul norilor, pe îndelete: etaje blânde și un popas bun la fiecare al cincilea.' },
      classic: { name: 'Clasic', about: 'Turnul norilor: fiecare etaj e mai puternic, iar voia bună rămâne cum era. Popas la fiecare al cincilea etaj.' },
      turbo: { name: 'Turbo', about: 'Etaje tari de la început și popasuri scurte. Pentru echipe care își cunosc scânteile.' },
    },
    goal: (n) => `Înveselește ${n === 1 ? 'Mofturosul' : `cei ${n} Mofturoși`}.`,
    goalBoss: (name) => `Înveselește-l pe ${name}.`,
    goalBadge: (hero) => `Prima victorie: o insignă pentru ${hero}. Trei stele: încă una.`,
    goalJoins: (hero) => `După victorie, ${hero} vine în echipă.`,
    goalShort: 'Mofturoși',
    starAllUp: 'Nimeni nu se odihnește la sfârșit',
    controlsKeys: 'Săgețile și Enter așază echipa (B: cea mai bună echipă). În meci, 1–5 sau Space aprind scânteile, A e auto, S e viteza.',
    controlsTouch: 'Trage eroii pe grilă sau atinge eroul, apoi locul. În meci, atinge portretul care strălucește.',
    floor: (n) => `Etajul ${n}`,
    columns: ['în spate', 'la mijloc', 'în față'],
    rows: ['sus', 'la mijloc', 'jos'],
    place: {
      title: 'Așază echipa', hint: 'Trage un erou pe grilă sau atinge-l, apoi atinge locul.', picked: (name) => `${name}: alege un loc.`, best: 'Cea mai bună echipă', go: 'Hai!',
      bench: 'Eroii tăi', grid: 'Grila echipei: în stânga e spatele, în dreapta e fața', empty: 'liber', take: 'Ia de pe grilă',
      cell: (column, row, who) => `${column}, ${row}: ${who}`,
      chip: (family, on) => `familia ${family}${on ? ', pe grilă' : ''}`,
      count: (n) => `${n} din 5`, full: 'Echipa e plină: cinci eroi. Atinge un erou de pe grilă ca să-l schimbi.', none: 'Pune măcar un erou pe grilă.',
    },
    match: {
      portraits: 'Scânteile echipei',
      portrait: (name, special, spark, state) => `${name}, ${special}: ${state === 'ready' ? 'scânteia e gata' : state === 'resting' ? 'se odihnește' : state === 'dazed' ? 'e zăpăcit' : `scânteie ${spark}%`}`,
      auto: 'Auto', autoOn: 'Auto pornit: scânteile pornesc singure', autoOff: 'Auto oprit: tu aprinzi scânteile', speed: 'Viteză', speedOf: (n) => `Viteză ×${n}`,
      ready: 'Gata!', resting: 'Odihnă',
    },
    wheel: {
      title: 'Roata familiilor', line: 'Fiecare familie o înveselește mai bine pe următoarea.', cheers: (a, b) => `${a} înveselește mai bine ${b}`,
    },
    bonus: { trio: 'Trei dintr-o familie: +12% voie bună', full: 'Cinci dintr-o familie: +20% voie bună, +12% veselie', rainbow: 'Câte unul din fiecare familie: +10% veselie și scântei' },
    call: {
      ready: 'Scânteie gata!', rest: (name) => `${name} se odihnește`, up: (name) => `${name} s-a ridicat`, tell: 'Se umflă!', hush: 'L-ai oprit!', mirror: 'Oglindă!',
      floor: (n) => `Etajul ${n}`, breather: 'Popas!', go: 'Hai!',
    },
    say: {
      placed: (name, column, row) => `${name} stă ${column}, ${row}.`,
      removed: (name) => `${name} a ieșit de pe grilă.`,
      best: (names) => `Cea mai bună echipă: ${names}.`,
      go: (n) => `Meciul începe cu ${roCount(n, 'erou', 'eroi')}. Se joacă singur: tu aprinzi scânteile.`,
      ready: (name, special, key) => `Scânteia lui ${name} e gata: ${special}. Tasta ${key}.`,
      special: (name, special) => `${name}: ${special}!`,
      rest: (name) => `${name} a rămas fără voie bună și se așază să se odihnească puțin.`,
      up: (name) => `${name} s-a odihnit și se ridică.`,
      tell: (boss) => `${boss} se umflă: urmează ceva mare.`,
      pattern: (boss) => `${boss} s-a bosumflat la toată echipa.`,
      hush: (boss) => `${boss} a fost zăpăcit la timp și a uitat ce voia să facă.`,
      mirror: (kind) => `O oglindă a copiat ${kind === 'cheer' ? 'veselia' : kind === 'restore' ? 'voia bună' : kind === 'shield' ? 'scutul' : 'șotia'}.`,
      gone: (name, left) => (left > 0 ? `${name} râde și pleacă dansând. Au mai rămas ${left}.` : `${name} râde și pleacă dansând.`),
      floor: (n, rest) => (rest ? `Etajul ${n} e gata. Popas: echipa își recapătă din voia bună.` : `Etajul ${n} e gata. Urmează etajul ${n + 1}.`),
      auto: (on) => (on ? 'Auto pornit: scânteile pornesc singure.' : 'Auto oprit: tu aprinzi scânteile.'),
      speed: (n) => `Viteză ×${n}.`,
      won: 'Toți Mofturoșii râd. Ai câștigat!',
    },
    lost: {
      title: 'Echipa se odihnește',
      hint: { rest: 'Toți eroii s-au așezat să se odihnească. Treci pe la tabără sau schimbă locurile și mai încearcă.', clock: 'S-a terminat timpul. O echipă mai puternică îi înveselește mai repede: treci pe la tabără.' },
    },
    intro: {
      rivals: 'Mofturoșii de aici', team: 'Echipa ta', power: 'Puterea echipei', recommended: 'recomandat', weak: 'Echipa e sub puterea recomandată: tabăra te ajută.',
      camp: 'Tabăra', campAbout: 'Echipa, echipamentul și magazinul', coins: (n) => roCount(n, 'bănuț', 'bănuți'), tower: 'Urci cu echipa ta, etaj după etaj. Voia bună rămâne de la un etaj la altul.',
    },
    gave: {
      coins: (n) => `+${roCount(n, 'bănuț', 'bănuți')}`, badge: (hero, n) => (n > 1 ? `${n} insigne pentru ${hero}` : `o insignă pentru ${hero}`), joined: (hero) => `${hero} vine în echipă!`,
      choice: 'Tabăra îți oferă un erou la alegere!', sparks: (n) => roCount(n, 'punct de talent', 'puncte de talent'),
    },
    stats: { ...shell.ro.stats, coins: 'Bănuți' },
    boardLabel: ({ stage, heroes, rivals, ready, clock, floor, auto, paused }) => {
      const team = heroes.map((h) => `${h.name} ${h.column}, ${h.row}${stage === 'match' ? (h.resting ? ', se odihnește' : `, voie bună ${h.pep}%, scânteie ${h.spark}%`) : ''}`).join('; ');
      const them = rivals.map((r) => `${r.name} ${r.row}${stage === 'match' ? `, bosumflare ${r.sulk}%` : ''}`).join('; ');
      const head = stage === 'place' ? 'Așezarea echipei.' : `Meci${floor ? `, etajul ${floor}` : ''}${paused ? ', în pauză' : ''}. Timp: ${roCount(clock, 'secundă', 'secunde')}.${auto ? ' Auto pornit.' : ''}`;
      return `${head} Echipa ta, în stânga: ${team || 'nimeni încă'}. Mofturoșii, în dreapta: ${them || 'niciunul'}.${ready.length ? ` Scântei gata: ${list(ready, 'și')}.` : ''}`;
    },
  },
  en: {
    ...shell.en,
    game: 'Heroes of the Meadow',
    difficulty: {
      calm: { name: 'Calm', about: 'The Cloud Tower, at an easy pace: gentle floors and a good rest on every fifth.' },
      classic: { name: 'Classic', about: 'The Cloud Tower: every floor is stronger and your pep stays as it was. A rest on every fifth floor.' },
      turbo: { name: 'Turbo', about: 'Strong floors from the start and short rests. For teams that know their specials.' },
    },
    goal: (n) => `Cheer up ${n === 1 ? 'the Grump' : `all ${n} Grumps`}.`,
    goalBoss: (name) => `Cheer up ${name}.`,
    goalBadge: (hero) => `First win: a badge for ${hero}. Three stars: one more.`,
    goalJoins: (hero) => `After a win, ${hero} joins the team.`,
    goalShort: 'Grumps',
    starAllUp: 'Nobody is resting at the end',
    controlsKeys: 'Arrows and Enter place the team (B: best team). In the match, 1–5 or Space release the specials, A is auto, S is the speed.',
    controlsTouch: 'Drag heroes onto the grid, or tap a hero and then a spot. In the match, tap the portrait that glows.',
    floor: (n) => `Floor ${n}`,
    columns: ['at the back', 'in the middle', 'in front'],
    rows: ['top row', 'middle row', 'bottom row'],
    place: {
      title: 'Place your team', hint: 'Drag a hero onto the grid, or tap one and then tap a spot.', picked: (name) => `${name}: choose a spot.`, best: 'Best team', go: 'Go!',
      bench: 'Your heroes', grid: 'The team grid: the back is on the left, the front on the right', empty: 'free', take: 'Take off the grid',
      cell: (column, row, who) => `${column}, ${row}: ${who}`,
      chip: (family, on) => `${family} family${on ? ', on the grid' : ''}`,
      count: (n) => `${n} of 5`, full: 'The team is full: five heroes. Tap a hero on the grid to swap.', none: 'Put at least one hero on the grid.',
    },
    match: {
      portraits: 'The team’s specials',
      portrait: (name, special, spark, state) => `${name}, ${special}: ${state === 'ready' ? 'the spark is ready' : state === 'resting' ? 'resting' : state === 'dazed' ? 'dazzled' : `spark ${spark}%`}`,
      auto: 'Auto', autoOn: 'Auto on: the specials go by themselves', autoOff: 'Auto off: you release the specials', speed: 'Speed', speedOf: (n) => `Speed ×${n}`,
      ready: 'Ready!', resting: 'Resting',
    },
    wheel: {
      title: 'The family wheel', line: 'Each family cheers the next one better.', cheers: (a, b) => `${a} cheers ${b} better`,
    },
    bonus: { trio: 'Three of one family: +12% pep', full: 'Five of one family: +20% pep, +12% cheer', rainbow: 'One of each family: +10% cheer and spark' },
    call: {
      ready: 'Spark ready!', rest: (name) => `${name} is resting`, up: (name) => `${name} is up`, tell: 'Puffing up!', hush: 'Stopped it!', mirror: 'Mirror!',
      floor: (n) => `Floor ${n}`, breather: 'A rest!', go: 'Go!',
    },
    say: {
      placed: (name, column, row) => `${name} stands ${column}, ${row}.`,
      removed: (name) => `${name} is off the grid.`,
      best: (names) => `Best team: ${names}.`,
      go: (n) => `The match begins with ${enCount(n, 'hero', 'heroes')}. It plays by itself: you release the specials.`,
      ready: (name, special, key) => `${name}’s spark is ready: ${special}. Key ${key}.`,
      special: (name, special) => `${name}: ${special}!`,
      rest: (name) => `${name} is out of pep and sits down to rest a little.`,
      up: (name) => `${name} has rested and gets up.`,
      tell: (boss) => `${boss} is puffing up: something big is coming.`,
      pattern: (boss) => `${boss} sulked at the whole team.`,
      hush: (boss) => `${boss} was dazzled in time and forgot what it meant to do.`,
      mirror: (kind) => `A mirror copied the ${kind === 'cheer' ? 'cheer' : kind === 'restore' ? 'pep' : kind === 'shield' ? 'shield' : 'trick'}.`,
      gone: (name, left) => (left > 0 ? `${name} laughs and dances off. ${left} left.` : `${name} laughs and dances off.`),
      floor: (n, rest) => (rest ? `Floor ${n} is done. A rest: the team gets some pep back.` : `Floor ${n} is done. Floor ${n + 1} is next.`),
      auto: (on) => (on ? 'Auto on: the specials go by themselves.' : 'Auto off: you release the specials.'),
      speed: (n) => `Speed ×${n}.`,
      won: 'All the Grumps are laughing. You won!',
    },
    lost: {
      title: 'The team is resting',
      hint: { rest: 'All the heroes sat down to rest. Visit the camp or change their places, and try again.', clock: 'Time is up. A stronger team cheers them up faster: visit the camp.' },
    },
    intro: {
      rivals: 'The Grumps here', team: 'Your team', power: 'Team power', recommended: 'recommended', weak: 'The team is under the recommended power: the camp can help.',
      camp: 'The camp', campAbout: 'Team, gear and shop', coins: (n) => enCount(n, 'coin', 'coins'), tower: 'You climb with your own team, floor after floor. Pep carries over from one floor to the next.',
    },
    gave: {
      coins: (n) => `+${enCount(n, 'coin', 'coins')}`, badge: (hero, n) => (n > 1 ? `${n} badges for ${hero}` : `a badge for ${hero}`), joined: (hero) => `${hero} joins the team!`,
      choice: 'The camp offers you a hero of your choice!', sparks: (n) => enCount(n, 'talent point', 'talent points'),
    },
    stats: { ...shell.en.stats, coins: 'Coins' },
    boardLabel: ({ stage, heroes, rivals, ready, clock, floor, auto, paused }) => {
      const team = heroes.map((h) => `${h.name} ${h.column}, ${h.row}${stage === 'match' ? (h.resting ? ', resting' : `, pep ${h.pep}%, spark ${h.spark}%`) : ''}`).join('; ');
      const them = rivals.map((r) => `${r.name} ${r.row}${stage === 'match' ? `, sulk ${r.sulk}%` : ''}`).join('; ');
      const head = stage === 'place' ? 'Placing the team.' : `Match${floor ? `, floor ${floor}` : ''}${paused ? ', paused' : ''}. Time: ${enCount(clock, 'second', 'seconds')}.${auto ? ' Auto on.' : ''}`;
      return `${head} Your team, on the left: ${team || 'nobody yet'}. The Grumps, on the right: ${them || 'none'}.${ready.length ? ` Sparks ready: ${list(ready, 'and')}.` : ''}`;
    },
  },
};
