import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Locale } from '../kit/types';
import type { BeamKind, Difficulty, GiftKind, WaveType } from './engine/types';

/**
 * Sky Guardians' own words for the play screen, Romanian first, English second, on top of the words every game shares
 * (kit/strings.ts, D-143). The names of the clouds, the skies and the beams are with the data (engine/names.ts); the
 * camp's words load with the camp (camp/strings.ts). What is called out over the board is one to three words; the
 * whole sentence goes to the screen reader's line.
 */
export interface GuardiansStrings extends ShellStrings {
  game: string;
  difficulty: Record<Difficulty, { name: string; about: string }>;
  goal: (waves: number) => string;
  goalBoss: (name: string) => string;
  goalShort: string;
  starBumps: string;
  starScore: (score: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  bubbles: string;
  flashKey: string;
  pill: { power: (n: number) => string; magnet: string; slow: string; double: string };
  wave: (n: number) => string;
  combo: (m: number) => string;
  /** Called out over the board: short. */
  call: {
    waveDone: string; lastWave: string; power: (n: number) => string; laughs: string; phase: (n: number) => string; lastBubble: string; flashReady: string; bored: string;
    twist: Record<Exclude<WaveType, 'form' | 'boss'>, string>; wind: string; gift: Record<Exclude<GiftKind, BeamKind>, string>;
  };
  /** Said to a screen reader: whole sentences. */
  say: {
    waveDone: (n: number, of: number) => string; newBeam: (beam: string, power: number) => string; power: (n: number) => string; boss: (name: string) => string;
    phase: (name: string, n: number) => string; laughs: (name: string) => string; bossDown: (name: string) => string; bump: (left: number) => string;
    flash: (left: number) => string; flashReady: (n: number) => string; wind: (dir: number, turned?: boolean) => string; bored: string;
    twist: Record<Exclude<WaveType, 'form' | 'boss'>, string>; gift: Record<Exclude<GiftKind, BeamKind>, string>;
  };
  lost: { title: string; hint: string };
  intro: { rocket: string; pilot: string; clouds: string; camp: string; campAbout: string; drops: (n: number) => string };
  gave: (drops: number) => string;
  /** After a stage lost, with raindrops enough for a part: where the help is. */
  partWaits: (drops: number) => string;
  stats: ShellStrings['stats'] & { drops: string };
  boardLabel: (p: { wave: number; waves: number; left: number; bubbles: number; power: number; beam: string; flashes: number; score: number; boss: string; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

export const STRINGS: Record<Locale, GuardiansStrings> = {
  ro: {
    ...shell.ro,
    game: 'Paznicii Cerului',
    difficulty: {
      calm: { name: 'Liniștit', about: 'Nori domoli și două baloane-scut în plus. Val după val, cât poți de departe.' },
      classic: { name: 'Clasic', about: 'Valuri din toate cerurile, tot mai iuți, și un nor mare la fiecare al zecelea.' },
      turbo: { name: 'Turbo', about: 'Nori iuți și morocănoși de la primul val. Pentru paznici cu experiență.' },
    },
    goal: (n) => `Înveselește norii din ${roCount(n, 'val', 'valuri')}.`,
    goalBoss: (name) => `La sfârșit vine ${name}: gâdilă norul cât râde.`,
    goalShort: 'Valuri',
    starBumps: 'Pierde cel mult un balon-scut',
    starScore: (score) => `Fă ${roCount(score, 'punct', 'puncte')}`,
    controlsKeys: 'Săgețile (sau W, A, S, D) ori mouse-ul mișcă racheta. Razele pornesc singure. Spațiu sau clic: sclipirea soarelui. P pune pauză.',
    controlsTouch: 'Plimbă degetul oriunde pe ecran: racheta se mișcă odată cu el. Razele pornesc singure. Butonul cu bec: sclipirea soarelui.',
    bubbles: 'baloane-scut',
    flashKey: 'Sclipirea soarelui',
    pill: { power: (n) => `Putere ${n}`, magnet: 'Magnet', slow: 'Mai încet', double: 'Dublu' },
    wave: (n) => `Valul ${n}`,
    combo: (m) => `Serie ×${m}`,
    call: {
      waveDone: 'Val înveselit!', lastWave: 'Ultimul val!', power: (n) => `Putere ${n}`, laughs: 'Râde! Acum!', phase: (n) => `Faza ${n}`, lastBubble: 'Ultimul balon!', flashReady: 'Sclipire gata!', bored: 'Au plecat',
      twist: { meteor: 'Stele căzătoare!', bonus: 'Stol cu stropi!', gap: 'Poarta!' }, wind: 'Vânt!',
      gift: { shield: 'Balon-scut', magnet: 'Magnet', slow: 'Glob de zăpadă', double: 'Puncte duble' },
    },
    say: {
      waveDone: (n, of) => (of ? `Valul ${n} din ${of} a fost înveselit.` : `Valul ${n} a fost înveselit.`),
      newBeam: (beam, power) => `Rază nouă: ${beam}, puterea ${power}.`,
      power: (n) => `Raza a crescut la puterea ${n}.`,
      boss: (name) => `Vine ${name}. Ferește-te cât pregătește ceva și gâdilă norul când râde.`,
      phase: (name, n) => `${name} trece la faza ${n}.`,
      laughs: (name) => `${name} râde: acum razele gâdilă cel mai bine.`,
      bossDown: (name) => `${name} s-a înveselit și pleacă zâmbind.`,
      bump: (left) => (left === 1 ? 'Racheta a fost atinsă. A rămas un singur balon-scut.' : `Racheta a fost atinsă. Au rămas ${roCount(left, 'balon-scut', 'baloane-scut')}.`),
      flash: (left) => `Sclipirea soarelui a curățat cerul. Mai ai ${left}.`,
      flashReady: (n) => `Stropii au umplut lampa: ai ${n === 1 ? 'o sclipire' : `${n} sclipiri`}.`,
      wind: (dir, turned) => `Vine vântul și împinge racheta ${turned ? (dir < 0 ? 'în sus' : 'în jos') : dir < 0 ? 'spre stânga' : 'spre dreapta'}.`,
      bored: 'Norii rămași s-au plictisit și au plecat singuri.',
      twist: { meteor: 'Ploaie de stele: nu ai ce gâdila, ferește-te de dungile luminate.', bonus: 'Un stol care lasă doar stropi: adună-i.', gap: 'Vin ziduri de nori: treci prin poartă.' },
      gift: { shield: 'Un balon-scut în plus.', magnet: 'Magnet: cadourile și stropii vin singuri la rachetă.', slow: 'Glob de zăpadă: norii se mișcă mai încet.', double: 'Puncte duble.' },
    },
    lost: { title: 'Racheta plutește spre casă', hint: 'Privește ce cade, nu norii: dungile luminate și drumurile cu puncte îți spun dinainte pe unde vine ceva. Sclipirea soarelui curăță tot.' },
    intro: { rocket: 'Racheta', pilot: 'Pilotul', clouds: 'Norii acestui cer', camp: 'Hangarul', campAbout: 'Rachete, piloți, piese și harta stelelor', drops: (n) => roCount(n, 'strop', 'stropi') },
    gave: (n) => `Ai adus acasă ${roCount(n, 'strop', 'stropi')} pentru hangar.`,
    partWaits: (n) => `Ai ${roCount(n, 'strop', 'stropi')}: în hangar îți poți face racheta mai bună.`,
    stats: { ...shell.ro.stats, drops: 'Stropi' },
    boardLabel: ({ wave, waves, left, bubbles, power, beam, flashes, score, boss, paused }) =>
      `${paused ? 'Pauză. ' : ''}Cerul jocului. ${waves ? `Valul ${wave} din ${waves}` : `Valul ${wave}`}${boss ? `: ${boss}` : `, ${left === 1 ? 'a rămas un nor' : `au rămas ${roCount(left, 'nor', 'nori')}`}`}. ${roCount(bubbles, 'balon-scut', 'baloane-scut')}. Raza: ${beam}, puterea ${power}. ${roCount(flashes, 'sclipire', 'sclipiri')}. ${roCount(score, 'punct', 'puncte')}.`,
  },
  en: {
    ...shell.en,
    game: 'Sky Guardians',
    difficulty: {
      calm: { name: 'Calm', about: 'Gentle clouds and two more shield bubbles. Wave after wave, as far as you can.' },
      classic: { name: 'Classic', about: 'Waves from every sky, quicker and quicker, and a big cloud every tenth one.' },
      turbo: { name: 'Turbo', about: 'Quick, grumpy clouds from the first wave. For seasoned guardians.' },
    },
    goal: (n) => `Cheer up the clouds of ${enCount(n, 'wave', 'waves')}.`,
    goalBoss: (name) => `${name} comes at the end: tickle while it laughs.`,
    goalShort: 'Waves',
    starBumps: 'Lose at most one shield bubble',
    starScore: (score) => `Score ${enCount(score, 'point', 'points')}`,
    controlsKeys: 'The arrow keys (or W, A, S, D) or the mouse move the rocket. The beams fire by themselves. Space or a click: the sun flash. P pauses.',
    controlsTouch: 'Slide a finger anywhere on the screen: the rocket moves along with it. The beams fire by themselves. The lamp key: the sun flash.',
    bubbles: 'shield bubbles',
    flashKey: 'Sun flash',
    pill: { power: (n) => `Power ${n}`, magnet: 'Magnet', slow: 'Slower', double: 'Double' },
    wave: (n) => `Wave ${n}`,
    combo: (m) => `Streak ×${m}`,
    call: {
      waveDone: 'Wave cleared!', lastWave: 'Last wave!', power: (n) => `Power ${n}`, laughs: 'Laughing! Now!', phase: (n) => `Phase ${n}`, lastBubble: 'Last bubble!', flashReady: 'Flash ready!', bored: 'They left',
      twist: { meteor: 'Shooting stars!', bonus: 'Raindrop flock!', gap: 'The gap!' }, wind: 'Wind!',
      gift: { shield: 'Shield bubble', magnet: 'Magnet', slow: 'Snow globe', double: 'Double points' },
    },
    say: {
      waveDone: (n, of) => (of ? `Wave ${n} of ${of} cleared.` : `Wave ${n} cleared.`),
      newBeam: (beam, power) => `New beam: ${beam}, power ${power}.`,
      power: (n) => `The beam grew to power ${n}.`,
      boss: (name) => `${name} is coming. Keep clear while it is up to something and tickle it when it laughs.`,
      phase: (name, n) => `${name} moves on to phase ${n}.`,
      laughs: (name) => `${name} is laughing: now the beams tickle best.`,
      bossDown: (name) => `${name} has cheered up and floats away smiling.`,
      bump: (left) => `The rocket was bumped. ${enCount(left, 'shield bubble', 'shield bubbles')} left.`,
      flash: (left) => `The sun flash cleared the sky. ${left} left.`,
      flashReady: (n) => `The raindrops filled the lamp: you have ${enCount(n, 'sun flash', 'sun flashes')}.`,
      wind: (dir, turned) => `Wind is coming and pushes the rocket ${turned ? (dir < 0 ? 'up' : 'down') : dir < 0 ? 'to the left' : 'to the right'}.`,
      bored: 'The clouds that were left got bored and drifted off.',
      twist: { meteor: 'A shower of shooting stars: nothing to tickle, keep off the lit lanes.', bonus: 'A flock that drops only raindrops: gather them.', gap: 'Walls of cloud are coming: fly through the gap.' },
      gift: { shield: 'One more shield bubble.', magnet: 'Magnet: gifts and raindrops come to the rocket.', slow: 'Snow globe: the clouds move more slowly.', double: 'Double points.' },
    },
    lost: { title: 'The rocket glides home', hint: 'Watch what falls, not the clouds: lit lanes and dotted paths tell you ahead where something is coming. The sun flash clears it all.' },
    intro: { rocket: 'Rocket', pilot: 'Pilot', clouds: 'This sky’s clouds', camp: 'The Hangar', campAbout: 'Rockets, pilots, parts and the star map', drops: (n) => enCount(n, 'raindrop', 'raindrops') },
    gave: (n) => `You brought home ${enCount(n, 'raindrop', 'raindrops')} for the hangar.`,
    partWaits: (n) => `You have ${enCount(n, 'raindrop', 'raindrops')}: the hangar can make your rocket better.`,
    stats: { ...shell.en.stats, drops: 'Raindrops' },
    boardLabel: ({ wave, waves, left, bubbles, power, beam, flashes, score, boss, paused }) =>
      `${paused ? 'Paused. ' : ''}The game’s sky. ${waves ? `Wave ${wave} of ${waves}` : `Wave ${wave}`}${boss ? `: ${boss}` : `, ${enCount(left, 'cloud', 'clouds')} left`}. ${enCount(bubbles, 'shield bubble', 'shield bubbles')}. Beam: ${beam}, power ${power}. ${enCount(flashes, 'sun flash', 'sun flashes')}. ${enCount(score, 'point', 'points')}.`,
  },
};
