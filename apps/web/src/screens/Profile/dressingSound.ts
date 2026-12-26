import { Player, type CueName } from '@/platform/audio/player';

/**
 * The sounds of dressing up: cloth, corks and a few soft notes of the Glade's band (platform/audio/band), never the same as
 * a game's win, so ten hats in a row stay pleasant. On the band's player and not on the games' `GameSound`, which comes with
 * their whole kit (10 kB). Made on the first tap, and not even that while the app is muted.
 */
export class DressingSound extends Player {
  private say(cue: CueName) { if (this.level() > 0) { this.unlock(); this.play(cue); } }

  /** A thing put on: cloth, a soft cork, then a light note over it. */
  wear() { this.say('wear'); }
  /** A thing taken off: the cork the other way. */
  off() { this.say('unwear'); }
  /** A drop of colour. */
  paint() { this.say('paint'); }
  /** Back to the look before, or forward again. */
  turn(on: boolean) { this.say(on ? 'redo' : 'undo'); }
  /** A drawer, a word of the name. */
  open() { this.say('drawer'); }
  /** „Surprinde-mă”: a hand up the harp, and the wardrobe rustles. */
  mix() { this.say('mix'); }
  /** The character greets back: two notes on the clay pipe. */
  hello() { this.say('hello'); }
  /** Something new is the child's: the win's skip, without its drum. */
  win() { this.say('new'); }
}
