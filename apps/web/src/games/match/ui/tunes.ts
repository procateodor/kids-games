import type { GameSound } from '../../kit/sound';

/** What a cue is written on (kit/sound.ts). */
type Band = Parameters<Parameters<GameSound['cue']>[1]>[0];

/** What the helpers and endless's gifts sound like; when, how loud and before what is with the rest of the game's sounds (sound.ts). */
export const made = (b: Band): void => { b.play('rustle', { hz: 1900, long: 0.24, gain: 1.4 }); b.tune('marimba', [2, 3, 5], { every: 0.085, strong: 0.45 }); b.play('pof', { delay: 0.3, pitch: 1.1, strong: 0.4, gain: 0.8 }); };
export const line = (b: Band, up: boolean, giant: boolean): void => {
  if (up) for (let i = 0; i < 6; i++) b.play('step', { delay: i * 0.034, pitch: 1.1 + i * 0.09, strong: 0.6, gain: 4 });
  else b.play('gravel', { hz: giant ? 480 : 760, long: 0.26, strong: 0.7, gain: 2 });
  b.play('whoosh', { hz: up ? 620 : 420, to: up ? 2 : 1.6, long: 0.24, strong: 0.6 });
  b.tune('marimba', up ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4], { delay: 0.03, every: 0.036, strong: 0.45, gain: 0.8, long: 0.12 });
  if (giant) b.play('thud', { strong: 0.6 });
};
export const burst = (b: Band, size: number): void => {
  b.play('pop', { pitch: 1.2 - 0.12 * size, strong: 0.8, gain: 1.2 });
  b.play('clink', { delay: 0.02, strong: 0.4, gain: 0.6 });
  b.play('splash', { delay: 0.05, pitch: 1.15 - 0.12 * size, strong: 0.5 + 0.08 * size });
  b.tune('marimba', [0, 2, 4, 5, 6, 7].slice(0, 2 + size), { delay: 0.07, every: 0.055, strong: 0.5, gain: 0.8, long: 0.14 });
  if (size > 2) b.play('thud', { delay: 0.05, strong: 0.7 });
};
export const bees = (b: Band, n: number): void => {
  b.play('flutter', { hz: 900, long: 0.36, strong: 0.6, gain: 1.6 });
  b.tune('kalimba', [2, 3, 5].concat(n > 1 ? [6, 7] : []), { delay: 0.12, every: 0.117, strong: 0.5, long: 0.16 });
};
export const hive = (b: Band, all: boolean): void => {
  b.play('flutter', { hz: 620, long: 0.6, strong: 0.9, gain: 2 });
  b.tune('kalimba', [0, 1, 2, 3, 4, 5, 6, 7].slice(0, all ? 8 : 6), { delay: 0.1, every: 0.07, strong: 0.55 });
  if (all) b.tune('marimba', [0, 2, 4, 5], { delay: 0.38, every: 0.11, strong: 0.6 });
};
export const wave = (b: Band, long: number): void => {
  b.play('whoosh', { hz: 380, to: 2.6, long: long + 0.1, strong: 0.7, gain: 1.2 });
  b.tune('marimba', [0, 1, 2, 3, 4, 5, 6, 7], { every: Math.max(0.04, long / 8), strong: 0.5, gain: 0.9, long: 0.14 });
  b.play('thud', { delay: long + 0.1, strong: 0.7 });
  b.tune('marimba', [5, 7, 9], { delay: long + 0.1, every: 0.03, strong: 0.6 });
};
export const pair = (b: Band): void => { b.play('knock', { pitch: 1.1, strong: 0.5 }); b.tune('harp', [0, 2, 4], { delay: 0.03, every: 0.05, strong: 0.5 }); };
export const more = (b: Band): void => { for (let i = 0; i < 5; i++) { b.play('crack', { delay: i * 0.1, pitch: 1.1, strong: 0.2, gain: 0.35, long: 0.03 }); b.play('harp', { step: i - 2, delay: i * 0.1, strong: 0.45 }); } b.play('marimba', { step: 3, delay: 0.55, strong: 0.6 }); };
export const ladder = (b: Band): void => { [523, 659, 587, 784, 880].forEach((hz, i) => b.play('block', { hz, delay: i * 0.07, strong: 0.5 })); b.play('marimba', { step: 5, delay: 0.37, strong: 0.6, gain: 1.2 }); };
export const climb = (b: Band): void => { [784, 880, 1047].forEach((hz, i) => b.play('block', { hz, delay: i * 0.055, strong: 0.35 })); };
export const gold = (b: Band): void => { b.play('pof', { pitch: 1.5, strong: 0.3, gain: 0.7 }); b.play('golden', { delay: 0.03 }); };
export const feast = (b: Band): void => { [0, 2, 2, 1, 3, 3, 2, 3, 5].forEach((step, i) => { b.play('harp', { step, delay: i * 0.12, strong: i % 3 ? 0.35 : 0.6, gain: i % 3 ? 0.8 : 1.1 }); if (i % 3 === 0) b.play('drum', { delay: i * 0.12, strong: 0.5, gain: 0.7 }); else b.play('shaker', { delay: i * 0.12, strong: 0.3, gain: 0.6 }); }); };
export const stage = (b: Band): void => { b.play('rustle', { hz: 1700, long: 0.3, strong: 0.8, gain: 1.8 }); b.tune('harp', [0, 3], { delay: 0.12, every: 0.13, strong: 0.5 }); };
export const shuffle = (b: Band): void => { b.play('gravel', { hz: 700, long: 0.44, gain: 1.6 }); [0, 0.08, 0.15, 0.23, 0.3, 0.39, 0.46].forEach((delay, i) => b.play(i % 2 ? 'knock' : 'pof', { delay, pitch: [0.9, 0.85, 1.2, 1.05, 1, 0.8, 0.95][i], strong: 0.45, gain: 0.9, long: 0.08 })); };
