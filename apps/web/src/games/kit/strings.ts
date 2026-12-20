import type { Locale } from './types';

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

export interface ShellStrings {
  modes: Record<'adventure' | 'endless', string>;
  unit: (n: number) => string;
  level: (n: number) => string;
  boss: string;
  timeLimit: (sec: number) => string;
  starsTitle: string;
  starFinish: string;
  starTime: (sec: number) => string;
  start: string;
  go: string;
  best: (n: number) => string;
  hud: {
    score: string;
    timeLeft: string;
    pause: string;
    exit: string;
    soundOn: string;
    soundOff: string;
    hearts: string;
    progress: string;
  };
  dpad: { label: string; up: string; down: string; left: string; right: string };
  paused: string;
  pausedHint: string;
  resume: string;
  restart: string;
  exit: string;
  retry: string;
  next: string;
  playAgain: string;
  backToMap: string;
  won: string;
  wonBoss: string;
  endlessOver: string;
  newBest: string;
  stats: { score: string; xp: string; time: string; best: string };
  announce: {
    progress: (score: number, goal: string | null) => string;
    countdown: (n: number) => string;
  };
  seconds: (n: number) => string;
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
    starFinish: 'Termină nivelul',
    starTime: (sec) => `Termină în cel mult ${roCount(sec, 'secundă', 'secunde')}`,
    start: 'Start',
    go: 'Hai!',
    best: (n) => `Cel mai bun: ${n}`,
    hud: {
      score: 'Scor',
      timeLeft: 'Timp rămas',
      pause: 'Pauză',
      exit: 'Ieși din joc',
      soundOn: 'Pornește sunetul',
      soundOff: 'Oprește sunetul',
      hearts: 'inimi',
      progress: 'Progresul nivelului',
    },
    dpad: { label: 'Direcții', up: 'Sus', down: 'Jos', left: 'Stânga', right: 'Dreapta' },
    paused: 'Pauză',
    pausedHint: 'Ia-ți un moment. Jocul te așteaptă.',
    resume: 'Continuă',
    restart: 'De la capăt',
    exit: 'Ieși',
    retry: 'Mai încearcă',
    next: 'Nivelul următor',
    playAgain: 'Joacă din nou',
    backToMap: 'Înapoi la hartă',
    won: 'Nivel terminat!',
    wonBoss: 'Provocare câștigată!',
    endlessOver: 'Joc terminat',
    newBest: 'Record nou!',
    stats: { score: 'Scor', xp: 'XP', time: 'Timp', best: 'Record' },
    announce: {
      progress: (score, goal) => `Scor ${score}.${goal ? ` ${goal}` : ''}`,
      countdown: (n) => (n > 0 ? String(n) : 'Hai!'),
    },
    seconds: (n) => `${n} s`,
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
    starFinish: 'Finish the level',
    starTime: (sec) => `Finish within ${enCount(sec, 'second', 'seconds')}`,
    start: 'Start',
    go: 'Go!',
    best: (n) => `Best: ${n}`,
    hud: {
      score: 'Score',
      timeLeft: 'Time left',
      pause: 'Pause',
      exit: 'Leave the game',
      soundOn: 'Turn sound on',
      soundOff: 'Turn sound off',
      hearts: 'hearts',
      progress: 'Level progress',
    },
    dpad: { label: 'Directions', up: 'Up', down: 'Down', left: 'Left', right: 'Right' },
    paused: 'Paused',
    pausedHint: 'Take a moment. The game will wait for you.',
    resume: 'Resume',
    restart: 'Restart',
    exit: 'Leave',
    retry: 'Try again',
    next: 'Next level',
    playAgain: 'Play again',
    backToMap: 'Back to the map',
    won: 'Level complete!',
    wonBoss: 'Challenge won!',
    endlessOver: 'Game over',
    newBest: 'New best!',
    stats: { score: 'Score', xp: 'XP', time: 'Time', best: 'Best' },
    announce: {
      progress: (score, goal) => `Score ${score}.${goal ? ` ${goal}` : ''}`,
      countdown: (n) => (n > 0 ? String(n) : 'Go!'),
    },
    seconds: (n) => `${n} s`,
  },
};
