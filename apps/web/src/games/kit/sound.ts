import { Player } from '@/platform/audio/player';

export type { CueName, PlayOptions, SoundName, TuneOptions } from '@/platform/audio/player';

/**
 * What every game sounds with (D-143, D-259): the Glade's band (platform/audio/band), and the cues all games share, the
 * countdown, a key's click, a win, a loss, a crash, a power gathered and one that ran out. A game extends this class and
 * says what happened, in a line each:
 *
 *     eat(combo: number) { this.play('crunch', { pitch: 1 + combo * 0.04 }); this.play('kalimba', { step: combo, delay: 0.05, gain: 0.7 }); }
 *     goal() { this.tune('marimba', [0, 2, 3, 5], { every: 0.09 }); }
 *
 * `play` takes a sound's name (all of them, with what each is for, in band/sounds.ts) or a shared cue's; `tune` a line of
 * steps on the band's five notes. Neither needs a loudness: each sound has its own by nature, `strong` says how hard it was
 * struck. Two takes in a row are never the same, and however many sounds meet they share the room there is.
 */
export class GameSound extends Player {
  /** What this moment (one step of the game) has to say: nothing yet, a power's end, or something bigger over it. */
  private moment: 'free' | 'fade' | 'big' = 'free';

  /** A note as the games wrote them before the band, `freq` Hz for `dur` seconds: played by the nearest instrument (band/oldTone.ts). Use `play` and `tune`. */
  protected tone(freq: number, dur: number, { type = 'sine', to, gain = 0.18, delay = 0 }: { type?: OscillatorType; to?: number; gain?: number; delay?: number } = {}) {
    this.sound((m, b, late) => { const n = b.oldTone({ hz: freq, dur, type, to, gain, delay: delay - late }); m.tone(n.name, n.hz, n.level, n.o); });
  }

  /** The tap on top of a thud, from when a thud was one low note a phone could not play. The band's has its own. */
  protected tap(_gain: number) {}

  /** A bump that ends the run: a soft tumble on the grass and a small „oh”, never a buzzer. */
  crash() { this.big(); this.play('crash'); }
  win() { this.big(); this.play('win'); }
  lose() { this.big(); this.play('lose'); }
  /** The record falls in the middle of a run: three short notes and a bright one that stays. */
  record() { this.big(); this.play('record'); }
  /** A mark goes by in a long run (kit/milestone.ts): two soft notes, as a bell on a gate. */
  mark() { this.play('mark'); }
  count(final: boolean) { this.play(final ? 'go' : 'count'); }
  click() { this.play('click'); }
  /** A power gathered: a hand up the harp, the same in every game that has them. */
  power() { this.big(); this.play('power'); }
  /** A shield taking the bump: it springs off, in the games that have one. */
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
  /** Something touched that has nothing to do just now, and likes it: a small chuckle on the wooden bars. */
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
  private big() { this.moment = 'big'; queueMicrotask(() => { this.moment = 'free'; }); }
}
