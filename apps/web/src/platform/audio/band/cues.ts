import type { PlayOptions, TuneOptions } from '../player';
import type { SoundName } from './sounds';

/** What a cue is written with: one sound, or a line of notes on one instrument. */
export interface Score {
  play(name: SoundName, o?: PlayOptions): void;
  tune(name: SoundName, steps: readonly (number | null | readonly number[])[], o?: TuneOptions): void;
}
type Cue = (b: Score) => void;

/**
 * What every game says with the same sounds (kit/sound.ts), and the profile's few. All of it on the Glade's five notes
 * (C D E G A), so two cues that meet are never out of tune. The more often a thing happens, the shorter and softer it is.
 */
export const CUES = {
  /** A key pressed: a fingertip on wood. */
  click: (b) => b.play('block', { hz: 930, strong: 0.25, gain: 0.42 }),
  /** Three, two, one: a knock on the block, the same each time, a drum's breath under it. */
  count: (b) => { b.play('block', { step: 0, strong: 0.45, gain: 0.95 }); b.play('drum', { strong: 0.2, gain: 0.3 }); },
  /** „Hai!”: two bars at once and the drum. */
  go: (b) => { b.tune('marimba', [0, 3, 5], { every: 0.022, strong: 0.6, gain: 0.55 }); b.play('drum', { strong: 0.5, gain: 0.5 }); b.play('shaker', { delay: 0.012, strong: 0.7 }); },
  /** Won: a skip up the bars, the drum on its first and last beat, the small bells opening over the last chord. */
  win: (b) => {
    b.tune('marimba', [0, 2, 3, null, 2, 3, [2, 5]], { every: 0.105, strong: 0.7, gain: 0.95 });
    b.play('drum', { strong: 0.5, gain: 0.5 }); b.play('drum', { delay: 0.315, strong: 0.35, gain: 0.4 }); b.play('drum', { delay: 0.64, strong: 0.7, gain: 0.6 });
    for (const t of [0.21, 0.42, 0.53]) b.play('shaker', { delay: t, strong: 0.5 });
    b.tune('harp', [-5, -2, 0], { every: 0.028, delay: 0.63, strong: 0.5, gain: 0.6 });
    b.tune('bell', [5, 7, 8], { every: 0.07, delay: 0.72, strong: 0.45, gain: 0.8 });
    b.play('sparkle', { delay: 0.95, gain: 0.7 });
  },
  /** Not this time: three soft tines that step down and come to rest where the next try begins. */
  lose: (b) => { b.tune('kalimba', [3, 2, 1], { every: 0.17, strong: 0.35, gain: 0.72 }); b.tune('kalimba', [[-2, 0]], { delay: 0.56, strong: 0.3, gain: 0.68 }); },
  /** A bump that ends the run: something round comes down on the grass and rolls over once; a small „oh”. */
  crash: (b) => {
    b.play('thud', { strong: 0.5, gain: 0.85 }); b.play('knock', { strong: 0.4, gain: 0.5, delay: 0.004 }); b.play('rustle', { delay: 0.05, gain: 0.8, long: 0.22 });
    b.play('knock', { delay: 0.17, pitch: 1.18, strong: 0.2, gain: 0.35 });
    b.play('pipe', { delay: 0.16, step: 1, to: 0.75, long: 0.3, strong: 0.2, gain: 0.6 });
  },
  /** The record falls in the middle of a run: three quick notes and a bright one that stays. */
  record: (b) => {
    b.tune('marimba', [3, 3, 3, null, [5, 7]], { every: 0.1, strong: 0.6, gain: 0.72 });
    for (const t of [0, 0.1, 0.2]) b.play('shaker', { delay: t, strong: 0.4 });
    b.tune('bell', [7, 8], { every: 0.09, delay: 0.42, strong: 0.4, gain: 0.8 });
  },
  /** A mark goes by in a long run: a small bell on a gate. */
  mark: (b) => b.tune('bell', [5, 7], { every: 0.12, strong: 0.3, gain: 0.62 }),
  /** A power gathered: a hand up the harp, and light on it. */
  power: (b) => { b.tune('harp', [0, 1, 2, 3, 5], { every: 0.042, strong: 0.45, gain: 0.66 }); b.play('sparkle', { delay: 0.16, gain: 0.75 }); },
  /** The shield takes the bump: it springs off, and the shield rings. */
  shield: (b) => { b.play('bounce', { strong: 0.6, gain: 0.8 }); b.tune('bell', [7, 5], { every: 0.075, delay: 0.03, strong: 0.45, gain: 0.8 }); b.play('whoosh', { delay: 0.05, hz: 700, to: 0.6, long: 0.22, gain: 0.7 }); },
  /** A power has run out: two small tines down. */
  fade: (b) => b.tune('kalimba', [3, 1], { every: 0.11, strong: 0.2, gain: 0.5, long: 0.16 }),
  /** Something that has nothing to do just now, and likes being touched: a chuckle on the bars. */
  chuckle: (b) => b.tune('marimba', [2, 3, 2, 3], { every: 0.075, strong: 0.3, gain: 0.5, long: 0.07 }),
  /** A wish that cannot be: it was heard, and that is as far as it goes. */
  nudge: (b) => b.play('knock', { strong: 0.25, gain: 0.6 }),
  /** What is paid for: three coins of wood and one that rings. */
  paid: (b) => { b.tune('kalimba', [2, 4, 7], { every: 0.075, strong: 0.5, gain: 0.75 }); b.play('clink', { hz: 1568, delay: 0.16, gain: 0.6 }); },

  /* ---- dressing up (screens/Profile): cloth and corks, never a game's win ---- */
  wear: (b) => { b.play('rustle', { gain: 0.8, long: 0.11 }); b.play('pop', { delay: 0.055, strong: 0.35, gain: 0.7 }); b.play('kalimba', { step: 4, delay: 0.085, strong: 0.25, gain: 0.45 }); },
  unwear: (b) => { b.play('pop', { pitch: 0.8, strong: 0.25, gain: 0.55 }); b.play('rustle', { delay: 0.035, gain: 0.8, long: 0.12 }); },
  paint: (b) => b.play('drop', { gain: 0.75, strong: 0.4 }),
  mix: (b) => { b.tune('harp', [0, 1, 2, 3, 4, 5, 7], { every: 0.045, strong: 0.4, gain: 0.55 }); b.play('rustle', { gain: 0.8, long: 0.3 }); },
  undo: (b) => { b.play('rustle', { long: 0.12, gain: 0.75 }); b.play('kalimba', { step: 0, delay: 0.05, strong: 0.2, gain: 0.45, long: 0.2 }); },
  redo: (b) => { b.play('rustle', { long: 0.12, gain: 0.75 }); b.play('kalimba', { step: 2, delay: 0.05, strong: 0.2, gain: 0.45, long: 0.2 }); },
  drawer: (b) => { b.play('knock', { pitch: 1.25, strong: 0.2, gain: 0.45 }); b.play('rustle', { delay: 0.012, long: 0.07, gain: 0.5 }); },
  new: (b) => { b.tune('kalimba', [0, 2, 3, null, [2, 5]], { every: 0.1, strong: 0.5, gain: 0.8 }); b.tune('bell', [5, 7], { every: 0.08, delay: 0.46, strong: 0.35, gain: 0.7 }); b.play('sparkle', { delay: 0.55, gain: 0.6 }); },
  hello: (b) => b.tune('pipe', [2, 5], { every: 0.12, strong: 0.35, long: 0.15, gain: 0.75 }),

  /* ---- the settings' samples and the older screens' (public/audio/sfx/shared, scripts/make-shared-sfx.ts): not asked for by name in the app ---- */
  tap: (b) => { b.play('block', { strong: 0.4 }); b.play('kalimba', { step: 3, delay: 0.004, strong: 0.4, gain: 0.8, long: 0.3 }); },
  pick: (b) => b.play('pop', { pitch: 1.15, strong: 0.35 }),
  return: (b) => { b.play('rustle', { long: 0.12 }); b.play('knock', { delay: 0.12, strong: 0.3, gain: 0.7 }); },
  open: (b) => { b.play('whoosh', { hz: 520, to: 1.6, long: 0.17, gain: 0.8 }); b.play('kalimba', { step: 3, delay: 0.09, strong: 0.2, gain: 0.35 }); },
  close: (b) => { b.play('whoosh', { hz: 830, to: 0.62, long: 0.15, gain: 0.8 }); b.play('knock', { delay: 0.11, strong: 0.2, gain: 0.4 }); },
  start: (b) => { b.tune('marimba', [0, 3], { every: 0.15, strong: 0.55, gain: 0.8 }); b.play('shaker', { delay: 0.075, strong: 0.4 }); },
  hint: (b) => b.tune('kalimba', [5, 7], { every: 0.13, strong: 0.35, gain: 0.8 }),
  confetti: (b) => { b.play('pop', { strong: 0.8, pitch: 0.85 }); b.play('rustle', { delay: 0.05, long: 0.45, gain: 0.9 }); b.play('sparkle', { delay: 0.08 }); },
  sticker: (b) => { b.play('rustle', { long: 0.07, gain: 0.7 }); b.play('pop', { delay: 0.06, strong: 0.4, gain: 0.8 }); b.tune('bell', [7], { delay: 0.13, strong: 0.35, gain: 0.6 }); },
} satisfies Record<string, Cue>;

export type CueName = keyof typeof CUES;
