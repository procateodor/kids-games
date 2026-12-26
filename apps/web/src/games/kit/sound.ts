import { Player, type CueName } from '@/platform/audio/player';

export type { CueName, CueOptions, Kind, PlayOptions, SoundName, TuneOptions } from '@/platform/audio/player';

/** What nearly every run has. */
const SHARED: readonly CueName[] = ['count', 'go', 'click', 'power', 'fade', 'shield', 'crash', 'golden', 'cleared', 'win', 'lose', 'star1', 'star2', 'star3'];

/**
 * What every game sounds with (D-143, D-259): the Glade's band (platform/audio/band), and the cues all games share. A game
 * extends this class and says what happened and what kind of thing it is; how loud that is, and what gives way when two meet,
 * is the band's to see to (band/kinds.ts):
 *
 *     eat(combo: number) { this.cue('gain', (b) => { b.play('crunch'); b.play('kalimba', { combo, delay: 0.03, gain: 0.5 }); }); }
 *     golden() { this.cue('event', (b) => { b.play('crunch', { pitch: 0.8 }); b.play('golden', { delay: 0.05 }); }); }
 *     turn() { this.play('rustle', { as: 'touch', long: 0.06 }); }
 *
 * A sound is asked for by name (all of them, with what each is for, in band/sounds.ts), a shared cue the same way
 * (band/cues.ts: `cleared` for a wave or a floor, `golden`, `warn`, `hint`, `nope`, `near` …; `win` is a level won, nothing else);
 * `tune` plays a line of steps on the band's five notes; `combo` is the ladder for one more in a row. `gain` is one sound's
 * loudness beside the others of its cue. Two takes in a row are never the same.
 */
export class GameSound extends Player {
  /** What this moment (one step of the game) has to say: nothing yet, a power's end, or something bigger over it. */
  private moment: 'free' | 'fade' | 'big' = 'free';

  protected override needs() { return SHARED; }

  /** A note as the games wrote them before the band, `freq` Hz for `dur` seconds: played by the nearest instrument (band/oldTone.ts). Use `play` and `tune`. */
  protected tone(freq: number, dur: number, { type = 'sine', to, gain = 0.18, delay = 0 }: { type?: OscillatorType; to?: number; gain?: number; delay?: number } = {}) {
    this.sound((m, b, late) => { const n = b.oldTone({ hz: freq, dur, type, to, gain, delay: delay - late }); m.tone(n.name, n.hz, n.level, n.o); });
  }

  /** The tap on top of a thud, from when a thud was one low note a phone could not play. The band's has its own. */
  protected tap(_gain: number) {}

  /** A bump that ends the run: something soft takes it, never a buzzer. */
  crash() { this.big(); this.play('crash'); }
  /** A level won, and nothing else. `after`: seconds for the thing that won it to be heard first. */
  win(after = 0) { this.big(); this.play('win', { delay: after }); }
  lose() { this.big(); this.play('lose'); }
  /** A wave, a floor, a summit, a board: done, and the run goes on. Not a win. */
  cleared() { this.big(); this.play('cleared'); }
  /** The goal is met, and the run goes on. */
  goal() { this.big(); this.play('goal'); }
  /** A chance that bought more time: a clock wound by hand. */
  more() { this.play('more'); }
  /** Something new for the child, as the win has ended: a hero, a room, a skill. */
  fresh() { this.play('new', { delay: 1.6 }); }
  /** By a hair: a breath of air. */
  near() { this.play('near'); }
  /** The record falls in the middle of a run: two claps and four bars up. */
  record() { this.big(); this.play('record'); }
  /** A mark goes by in a long run (kit/milestone.ts): a soft tine, as a bell on a gate. */
  mark() { this.play('mark'); }
  count(final: boolean) { this.play(final ? 'go' : 'count'); }
  /** The sound has just been turned on: here I am. */
  click() { this.play('click'); }
  /** „Vrei sunet?” „Da”. */
  welcome() { this.play('welcome'); }
  /** The n-th star (1 to 3) sits down in the result card, `delay` seconds from now. (Games have a `star` of their own: one gathered on the way.) */
  cardStar(n: number, delay = 0) { this.play(`star${n > 2 ? 3 : n > 1 ? 2 : 1}`, { delay }); }
  /** A power gathered: a roll up the strings, and the thing of the four that many games have. One of a game's own is the roll, then what the game puts after it: `cue('event', (b) => { b.play('power'); b.play(…, { delay: 0.16 }); })`. */
  power(kind?: string) { this.big(); this.play(kind === 'magnet' || kind === 'shield' || kind === 'slow' || kind === 'double' ? `power-${kind}` : 'power'); }
  /** A shield taking the bump: a cushion, and all is well. */
  shield() { this.big(); this.play('shield'); }
  /**
   * A power has run out: two small, round notes down. It waits for the end of the step: however many powers end
   * together it sounds once, and not at all when the run ends, a shield breaks or a new power comes in the same moment.
   */
  fade() {
    if (this.moment !== 'free') return;
    this.moment = 'fade';
    queueMicrotask(() => {
      if (this.moment !== 'fade') return;
      this.moment = 'free';
      this.play('fade');
    });
  }
  /** Something touched that has nothing to do just now, and likes it: a chuckle by a small clay bird. */
  chuckle() { this.play('chuckle'); }
  /** The steps each power still runs, told after every step of a run: `fade()` once one of them has just run out. */
  powers(left: Readonly<Record<string, number>>) {
    let n = 0;
    for (const k in left) if (left[k]! > 0) n++;
    if (left === this.left && n < this.lit) this.fade();
    this.left = left;
    this.lit = n;
  }
  private left?: Readonly<Record<string, number>>;
  private lit = 0;
  /** A wish that cannot be: a soft knock on wood. It was heard, and that is as far as it goes; never a telling-off. */
  knock() { this.play('nudge'); }
  /** Something big happened on this step, so a power that ends with it says nothing: for a game that puts its own cue in place of a shared one. */
  protected big() { this.moment = 'big'; queueMicrotask(() => { this.moment = 'free'; }); }
}
