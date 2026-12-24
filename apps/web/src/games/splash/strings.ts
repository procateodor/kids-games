import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale } from '../kit/types';
import type { Difficulty, PickKind } from './engine/types';

/**
 * Splash Trail's own words for the play screen, Romanian first, English second, on top of the words every game shares
 * (kit/strings.ts, D-143). The names of the Mudlings, the skills, the gear and the places are with the data
 * (engine/names.ts); the camp's words load with the camp (camp/strings.ts). What is called out over the board is one
 * to three words; the whole sentence goes to the screen reader's line.
 */
export interface SplashStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (rooms: number) => string;
  goalBoss: (name: string) => string;
  goalShort: string;
  starShine: (n: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  shine: string;
  room: (n: number) => string;
  pill: { skills: (n: number) => string; tank: string; bubble: string };
  /** The choice of a skill: its heading, what a card's tier is called, and a skill's level. */
  choice: { title: string; hint: string; tier: readonly [string, string, string]; level: (n: number) => string };
  /** Called out over the board: short. */
  call: { gifts: string; gate: string; lastShine: string; eased: string; courier: string; second: string; bossGone: string; pick: Record<Exclude<PickKind, 'coin'>, string> };
  /** Said to a screen reader: whole sentences. */
  say: {
    gifts: string; room: (n: number, of: number, left: number) => string; gate: (wide: boolean) => string; skill: (name: string, level: number) => string; offer: (names: string) => string;
    boss: (name: string) => string; phase: (name: string) => string; bossGone: (name: string) => string; splat: (left: number) => string; saved: string;
    eased: string; courier: string; second: string; heal: (left: number) => string; pick: Record<Exclude<PickKind, 'coin'>, string>;
  };
  /** A lost trail: `help` says how the next try begins gentler (the path only). */
  lost: { title: string; hint: string; help: string };
  intro: { hero: string; wears: string; met: string; camp: string; campAbout: string; drops: (n: number) => string };
  gave: (drops: number) => string;
  stats: ShellStrings['stats'] & { drops: string };
  boardLabel: (p: { room: number; rooms: number; left: number; shine: number; max: number; clear: boolean; wide: boolean; boss: string; skills: number; score: number; paused: boolean; choosing: boolean }) => string;
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, SplashStrings> = {
  ro: {
    ...shell.ro,
    game: 'Poteca Stropilor',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Noroieți domoli și două străluciri în plus. Cameră după cameră, cât poți de departe.' },
      classic: { name: 'Clasic', about: 'Poteca lungă: o abilitate la fiecare a doua cameră și un Noroieț mare la fiecare a zecea.' },
      turbo: { name: 'Turbo', about: 'Noroieți iuți și mulți chiar de la început. Pentru stropitori cu experiență.' },
    },
    goal: (n) => `Spală Noroieții din ${roCount(n, 'cameră', 'camere')}.`,
    goalBoss: (name) => `În ultima cameră te așteaptă ${name}.`,
    goalShort: 'Camere',
    starShine: (n) => `Pierde cel mult ${roCount(n, 'strălucire', 'străluciri')}`,
    controlsKeys: 'Săgețile (sau W, A, S, D) ori mouse-ul ținut apăsat te duc prin cameră. Când stai pe loc, stropitoarea pornește singură. Abilitățile se aleg cu 1, 2, 3 sau cu Tab și Enter. P pune pauză.',
    controlsTouch: 'Ține degetul oriunde pe ecran și trage: eroul merge încotro tragi. Ridică degetul și stă pe loc: atunci stropește singur.',
    shine: 'străluciri',
    room: (n) => `Camera ${n}`,
    pill: { skills: (n) => `Abilități ${n}`, tank: 'Rezervor mare', bubble: 'Balon' },
    choice: {
      title: 'Alege o abilitate', hint: 'Rămâne cu tine până la capătul potecii.', tier: ['Obișnuită', 'Rară', 'Specială'], level: (n) => `nivelul ${n}`,
    },
    call: {
      // (twelve letters at most: on a phone held on its side the bar leaves a callout no more than that)
      gifts: 'Alege unul!', gate: 'La poartă!', lastShine: 'Ai grijă!', eased: 'Mai încet', courier: 'Un balon!', second: 'Încă o dată!', bossGone: 'Curat lună!',
      pick: { heart: 'O inimă!', tank: 'Rezervor!', bubble: 'Un balon!' },
    },
    say: {
      gifts: 'Aici sunt două daruri: un rezervor mare și un balon de săpun. Alege unul: celălalt pleacă.',
      room: (n, of, left) => `${of ? `Camera ${n} din ${of}` : `Camera ${n}`}. ${left === 1 ? 'Te așteaptă un Noroieț' : `Te așteaptă ${roCount(left, 'Noroieț', 'Noroieți')}`}.`,
      gate: (wide) => `Camera e curată. Poarta ${wide ? 'din dreapta' : 'de sus'} s-a deschis.`,
      skill: (name, level) => (level > 1 ? `Abilitatea ${name} a crescut la nivelul ${level}.` : `Abilitate nouă: ${name}.`),
      offer: (names) => `Alege o abilitate: ${names}.`,
      boss: (name) => `Vine ${name}. Privește cercurile și liniile, apoi stropește când se odihnește.`,
      phase: (name) => `${name} a pierdut o treime din noroi și se grăbește.`,
      bossGone: (name) => `${name} e curat lună și pleacă chicotind.`,
      splat: (left) => (left === 1 ? 'Te-a atins noroiul. Ți-a rămas o singură strălucire.' : `Te-a atins noroiul. Ți-au rămas ${roCount(left, 'strălucire', 'străluciri')}.`),
      saved: 'Balonul de săpun a oprit noroiul.',
      eased: 'Noroieții o iau mai încet, ca să-i poți urmări.',
      courier: 'Un strop curat îți aduce un balon de săpun. Mergi peste el.',
      second: 'O clătire rapidă: mai ai o șansă, cu două străluciri.',
      heal: (left) => `Ai primit înapoi o strălucire. Ai ${left}.`,
      pick: { heart: 'O inimă: o strălucire înapoi.', tank: 'Rezervor mare: pentru o vreme speli dublu.', bubble: 'Un balon de săpun: oprește o pată de noroi.' },
    },
    lost: { title: 'La baie!', hint: 'Cercurile și liniile roșii arată unde ajunge noroiul: ieși din ele, apoi stai ca să stropești.', help: 'Data viitoare pornești cu un balon de săpun și mai multă apă, iar Noroieții merg mai încet.' },
    intro: { hero: 'Eroul', wears: 'Poartă', met: 'Noroieții de aici', camp: 'Tabăra', campAbout: 'Eroi, echipament, talente și prăvălia', drops: (n) => roCount(n, 'strop', 'stropi') },
    gave: (n) => `Ai adus în tabără ${roCount(n, 'strop', 'stropi')}.`,
    stats: { ...shell.ro.stats, drops: 'Stropi' },
    boardLabel: ({ room, rooms, left, shine, max, clear, wide, boss, skills, score, paused, choosing }) =>
      `${paused ? 'Pauză. ' : ''}${choosing ? 'Alegi o abilitate. ' : ''}Camera jocului, văzută de sus. ${rooms ? `Camera ${room} din ${rooms}` : `Camera ${room}`}: ${clear ? `curată, poarta ${wide ? 'din dreapta' : 'de sus'} e deschisă` : boss ? `${boss} și ${left === 1 ? 'nimeni altcineva' : `încă ${roCount(left - 1, 'Noroieț', 'Noroieți')}`}` : left === 1 ? 'a rămas un Noroieț' : `au rămas ${roCount(left, 'Noroieț', 'Noroieți')}`}. ${shine} din ${roCount(max, 'strălucire', 'străluciri')}. ${roCount(skills, 'abilitate', 'abilități')}. ${roCount(score, 'punct', 'puncte')}.`,
  },
  en: {
    ...shell.en,
    game: 'Splash Trail',
    difficulty: {
      calm: { name: 'Calm', about: 'Gentle Mudlings and two more shine. Room after room, as far as you can.' },
      classic: { name: 'Classic', about: 'The long trail: a skill every second room and a big Mudling every tenth.' },
      turbo: { name: 'Turbo', about: 'Quick Mudlings, and many, right from the start. For seasoned sprayers.' },
    },
    goal: (n) => `Wash the Mudlings of ${enCount(n, 'room', 'rooms')}.`,
    goalBoss: (name) => `${name} waits in the last room.`,
    goalShort: 'Rooms',
    starShine: (n) => `Lose at most ${n} shine`,
    controlsKeys: 'The arrow keys (or W, A, S, D) or a held mouse button walk you through the room. Stand still and the sprayer starts by itself. Choose skills with 1, 2, 3 or with Tab and Enter. P pauses.',
    controlsTouch: 'Hold a finger anywhere on the screen and drag: the hero walks the way you drag. Lift the finger and it stands still: then it sprays by itself.',
    shine: 'shine',
    room: (n) => `Room ${n}`,
    pill: { skills: (n) => `Skills ${n}`, tank: 'Big tank', bubble: 'Bubble' },
    choice: {
      title: 'Choose a skill', hint: 'It stays with you to the end of the trail.', tier: ['Common', 'Rare', 'Special'], level: (n) => `level ${n}`,
    },
    call: {
      gifts: 'Pick one!', gate: 'Gate open!', lastShine: 'Last shine!', eased: 'Slower now', courier: 'A bubble!', second: 'One more go!', bossGone: 'All clean!',
      pick: { heart: 'A heart!', tank: 'Big tank!', bubble: 'A bubble!' },
    },
    say: {
      gifts: 'Two gifts lie here: a big tank and a soap bubble. Choose one: the other goes away.',
      room: (n, of, left) => `${of ? `Room ${n} of ${of}` : `Room ${n}`}. ${left === 1 ? 'One Mudling waits' : `${enCount(left, 'Mudling', 'Mudlings')} wait`}.`,
      gate: (wide) => `The room is clean. The gate ${wide ? 'on the right' : 'at the top'} has opened.`,
      skill: (name, level) => (level > 1 ? `The skill ${name} grew to level ${level}.` : `New skill: ${name}.`),
      offer: (names) => `Choose a skill: ${names}.`,
      boss: (name) => `${name} is coming. Watch the rings and the lines, then spray while it rests.`,
      phase: (name) => `${name} has lost a third of its mud and hurries up.`,
      bossGone: (name) => `${name} is squeaky clean and leaves giggling.`,
      splat: (left) => (left === 1 ? 'Mud got you. You have one shine left.' : `Mud got you. You have ${left} shine left.`),
      saved: 'The soap bubble took the mud.',
      eased: 'The Mudlings slow down, so you can follow them.',
      courier: 'A clean sprite brings you a soap bubble. Walk over it.',
      second: 'A quick rinse: one more go, with two shine.',
      heal: (left) => `You got one shine back. You have ${left}.`,
      pick: { heart: 'A heart: one shine back.', tank: 'Big tank: for a while you wash double.', bubble: 'A soap bubble: it takes one splat of mud.' },
    },
    lost: { title: 'Bath time!', hint: 'Red rings and lines show where the mud will land: step out of them, then stand to spray.', help: 'Next time you start with a soap bubble and more water, and the Mudlings go slower.' },
    intro: { hero: 'Hero', wears: 'Wears', met: 'The Mudlings here', camp: 'Camp', campAbout: 'Heroes, gear, talents and the shop', drops: (n) => enCount(n, 'drop', 'drops') },
    gave: (n) => `You brought ${enCount(n, 'drop', 'drops')} to the camp.`,
    stats: { ...shell.en.stats, drops: 'Drops' },
    boardLabel: ({ room, rooms, left, shine, max, clear, wide, boss, skills, score, paused, choosing }) =>
      `${paused ? 'Paused. ' : ''}${choosing ? 'Choosing a skill. ' : ''}The game's room, seen from above. ${rooms ? `Room ${room} of ${rooms}` : `Room ${room}`}: ${clear ? `clean, the gate ${wide ? 'on the right' : 'at the top'} is open` : boss ? `${boss} and ${left === 1 ? 'nobody else' : `${enCount(left - 1, 'more Mudling', 'more Mudlings')}`}` : left === 1 ? 'one Mudling left' : `${enCount(left, 'Mudling', 'Mudlings')} left`}. ${shine} of ${max} shine. ${enCount(skills, 'skill', 'skills')}. ${enCount(score, 'point', 'points')}.`,
  },
};
