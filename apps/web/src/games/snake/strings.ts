import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { CrashCause, Difficulty, Goal, Locale, PowerKind } from './engine/types';

/**
 * Snake's own words, Romanian first, English second (kept here until they move into the app's catalogues), on top of
 * the words every game shares (kit/strings.ts, D-143): `STRINGS[locale]` holds both. Plain data and small functions.
 */

export { roCount } from '../kit/strings';

export interface SnakeStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (g: Goal, gems: number) => string;
  goalShort: (g: Goal) => string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  hud: ShellStrings['hud'] & { length: string; combo: string; powers: string };
  lost: Record<CrashCause, { title: string; hint: string }>;
  stats: ShellStrings['stats'] & { length: string; apples: string };
  power: Record<PowerKind, { name: string; about: string }>;
  shieldBroke: string;
  poisoned: string;
  /** A ring closed; the apples come to dance, and the longer line for a screen reader. */
  ringed: string;
  dance: string;
  dancing: string;
  combo: (m: number) => string;
  boardLabel: (p: { length: number; score: number; goal: string | null; paused: boolean }) => string;
  announce: ShellStrings['announce'] & { power: (name: string) => string };
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, SnakeStrings> = {
  ro: {
    ...shell.ro,
    game: 'Șarpele',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Încet, iar marginile te trec în partea cealaltă.' },
      classic: { name: 'Clasic', about: 'Ziduri pe margini și viteză tot mai mare.' },
      turbo: { name: 'Turbo', about: 'Foarte repede, cu pietre și mere otrăvite.' },
    },
    goal: (g, gems) => {
      switch (g.kind) {
        case 'eat': return `Mănâncă ${roCount(g.count, 'măr', 'mere')}.`;
        case 'length': return `Crește până la lungimea ${g.length}.`;
        case 'gems': return `Adună ${gems === 1 ? 'cristalul' : `toate cele ${roCount(gems, 'cristal', 'cristale')}`}.`;
        case 'score': return `Fă ${roCount(g.score, 'punct', 'puncte')}.`;
      }
    },
    goalShort: (g) => ({ eat: 'Mere', length: 'Lungime', gems: 'Cristale', score: 'Puncte' })[g.kind],
    starScore: (score) => `${roCount(score, 'punct', 'puncte')} fără să pățești nimic`,
    controlsKeys: 'Săgețile sau W, A, S, D ca să întorci. P pune pauză.',
    controlsTouch: 'Glisează pe tablă sau folosește săgețile de pe ecran.',
    hud: { ...shell.ro.hud, length: 'Lungime', combo: 'Combo', powers: 'Puteri active' },
    lost: {
      wall: { title: 'Bum! Un zid.', hint: 'Întoarce puțin mai devreme. Ai o clipă de răgaz înainte de zid.' },
      self: { title: 'Ți-ai mușcat coada!', hint: 'Lasă-ți loc să întorci: nu te închide singur.' },
      hazard: { title: 'Te-a prins paznicul!', hint: 'Paznicii merg mereu pe același drum. Așteaptă să treacă.' },
      time: { title: 'A expirat timpul!', hint: 'Mănâncă repede unul după altul: combo-ul aduce mai multe puncte.' },
    },
    stats: { ...shell.ro.stats, length: 'Lungime', apples: 'Mere' },
    power: {
      slow: { name: 'Încetinire', about: 'Totul merge mai încet.' },
      ghost: { name: 'Fantomă', about: 'Treci prin ziduri și prin coadă.' },
      magnet: { name: 'Magnet', about: 'Merele vin spre tine.' },
      shield: { name: 'Scut', about: 'Te apără de o lovitură.' },
      shrink: { name: 'Foarfecă', about: 'Coada se scurtează cu trei.' },
      double: { name: 'Puncte duble', about: 'Fiecare mușcătură valorează dublu.' },
      ring: { name: 'Cerc fermecat', about: 'Încercuiește ceva cu urma ta și e al tău.' },
    },
    shieldBroke: 'Scutul te-a salvat!',
    poisoned: 'Otravă!',
    ringed: 'Ce cerc!',
    dance: 'Hora merelor!',
    dancing: 'Hora merelor! Cât dansează, poți trece peste tine.',
    combo: (m) => `Combo ×${m}`,
    boardLabel: ({ length, score, goal, paused }) =>
      `Tabla de joc${paused ? ', în pauză' : ''}. Șarpele are lungimea ${length}. Scor ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.ro.announce, power: (name) => `Putere: ${name}.` },
  },
  en: {
    ...shell.en,
    game: 'Snake',
    difficulty: {
      calm: { name: 'Calm', about: 'Slow, and the edges carry you round to the other side.' },
      classic: { name: 'Classic', about: 'Walled edges and ever-rising speed.' },
      turbo: { name: 'Turbo', about: 'Very fast, with rocks and poison apples.' },
    },
    goal: (g, gems) => {
      switch (g.kind) {
        case 'eat': return `Eat ${enCount(g.count, 'apple', 'apples')}.`;
        case 'length': return `Grow to length ${g.length}.`;
        case 'gems': return `Collect ${gems === 1 ? 'the gem' : `all ${gems} gems`}.`;
        case 'score': return `Score ${enCount(g.score, 'point', 'points')}.`;
      }
    },
    goalShort: (g) => ({ eat: 'Apples', length: 'Length', gems: 'Gems', score: 'Points' })[g.kind],
    starScore: (score) => `${enCount(score, 'point', 'points')} without getting hurt`,
    controlsKeys: 'The arrow keys or W, A, S, D to turn. P pauses.',
    controlsTouch: 'Swipe on the board or use the arrows on the screen.',
    hud: { ...shell.en.hud, length: 'Length', combo: 'Combo', powers: 'Active power-ups' },
    lost: {
      wall: { title: 'Bonk! A wall.', hint: 'Turn a little earlier. You get a split second of grace before a wall.' },
      self: { title: 'You bit your tail!', hint: 'Leave yourself room to turn: don’t box yourself in.' },
      hazard: { title: 'The guard got you!', hint: 'Guards always walk the same path. Wait for them to pass.' },
      time: { title: 'Time’s up!', hint: 'Eat quickly one after another: combos bring more points.' },
    },
    stats: { ...shell.en.stats, length: 'Length', apples: 'Apples' },
    power: {
      slow: { name: 'Slow-mo', about: 'Everything moves slower.' },
      ghost: { name: 'Ghost', about: 'Pass through walls and your tail.' },
      magnet: { name: 'Magnet', about: 'Apples come to you.' },
      shield: { name: 'Shield', about: 'Saves you from one crash.' },
      shrink: { name: 'Scissors', about: 'Your tail gets three shorter.' },
      double: { name: 'Double points', about: 'Every bite is worth twice as much.' },
      ring: { name: 'Magic ring', about: 'Go round a thing with your trail and it is yours.' },
    },
    shieldBroke: 'The shield saved you!',
    poisoned: 'Poison!',
    ringed: 'What a ring!',
    dance: 'The apples dance!',
    dancing: 'The apples dance! While they do, you can go across yourself.',
    combo: (m) => `Combo ×${m}`,
    boardLabel: ({ length, score, goal, paused }) =>
      `Game board${paused ? ', paused' : ''}. The snake is ${length} long. Score ${score}.${goal ? ` ${goal}` : ''}`,
    announce: { ...shell.en.announce, power: (name) => `Power-up: ${name}.` },
  },
};
