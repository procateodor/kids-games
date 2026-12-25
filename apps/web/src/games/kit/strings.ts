import type { Look } from './looks';
import type { BoostKind, Locale } from './types';

/**
 * The words every game says the same way (D-143): the bar over the board, the pause menu, the countdown, the start and
 * the result panels. Romanian first, English second; a game's own strings extend these with what only it says. Plain
 * data and small functions; Romanian counts follow the „20 de mere” rule.
 */

/** „1 măr”, „2 mere”, „20 de mere”. */
export function roCount(n: number, one: string, many: string): string {
  if (n === 1) return `1 ${one}`;
  const r = n % 100;
  return n === 0 || (r >= 1 && r <= 19) ? `${n} ${many}` : `${n} de ${many}`;
}
export const enCount = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A look as a thing to win, within a sentence: „găleata albastră”. */
export const prizeName = (l: Look, locale: Locale): string => l.prize?.[locale] ?? l.name[locale].toLocaleLowerCase(locale);

/**
 * What the read-aloud games count that is not masculine: one of it, many of it. A Romanian voice says a bare number in
 * the masculine („doi pete”, „unu rundă”), so these are told the number's own form; friends and steps, which are
 * masculine, are right as they are. The fruit and animals of the quiz have their own list (quiz/questions/words.ts).
 */
const HERS = [['pată', 'pete'], ['secundă', 'secunde'], ['rundă', 'runde'], ['bucățică', 'bucățele'], ['stea', 'stele'], ['întrebare', 'întrebări'], ['greșeală', 'greșeli'], ['încercare', 'încercări']] as const;
const ITS = [['lucru', 'lucruri'], ['loc', 'locuri'], ['punct', 'puncte'], ['răspuns', 'răspunsuri']] as const;
const HER = new Set<string>(HERS.flat());
const COUNTED = new RegExp(`(?<![\\d.,:+-])(\\d+)( de)? (${[...HERS, ...ITS].flat().sort((a, b) => b.length - a.length).join('|')})(?!\\p{L})`, 'gu');

/** A Romanian line with its counts as they are said: „2 pete” is „două pete”, „12 lucruri” „douăsprezece lucruri”, „22 de pete” „20 și două de pete”. */
export const roSpoken = (line: string): string => line.replace(COUNTED, (all, digits: string, de: string | undefined, what: string) => {
  const n = Number(digits);
  const last = n % 100;
  const her = HER.has(what);
  const said = n === 1 ? (her ? 'o' : 'un') : last === 2 ? 'două' : last === 12 ? 'douăsprezece'
    : last > 20 && last % 10 === 2 ? `${last - 2} și două` : last > 20 && last % 10 === 1 && her ? `${last - 1} și una` : null;
  return said === null ? all : `${n > 100 ? `${n - last} ` : ''}${said}${de ?? ''} ${what}`;
});

export interface ShellStrings {
  modes: Record<'adventure' | 'endless', string>;
  unit: (n: number) => string;
  level: (n: number) => string;
  boss: string;
  timeLimit: (sec: number) => string;
  starsTitle: string;
  /** The stars won, read out. */
  starsOf(n: number): string;
  /** Before the rule of a star missed, on the card of a level won: for a screen reader, as the empty star is for the eye. */
  starToWin: string;
  /** The looks of a game (kit/looks.tsx): how far one is, what a won level brought, every one won. */
  newLook: { left(n: number, look: Look): string; got(look: Look): string; all: string; fresh: string; opens(stars: number): string };
  /** A star's rule on that card, where the run was given more moves (what it spared is then not its own): the rule and what it leaves out. */
  starUnhelped: (rule: string) => string;
  starFinish: string;
  starTime: (sec: number) => string;
  start: string;
  /** „Vrei sunet?” on a device's first starts (D-217), and what stands there once it is answered. */
  sound: { ask: string; turnOn: string; notNow: string; yes: string; no: string };
  go: string;
  /** The best score in a line; `n` may come shortened for the eye (`formatCount`), the whole number for a screen reader. */
  best: (n: number | string) => string;
  hud: {
    score: string;
    timeLeft: string;
    pause: string;
    exit: string;
    hearts: (n: number) => string;
    soundOn: string;
    soundOff: string;
    progress: string;
  };
  dpad: { label: string; up: string; down: string; left: string; right: string };
  paused: string;
  pausedHint: string;
  resume: string;
  restart: string;
  exit: string;
  retry: string;
  /** In its place when the level took the last heart: the next screen offers another way to play. */
  goOn: string;
  next: string;
  playAgain: string;
  /** The key to the calm pace, after a very short run at another (D-233). */
  calmer: string;
  backToMap: string;
  won: string;
  /** An endless run that won a heart back, on its card. */
  heartWon: string;
  /** The hearts left after a level lost, read out beside their row. */
  heartsLeft: (n: number) => string;
  wonBoss: string;
  endlessOver: string;
  newBest: string;
  /** Endless: the run has come close to the best so far (said once, while it can still be passed). */
  nearBest: string;
  stats: { score: string; xp: string; time: string; best: string };
  announce: {
    progress: (score: number, goal: string | null) => string;
    countdown: (n: number) => string;
  };
  seconds: (n: number) => string;
  /** The shop of boosts on an endless start panel (D-174). */
  shop: {
    title: string;
    /** The balance, read out. */
    gems: (n: number) => string;
    /** A price, read out. */
    price: (n: number) => string;
    /** The second tap that buys. */
    confirm: string;
    ready: string;
    readyLong: string;
    /** The gems still missing for a boost. */
    short: (n: number) => string;
    /** Read out once bought. */
    bought: (name: string, left: number) => string;
    /** The callout as a boosted run starts. */
    boostsOn: (names: readonly string[]) => string;
    /** The callout when one more chance saves the run. */
    chanceUsed: string;
  };
  /** A level lost twice running begins with a little help (kit/help.ts, D-206): the callout as it starts, and the word of it on the panel before. */
  /** The key that says a friend's line again, where a voice can (kit/voice.tsx, D-207). */
  sayAgain: string;
  easier: {
    given: (n: number) => string;
    next: string;
    /** The start panel's line on a level that forgives some bumps (D-207). */
    start: (n: number) => string;
  };
  /** Each boost's name and what it does, as most games put it; a game says its own where it differs. */
  boost: Record<BoostKind, { name: string; about: string }>;
}

export const SHELL_STRINGS: Record<Locale, ShellStrings> = {
  ro: {
    modes: { adventure: 'Aventură', endless: 'Fără sfârșit' },
    unit: (n) => `Unitatea ${n}`,
    level: (n) => `Nivelul ${n}`,
    boss: 'Provocare',
    timeLimit: (sec) => {
      const min = Math.floor(sec / 60);
      const rest = sec % 60;
      const m = min === 1 ? 'un minut' : `${min} minute`;
      return `Ai ${min === 0 ? roCount(rest, 'secundă', 'secunde') : rest === 0 ? m : rest === 30 ? `${min === 1 ? 'un minut' : `${min} minute`} și jumătate` : `${m} și ${roCount(rest, 'secundă', 'secunde')}`}.`;
    },
    starsTitle: 'Stele',
    starsOf: (n) => `${n} din 3 stele`,
    starToWin: 'Stea de câștigat:',
    newLook: {
      left: (n, l) => `Încă ${n === 1 ? 'o stea' : roCount(n, 'stea', 'stele')} și primești ${prizeName(l, 'ro')}!`,
      got: (l) => `Ai primit ${prizeName(l, 'ro')}!`,
      all: 'Le ai pe toate! Alege ce îți place.',
      fresh: 'Nou',
      opens: (n) => `Se deschide la ${roCount(n, 'stea', 'stele')} câștigate în joc.`,
    },
    starUnhelped: (rule) => `${rule}, fără ajutor`,
    starFinish: 'Termină nivelul',
    starTime: (sec) => `Termină în cel mult ${roCount(sec, 'secundă', 'secunde')}`,
    start: 'Start',
    sound: { ask: 'Vrei sunet?', turnOn: 'Da', notNow: 'Nu acum', yes: 'Sunetul e pornit!', no: 'Bine, fără sunet. Îl pornești oricând de sus.' },
    go: 'Hai!',
    best: (n) => `Record: ${n}`,
    hud: {
      score: 'Scor',
      timeLeft: 'Timp rămas',
      pause: 'Pauză',
      exit: 'Ieși din joc',
      hearts: (n) => roCount(n, 'inimă', 'inimi'),
      soundOn: 'Pornește sunetul',
      soundOff: 'Oprește sunetul',
      progress: 'Progresul nivelului',
    },
    dpad: { label: 'Direcții', up: 'Sus', down: 'Jos', left: 'Stânga', right: 'Dreapta' },
    paused: 'Pauză',
    pausedHint: 'Ia-ți un moment. Jocul te așteaptă.',
    resume: 'Continuă',
    restart: 'De la capăt',
    exit: 'Ieși',
    retry: 'Mai încearcă',
    goOn: 'Mai departe',
    next: 'Nivelul următor',
    playAgain: 'Joacă din nou',
    calmer: 'Mai liniștit',
    backToMap: 'Înapoi la hartă',
    won: 'Nivel terminat!',
    heartWon: 'Ai câștigat o inimă!',
    heartsLeft: (n) => (n === 0 ? 'Nu mai ai inimi' : n === 1 ? 'Ți-a rămas o inimă' : `Ți-au rămas ${roCount(n, 'inimă', 'inimi')}`),
    wonBoss: 'Provocare câștigată!',
    endlessOver: 'Joc terminat',
    newBest: 'Record nou!',
    nearBest: 'Record aproape!',
    stats: { score: 'Scor', xp: 'XP', time: 'Timp', best: 'Record' },
    announce: {
      progress: (score, goal) => `Scor ${score}.${goal ? ` ${goal}` : ''}`,
      countdown: (n) => (n > 0 ? String(n) : 'Hai!'),
    },
    seconds: (n) => `${n} s`,
    shop: {
      title: 'Ajutoare pentru tura asta',
      gems: (n) => `Ai ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}.`,
      price: (n) => roCount(n, 'piatră prețioasă', 'pietre prețioase'),
      confirm: 'Atinge iar ca să cumperi',
      ready: 'Gata',
      readyLong: 'Gata pentru tura asta',
      short: (n) => `Îți mai trebuie ${n}`,
      bought: (name, left) => `Ai cumpărat: ${name}. Îți rămân ${roCount(left, 'piatră prețioasă', 'pietre prețioase')}.`,
      boostsOn: (names) => (names.length === 1 ? `Ajutor: ${names[0]}` : `Ajutoare: ${names.join(', ')}`),
      chanceUsed: 'Încă o șansă!',
    },
    sayAgain: 'Mai spune o dată',
    easier: { given: (n) => (n === 1 ? 'Ai o șansă în plus!' : `Ai ${n} șanse în plus!`), next: 'Data viitoare pornești cu un mic ajutor.', start: (n) => (n === 1 ? 'Ai o șansă în plus.' : `Ai ${n} șanse în plus.`) },
    boost: {
      shield: { name: 'Scut', about: 'Pornești cu scutul pus.' },
      magnet: { name: 'Magnet', about: 'Pornești cu magnetul.' },
      slow: { name: 'Încetinire', about: 'Începutul merge mai încet.' },
      double: { name: 'Puncte duble', about: 'Puncte duble de la start.' },
      chance: { name: 'Încă o șansă', about: 'Prima lovitură e iertată.' },
      peek: { name: 'Privire', about: 'Vezi toate cărțile o clipă.' },
      time: { name: 'Timp în plus', about: 'Mai mult timp pe ceas.' },
      mistakes: { name: 'Greșeli în plus', about: 'Ai voie încă două greșeli.' },
      moves: { name: 'Mutări în plus', about: 'Mai multe mutări la primele 3 runde.' },
      hints: { name: 'Indicii în plus', about: 'Două indicii în plus la primele 3 runde.' },
      seedling: { name: 'Răsad', about: 'Un răsad mic când nimic nu încape.' },
      clearing: { name: 'Curățenie', about: 'Un rând se golește când nimic nu încape.' },
    },
  },
  en: {
    modes: { adventure: 'Adventure', endless: 'Endless' },
    unit: (n) => `Unit ${n}`,
    level: (n) => `Level ${n}`,
    boss: 'Challenge',
    timeLimit: (sec) => {
      const min = Math.floor(sec / 60);
      const rest = sec % 60;
      const m = min === 1 ? 'one minute' : `${min} minutes`;
      return `You have ${min === 0 ? enCount(rest, 'second', 'seconds') : rest === 0 ? m : rest === 30 ? `${min === 1 ? 'one' : min} and a half minutes` : `${m} and ${enCount(rest, 'second', 'seconds')}`}.`;
    },
    starsTitle: 'Stars',
    starsOf: (n) => `${n} of 3 stars`,
    starToWin: 'Star still to win:',
    newLook: {
      left: (n, l) => `${enCount(n, 'more star', 'more stars')} and you get ${prizeName(l, 'en')}!`,
      got: (l) => `You got ${prizeName(l, 'en')}!`,
      all: 'You have them all! Pick the one you like.',
      fresh: 'New',
      opens: (n) => `Opens at ${enCount(n, 'star', 'stars')} won in this game.`,
    },
    starUnhelped: (rule) => `${rule}, without help`,
    starFinish: 'Finish the level',
    starTime: (sec) => `Finish within ${enCount(sec, 'second', 'seconds')}`,
    start: 'Start',
    sound: { ask: 'Want sound?', turnOn: 'Yes', notNow: 'Not now', yes: 'The sound is on!', no: 'All right, no sound. You can turn it on at the top any time.' },
    go: 'Go!',
    best: (n) => `Best: ${n}`,
    hud: {
      score: 'Score',
      timeLeft: 'Time left',
      pause: 'Pause',
      exit: 'Leave the game',
      hearts: (n) => enCount(n, 'heart', 'hearts'),
      soundOn: 'Turn sound on',
      soundOff: 'Turn sound off',
      progress: 'Level progress',
    },
    dpad: { label: 'Directions', up: 'Up', down: 'Down', left: 'Left', right: 'Right' },
    paused: 'Paused',
    pausedHint: 'Take a moment. The game will wait for you.',
    resume: 'Resume',
    restart: 'Restart',
    exit: 'Leave',
    retry: 'Try again',
    goOn: 'Go on',
    next: 'Next level',
    playAgain: 'Play again',
    calmer: 'A calmer pace',
    backToMap: 'Back to the map',
    won: 'Level complete!',
    heartWon: 'You won a heart!',
    heartsLeft: (n) => (n === 0 ? 'No hearts left' : `${enCount(n, 'heart', 'hearts')} left`),
    wonBoss: 'Challenge won!',
    endlessOver: 'Game over',
    newBest: 'New best!',
    nearBest: 'Near your best!',
    stats: { score: 'Score', xp: 'XP', time: 'Time', best: 'Best' },
    announce: {
      progress: (score, goal) => `Score ${score}.${goal ? ` ${goal}` : ''}`,
      countdown: (n) => (n > 0 ? String(n) : 'Go!'),
    },
    seconds: (n) => `${n} s`,
    shop: {
      title: 'Help for this run',
      gems: (n) => `You have ${enCount(n, 'gem', 'gems')}.`,
      price: (n) => enCount(n, 'gem', 'gems'),
      confirm: 'Tap again to buy',
      ready: 'Ready',
      readyLong: 'Ready for this run',
      short: (n) => `You need ${n} more`,
      bought: (name, left) => `Bought: ${name}. You have ${enCount(left, 'gem', 'gems')} left.`,
      boostsOn: (names) => (names.length === 1 ? `Help: ${names[0]}` : `Help: ${names.join(', ')}`),
      chanceUsed: 'One more chance!',
    },
    sayAgain: 'Say it again',
    easier: { given: (n) => (n === 1 ? 'You have one more chance!' : `You have ${n} more chances!`), next: 'Next time you start with a little help.', start: (n) => (n === 1 ? 'You have one more chance.' : `You have ${n} more chances.`) },
    boost: {
      shield: { name: 'Shield', about: 'Start with the shield on.' },
      magnet: { name: 'Magnet', about: 'Start with the magnet.' },
      slow: { name: 'Slow-mo', about: 'The start goes slower.' },
      double: { name: 'Double points', about: 'Double points from the start.' },
      chance: { name: 'One more chance', about: 'Your first bump is forgiven.' },
      peek: { name: 'Peek', about: 'See every card for a moment.' },
      time: { name: 'Extra time', about: 'More time on the clock.' },
      mistakes: { name: 'Extra mistakes', about: 'Two more mistakes allowed.' },
      moves: { name: 'Extra moves', about: 'More moves on the first 3 rounds.' },
      hints: { name: 'Extra hints', about: 'Two more hints on the first 3 rounds.' },
      seedling: { name: 'Seedling', about: 'A tiny patch when nothing fits.' },
      clearing: { name: 'Clearing', about: 'A row cleared when nothing fits.' },
    },
  },
};
