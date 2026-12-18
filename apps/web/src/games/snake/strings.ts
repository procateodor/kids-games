import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * The game's words, Romanian first, English second (kept here until they move into the app's catalogues). Plain data
 * and small functions; Romanian counts follow the „20 de mere” rule.
 */

/** „1 măr”, „2 mere”, „20 de mere”. */
export function roCount(n: number, one: string, many: string): string {
  if (n === 1) return `1 ${one}`;
  const r = n % 100;
  return n === 0 || (r >= 1 && r <= 19) ? `${n} ${many}` : `${n} de ${many}`;
}
const enCount = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export interface SnakeStrings {
  game: string;
  modes: Record<'adventure' | 'endless', string>;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  unit: (n: number) => string;
  level: (n: number) => string;
  boss: string;
  goal: (g: Goal, gems: number) => string;
  goalShort: (g: Goal) => string;
  timeLimit: (sec: number) => string;
  starsTitle: string;
  starFinish: string;
  starTime: (sec: number) => string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  start: string;
  go: string;
  best: (n: number) => string;
  hud: {
    score: string;
    length: string;
    combo: string;
    timeLeft: string;
    pause: string;
    exit: string;
    soundOn: string;
    soundOff: string;
    hearts: string;
    progress: string;
    powers: string;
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
  lost: Record<CrashCause, { title: string; hint: string }>;
  endlessOver: string;
  newBest: string;
  stats: { score: string; xp: string; length: string; apples: string; time: string; best: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  poisoned: string;
  combo: (m: number) => string;
  boardLabel: (p: { length: number; score: number; goal: string | null; paused: boolean }) => string;
  announce: {
    progress: (score: number, goal: string | null) => string;
    power: (name: string) => string;
    countdown: (n: number) => string;
  };
  seconds: (n: number) => string;
}

export const STRINGS: Record<Locale, SnakeStrings> = {
  ro: {
    game: 'Șarpele',
    modes: { adventure: 'Aventură', endless: 'Fără sfârșit' },
    difficulty: {
      calm: { name: 'Liniștit', about: 'Încet, iar marginile te trec în partea cealaltă.' },
      classic: { name: 'Clasic', about: 'Ziduri pe margini și viteză tot mai mare.' },
      turbo: { name: 'Turbo', about: 'Foarte repede, cu pietre și mere otrăvite.' },
    },
    unit: (n) => `Unitatea ${n}`,
    level: (n) => `Nivelul ${n}`,
    boss: 'Provocare',
    goal: (g, gems) => {
      switch (g.kind) {
        case 'eat': return `Mănâncă ${roCount(g.count, 'măr', 'mere')}.`;
        case 'length': return `Crește până la lungimea ${g.length}.`;
        case 'gems': return `Adună ${gems === 1 ? 'cristalul' : `toate cele ${roCount(gems, 'cristal', 'cristale')}`}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ eat: 'Mere', length: 'Lungime', gems: 'Cristale', score: 'Puncte' })[g.kind],
    timeLimit: (sec) => {
      const min = Math.floor(sec / 60);
      const rest = sec % 60;
      const m = min === 1 ? 'un minut' : `${min} minute`;
      return `Ai ${min === 0 ? roCount(rest, 'secundă', 'secunde') : rest === 0 ? m : rest === 30 ? `${min === 1 ? 'un minut' : `${min} minute`} și jumătate` : `${m} și ${roCount(rest, 'secundă', 'secunde')}`}.`;
    },
    starsTitle: 'Stele',
    starFinish: 'Termină nivelul',
    starTime: (sec) => `Termină în cel mult ${roCount(sec, 'secundă', 'secunde')}`,
    starScore: (score) => `${roCount(score, 'punct', 'puncte')} fără să fii lovit`,
    controlsKeys: 'Săgeți sau WASD ca să întorci, Spațiu pentru pauză.',
    controlsTouch: 'Glisează pe tablă sau folosește butoanele de jos.',
    start: 'Start',
    go: 'Hai!',
    best: (n) => `Cel mai bun: ${n}`,
    hud: {
      score: 'Scor',
      length: 'Lungime',
      combo: 'Combo',
      timeLeft: 'Timp rămas',
      pause: 'Pauză',
      exit: 'Ieși din joc',
      soundOn: 'Pornește sunetul',
      soundOff: 'Oprește sunetul',
      hearts: 'inimi',
      progress: 'Progresul nivelului',
      powers: 'Puteri active',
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
    lost: {
      wall: { title: 'Bum! Un zid.', hint: 'Întoarce puțin mai devreme. Ai o clipă de răgaz înainte de zid.' },
      self: { title: 'Ți-ai mușcat coada!', hint: 'Lasă-ți loc să întorci: nu te închide singur.' },
      hazard: { title: 'Te-a prins paznicul!', hint: 'Paznicii merg mereu pe același drum. Așteaptă să treacă.' },
      time: { title: 'A expirat timpul!', hint: 'Mănâncă repede unul după altul: combo-ul aduce mai multe puncte.' },
    },
    endlessOver: 'Joc terminat',
    newBest: 'Record nou!',
    stats: { score: 'Scor', xp: 'XP', length: 'Lungime', apples: 'Mere', time: 'Timp', best: 'Record' },
    power: {
      slow: { name: 'Încetinire', about: 'Totul merge mai încet.' },
      ghost: { name: 'Fantomă', about: 'Treci prin ziduri și prin coadă.' },
      magnet: { name: 'Magnet', about: 'Merele vin spre tine.' },
      shield: { name: 'Scut', about: 'Te apără de o lovitură.' },
      shrink: { name: 'Foarfecă', about: 'Coada se scurtează cu trei.' },
      double: { name: 'Puncte duble', about: 'Fiecare mușcătură valorează dublu.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    poisoned: 'Otravă!',
    combo: (m) => `Combo x${m}`,
    boardLabel: ({ length, score, goal, paused }) =>
      `Tabla de joc${paused ? ', în pauză' : ''}. Șarpele are lungimea ${length}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: {
      progress: (score, goal) => `Scor ${score}.${goal ? ` ${goal}` : ''}`,
      power: (name) => `Putere: ${name}.`,
      countdown: (n) => (n > 0 ? String(n) : 'Hai!'),
    },
    seconds: (n) => `${n} s`,
  },
  en: {
    game: 'Snake',
    modes: { adventure: 'Adventure', endless: 'Endless' },
    difficulty: {
      calm: { name: 'Calm', about: 'Slow, and the edges carry you round to the other side.' },
      classic: { name: 'Classic', about: 'Walled edges and ever-rising speed.' },
      turbo: { name: 'Turbo', about: 'Very fast, with rocks and poison apples.' },
    },
    unit: (n) => `Unit ${n}`,
    level: (n) => `Level ${n}`,
    boss: 'Challenge',
    goal: (g, gems) => {
      switch (g.kind) {
        case 'eat': return `Eat ${enCount(g.count, 'apple', 'apples')}.`;
        case 'length': return `Grow to length ${g.length}.`;
        case 'gems': return `Collect ${gems === 1 ? 'the gem' : `all ${gems} gems`}.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ eat: 'Apples', length: 'Length', gems: 'Gems', score: 'Points' })[g.kind],
    timeLimit: (sec) => {
      const min = Math.floor(sec / 60);
      const rest = sec % 60;
      const m = min === 1 ? 'one minute' : `${min} minutes`;
      return `You have ${min === 0 ? enCount(rest, 'second', 'seconds') : rest === 0 ? m : rest === 30 ? `${min === 1 ? 'one' : min} and a half minutes` : `${m} and ${enCount(rest, 'second', 'seconds')}`}.`;
    },
    starsTitle: 'Stars',
    starFinish: 'Finish the level',
    starTime: (sec) => `Finish within ${enCount(sec, 'second', 'seconds')}`,
    starScore: (score) => `${enCount(score, 'point', 'points')} without getting hurt`,
    controlsKeys: 'Arrow keys or WASD to turn, Space to pause.',
    controlsTouch: 'Swipe on the board or use the buttons below.',
    start: 'Start',
    go: 'Go!',
    best: (n) => `Best: ${n}`,
    hud: {
      score: 'Score',
      length: 'Length',
      combo: 'Combo',
      timeLeft: 'Time left',
      pause: 'Pause',
      exit: 'Leave the game',
      soundOn: 'Turn sound on',
      soundOff: 'Turn sound off',
      hearts: 'hearts',
      progress: 'Level progress',
      powers: 'Active power-ups',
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
    lost: {
      wall: { title: 'Bonk! A wall.', hint: 'Turn a little earlier. You get a split second of grace before a wall.' },
      self: { title: 'You bit your tail!', hint: 'Leave yourself room to turn: don’t box yourself in.' },
      hazard: { title: 'The guard got you!', hint: 'Guards always walk the same path. Wait for them to pass.' },
      time: { title: 'Time’s up!', hint: 'Eat quickly one after another: combos bring more points.' },
    },
    endlessOver: 'Game over',
    newBest: 'New best!',
    stats: { score: 'Score', xp: 'XP', length: 'Length', apples: 'Apples', time: 'Time', best: 'Best' },
    power: {
      slow: { name: 'Slow-mo', about: 'Everything moves slower.' },
      ghost: { name: 'Ghost', about: 'Pass through walls and your tail.' },
      magnet: { name: 'Magnet', about: 'Apples come to you.' },
      shield: { name: 'Shield', about: 'Saves you from one crash.' },
      shrink: { name: 'Scissors', about: 'Your tail gets three shorter.' },
      double: { name: 'Double points', about: 'Every bite is worth twice as much.' },
    },
    shieldBroke: 'The shield saved you!',
    poisoned: 'Poison!',
    combo: (m) => `Combo x${m}`,
    boardLabel: ({ length, score, goal, paused }) =>
      `Game board${paused ? ', paused' : ''}. The snake is ${length} long. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: {
      progress: (score, goal) => `Score ${score}.${goal ? ` ${goal}` : ''}`,
      power: (name) => `Power-up: ${name}.`,
      countdown: (n) => (n > 0 ? String(n) : 'Go!'),
    },
    seconds: (n) => `${n} s`,
  },
};
