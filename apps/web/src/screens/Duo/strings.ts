import type { Locale } from '@poiana/shared';
import { enCount, roCount } from '@/games/kit/strings';
import { DUO_CARD } from './card';
import type { Praise, Side } from './match';

/** What a turn gathers in a game, for the sentence at the end. */
interface Thing { most(n: number): string; best(n: number): string; row?(n: number): string }

export interface DuoStrings {
  title: string;
  /** The tab's title and the page's own. */
  of(game: string): string;
  who: string;
  /** Read out for each half of the setup. */
  player: Record<Side, string>;
  friend: string;
  pace: string;
  help: string;
  helpAbout(lilies: number): string;
  ways: { label: string; together: string; togetherAbout: string; race: string; raceAbout: string };
  close: string;
  round(n: number, of: number): string;
  whoStarts: string;
  starts(name: string): string;
  turn(name: string): string;
  hold: string;
  press: string;
  /** The hand-over's key, read out. */
  begin(name: string): string;
  /** The cheering key, read out, and what the friend calls out by turns. */
  cheer(name: string): string;
  cheers: readonly string[];
  over: string;
  allFive: string;
  wellDone(name: string): string;
  /** On, past the last look at the pond. */
  on: string;
  lilies(n: number): string;
  liliesOf(n: number, of: number): string;
  score(name: string, n: number): string;
  bridge(n: number, of: number): string;
  headStart(name: string, n: number): string;
  /** Before the last round of a race: both go on a little. */
  wind: string;
  leave: { title: string; stay: string; go: string };
  /** Both at once, a half of the screen each. */
  both: {
    how: string; turns: string; side: string; face: string; ghosts: string;
    /** A half, read out. */
    half(name: string): string;
    ready: string; press: string; begin(name: string): string; waits(name: string): string; go: string;
    paused: string; resume: string; leave: string;
    /** What help does for one of two on the same course. */
    easier: string;
  };
  end: {
    first(name: string): string; both: string; bridge: string; bridgeHelped: string; helped(name: string, n: number): string;
    picnic: string; again: string; change: string; other: string;
    nextHeadStart(from: string, to: string, n: number): string; nextBridge(n: number, wider: boolean): string;
  };
  praise: { grew(from: number, to: number): string; cheers(n: number): string; full: string; played: string };
  things: Readonly<Record<string, Thing>>;
  /** The page that lists the games for two. */
  list: { lead: string; /** Where the screen has room for both at the same time, and the mark of the games that can. */ leadBoth: string; both: string; games: string; open(game: string): string; back: string };
}

/** One true thing about a player's match, in the words of the game they played. */
export function told(s: DuoStrings, game: string, praise: Praise): string {
  const thing = s.things[game];
  switch (praise.kind) {
    case 'row': return thing?.row?.(praise.n) ?? s.praise.played;
    case 'most': return thing?.most(praise.n) ?? s.praise.played;
    case 'best': return thing?.best(praise.n) ?? s.praise.played;
    case 'grew': return s.praise.grew(praise.from, praise.to);
    case 'cheers': return s.praise.cheers(praise.n);
    default: return s.praise[praise.kind];
  }
}

/*
 * A friend's name, or that of the child's own character, which is a creature with its article („Vulpița”, „Ursulețul”:
 * avatar/names.ts), in the forms a Romanian sentence asks for. A test goes through them all.
 */
/** Two foxes go by their whole names, and the second word goes along: „Vulpița Veselă”, „Vulpiței Vesele”. */
const whole = (first: (noun: string) => string, then: (word: string) => string = (word) => word) => (name: string) => {
  const [noun, word] = name.split(' ');
  return word ? `${first(noun!)} ${isShe(noun!) ? then(word) : word}` : first(noun!);
};
/** Whose, and to whom: „lui Țup”, „Ilincăi”, „Vulpiței”, „Pisicii”, „Ursulețului”. */
const OF: Readonly<Record<string, string>> = { Ilinca: 'Ilincăi', Lebăda: 'Lebedei' };
const HERS: Readonly<Record<string, string>> = { Iute: 'Iuți', Isteață: 'Istețe', Vitează: 'Viteze' };
export const of = whole((name) => OF[name] ?? (name.endsWith('ul') ? `${name}ui` : name.endsWith('ica') ? `${name.slice(0, -1)}ii` : name.endsWith('a') ? `${name.slice(0, -1)}ei` : `lui ${name}`), (word) => HERS[word] ?? (word.endsWith('ie') ? `${word.slice(0, -1)}i` : word.replace(/ă$/, 'e')));
/** Called out: „Bravo, Vulpiță!”, „Bravo, Ursuleț!”. */
const CALLED: Readonly<Record<string, string>> = { Ilinca: 'Ilinca', Leul: 'Leule' };
export const called = whole((name) => CALLED[name] ?? (name.endsWith('ul') ? name.slice(0, -2) : name.endsWith('a') ? `${name.slice(0, -1)}ă` : name));
export const isShe = (name: string) => /^\S*a( |$)/.test(name) || name === 'Mimi';

/** `m`: the thing is masculine in Romanian („cei mai mulți morcovi”). */
const ro = (one: string, many: string, row?: (n: number) => string, m = false): Thing => ({
  most: (n) => `${m ? 'Cei mai mulți' : 'Cele mai multe'} ${many} într-o tură: ${n}!`,
  best: (n) => `${roCount(n, one, many)} într-o singură tură!`,
  ...(row ? { row } : {}),
});
const en = (one: string, many: string, row?: (n: number) => string): Thing => ({
  most: (n) => `The most ${many} in one turn: ${n}!`,
  best: (n) => `${enCount(n, one, many)} in a single turn!`,
  ...(row ? { row } : {}),
});

const roLilies = (n: number) => roCount(n, 'nufăr', 'nuferi');
const enLilies = (n: number) => enCount(n, 'lily', 'lilies');

export const DUO_STRINGS: Readonly<Record<Locale, DuoStrings>> = {
  ro: {
    title: DUO_CARD.ro.title,
    of: (game) => `În doi · ${game}`,
    who: 'Cine joacă?',
    player: { left: 'Jucătorul din stânga', right: 'Jucătorul din dreapta' },
    friend: 'Alege-ți prietenul',
    pace: 'Cât de repede?',
    help: 'Cu ajutor',
    helpAbout: (n) => `O șansă în plus și ${roLilies(n)} de la început`,
    ways: { label: 'Cum jucați?', together: 'Împreună', togetherAbout: 'Faceți un pod', race: 'Întrecere', raceAbout: 'Cine ajunge mai departe?' },
    close: 'Înapoi la joc',
    round: (n, max) => `Runda ${n} din ${max}`,
    whoStarts: 'Cine începe?',
    starts: (name) => `Începe ${name}!`,
    turn: (name) => `Acum e rândul ${of(name)}!`,
    hold: 'Ține apăsat',
    press: 'Apasă',
    begin: (name) => `Începe tura ${of(name)}`,
    cheer: (name) => `${name} aplaudă`,
    cheers: ['Hai!', 'Bravo!', 'Ura!', 'Așa!'],
    over: 'Gata!',
    allFive: 'Toți cinci!',
    wellDone: (name) => `Bravo, ${called(name)}!`,
    on: 'Mai departe',
    lilies: roLilies,
    liliesOf: (n, max) => `${n} din ${roLilies(max)}`,
    score: (name, n) => `${name}: ${roLilies(n)}`,
    bridge: (n, max) => `Podul: ${n} din ${roLilies(max)}`,
    wind: 'Vă duce vântul!',
    headStart: (name, n) => `${name} pornește cu ${roLilies(n)} în față`,
    leave: { title: 'Vă opriți aici?', stay: 'Mai jucăm', go: 'Ieșim' },
    both: {
      how: 'Cum vă așezați?', turns: 'Pe rând', side: 'Alături', face: 'Față în față', ghosts: 'Se vede și celălalt',
      half: (name) => `Jumătatea ${of(name)}`,
      ready: 'Ești gata?', press: 'Apasă', begin: (name) => `${name} e gata`, waits: (name) => `Mai așteptăm: ${name}`, go: 'Începem!',
      paused: 'Pauză', resume: 'Continuați', leave: 'Ieșim', easier: 'Cu ajutor, nuferii se deschid mai ușor.',
    },
    end: {
      first: (name) => `${name} a ajuns ${isShe(name) ? 'prima' : 'primul'}!`,
      both: 'Ați ajuns deodată!',
      bridge: 'Ați făcut podul!',
      bridgeHelped: 'Podul e gata!',
      helped: (name, n) => (n === 1 ? `${name} a adus ultimul nufăr.` : `${name} a adus ultimii ${roLilies(n)}.`),
      picnic: 'Și acum, toți la picnic!',
      again: 'Încă o dată',
      change: 'Schimbați',
      other: 'Alt joc',
      nextHeadStart: (from, to, n) => `Data viitoare ${from} îi dă avans ${of(to)}: ${roLilies(n)}.`,
      nextBridge: (n, wider) => `Data viitoare podul e mai ${wider ? 'lung' : 'scurt'}: ${roLilies(n)}.`,
    },
    praise: {
      grew: (from, to) => `Tot mai bine: de la ${roLilies(from)} la ${to}!`,
      cheers: (n) => `Cele mai multe aplauze: ${n}!`,
      full: 'O tură cu toți cei cinci nuferi!',
      played: 'Bravo pentru toate cele trei ture!',
    },
    things: {
      sarpele: ro('măr', 'mere', (n) => `Cel mai lung șarpe: ${n}!`),
      autostrada: ro('morcov', 'morcovi', undefined, true),
      racheta: ro('licurici', 'licurici', undefined, true),
      dealuri: ro('ghindă', 'ghinde'),
      bolidul: ro('căpșună', 'căpșuni'),
      norisor: ro('picătură', 'picături'),
      goana: ro('fruct', 'fructe'),
      zidul: ro('cărămidă', 'cărămizi'),
      cartitele: ro('cârtiță', 'cârtițe', (n) => `Cel mai lung șir: ${roCount(n, 'cârtiță', 'cârtițe')}!`),
      culesul: ro('fruct', 'fructe'),
      perechile: ro('pereche', 'perechi', (n) => `Cel mai lung șir: ${roCount(n, 'pereche', 'perechi')} fără greșeală!`),
      livada: ro('fruct', 'fructe'),
      cosurile: ro('coș umplut', 'coșuri umplute'),
      peticele: ro('rând cules', 'rânduri culese'),
      turnul: ro('etaj', 'etaje', (n) => `Cel mai lung șir: ${roCount(n, 'scândură', 'scânduri')} la fix!`),
      bulele: ro('bulă', 'bule', (n) => `Cel mai lung șir: ${roCount(n, 'suflare', 'suflări')} la țintă!`),
      trosc: ro('bunătate', 'bunătăți', (n) => `Cel mai lung șir: ${n} din prima!`),
    },
    list: { lead: 'Unul joacă, celălalt îl încurajează, apoi faceți schimb. Alegeți un joc!', leadBoth: 'La cele cu semn puteți juca și amândoi deodată.', both: 'Amândoi deodată', games: 'Jocuri în doi', open: (game) => `${game}, în doi`, back: 'Toate jocurile' },
  },
  en: {
    title: DUO_CARD.en.title,
    of: (game) => `Two players · ${game}`,
    who: 'Who is playing?',
    player: { left: 'The player on the left', right: 'The player on the right' },
    friend: 'Pick your friend',
    pace: 'How fast?',
    help: 'With help',
    helpAbout: (n) => `An extra chance, and ${enLilies(n)} to start with`,
    ways: { label: 'How do you play?', together: 'Together', togetherAbout: 'Build one bridge', race: 'Race', raceAbout: 'Who gets farther?' },
    close: 'Back to the game',
    round: (n, max) => `Round ${n} of ${max}`,
    whoStarts: 'Who goes first?',
    starts: (name) => `${name} goes first!`,
    turn: (name) => `Now it is ${name}’s turn!`,
    hold: 'Press and hold',
    press: 'Press',
    begin: (name) => `Start ${name}’s turn`,
    cheer: (name) => `${name} claps`,
    cheers: ['Go!', 'Yes!', 'Hooray!', 'Wow!'],
    over: 'Done!',
    allFive: 'All five!',
    wellDone: (name) => `Well done, ${name}!`,
    on: 'Go on',
    lilies: enLilies,
    liliesOf: (n, max) => `${n} of ${enLilies(max)}`,
    score: (name, n) => `${name}: ${enLilies(n)}`,
    bridge: (n, max) => `The bridge: ${n} of ${enLilies(max)}`,
    wind: 'Here comes the wind!',
    headStart: (name, n) => `${name} starts ${enLilies(n)} ahead`,
    leave: { title: 'Stop here?', stay: 'Keep playing', go: 'Leave' },
    both: {
      how: 'How do you sit?', turns: 'Taking turns', side: 'Side by side', face: 'Face to face', ghosts: 'See each other play',
      half: (name) => `${name}’s half`,
      ready: 'Ready?', press: 'Press', begin: (name) => `${name} is ready`, waits: (name) => `Waiting for ${name}`, go: 'Here we go!',
      paused: 'Paused', resume: 'Go on', leave: 'Leave', easier: 'With help, the lilies open more easily.',
    },
    end: {
      first: (name) => `${name} got there first!`,
      both: 'You got there together!',
      bridge: 'You built the bridge!',
      bridgeHelped: 'The bridge is ready!',
      helped: (name, n) => (n === 1 ? `${name} brought the last lily.` : `${name} brought the last ${enLilies(n)}.`),
      picnic: 'And now, a picnic for everyone!',
      again: 'Play again',
      change: 'Change',
      other: 'Another game',
      nextHeadStart: (from, to, n) => `Next time ${from} gives ${to} a head start: ${enLilies(n)}.`,
      nextBridge: (n, wider) => `Next time the bridge is ${wider ? 'longer' : 'shorter'}: ${enLilies(n)}.`,
    },
    praise: {
      grew: (from, to) => `Better and better: from ${enLilies(from)} to ${to}!`,
      cheers: (n) => `The most claps: ${n}!`,
      full: 'A turn with all five lilies!',
      played: 'Well done for all three turns!',
    },
    things: {
      sarpele: en('apple', 'apples', (n) => `The longest snake: ${n}!`),
      autostrada: en('carrot', 'carrots'),
      racheta: en('firefly', 'fireflies'),
      dealuri: en('acorn', 'acorns'),
      bolidul: en('strawberry', 'strawberries'),
      norisor: en('raindrop', 'raindrops'),
      goana: en('treat', 'treats'),
      zidul: en('brick', 'bricks'),
      cartitele: en('mole', 'moles', (n) => `The longest row: ${enCount(n, 'mole', 'moles')}!`),
      culesul: en('fruit', 'fruits'),
      perechile: en('pair', 'pairs', (n) => `The longest row: ${enCount(n, 'pair', 'pairs')} with no mistake!`),
      livada: en('fruit', 'fruits'),
      cosurile: en('full basket', 'full baskets'),
      peticele: en('row picked', 'rows picked'),
      turnul: en('floor', 'floors', (n) => `The longest row: ${enCount(n, 'plank', 'planks')} spot on!`),
      bulele: en('bubble', 'bubbles', (n) => `The longest row: ${enCount(n, 'shot', 'shots')} on target!`),
      trosc: en('treat', 'treats', (n) => `The longest row: ${n} at the first go!`),
    },
    list: { lead: 'One plays, the other cheers, then you swap. Pick a game!', leadBoth: 'In the marked ones you can both play at the same time.', both: 'Both at once', games: 'Games for two', open: (game) => `${game}, for two`, back: 'All games' },
  },
};
