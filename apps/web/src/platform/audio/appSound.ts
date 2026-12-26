import { useEffect } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { fetchBand, Player, type CueName } from './player';

/**
 * The sounds of the app round the games (D-259): the Glade's band further off, and only when something is GIVEN to the child.
 * Menus, tabs, scrolling, dialogs, numbers that run up, a league not won and a heart spent are silent on purpose. Not on the
 * games' `GameSound`: a page of the app does not load their kit.
 *
 * `at` is where in its picture's movement a thing is heard, in seconds from the call; each has the movement's own by default.
 * With motion off the picture is there at once: pass 0.
 */
export class AppSound extends Player {
  private say(cue: CueName, delay = 0) { if (this.level() > 0) { this.unlock(); this.play(cue, { delay }); } }

  /** A quest's chest opens in its dialog: the lid moves 0.45 s after it, then what was in it, 80 ms apart. */
  chest(rewards = 1, at = 0.45) { this.say('chest', at); for (let i = 0; i < rewards; i++) this.say('reward', at + 0.5 + i * 0.08); }
  /** The gems fly to the counter (packages/ui fly.ts: 0.78 s for the first, 70 ms from one to the next). */
  gems(n = 5, at = 0.78) { for (let i = 0; i < n; i++) this.say(i === n - 1 ? 'gemLast' : 'gem', at + i * 0.07); }
  /** Paid with gems: a freeze, hearts. The camps' own is games/kit/till.ts, the same sound. */
  paid() { this.say('paid', 0.04); }
  /** A sticker is pressed on. */
  sticker(golden = false, at = 0.9) { this.say(golden ? 'stickerGold' : 'sticker', at); }
  /** Back on the way: the next level's sign is put up. Once a return. */
  sign(at = 0.45) { this.say('sign', at); }
  /** „Gata pe azi”. */
  dayDone() { this.say('dayDone'); }
  /** A step up in the league; nothing for any other outcome. */
  league() { this.say('league'); }
  /** The n-th star (1 to 3) of a card outside a game; in a game it is the game's own `star(n)`. */
  star(n: number, at = 0) { this.say(n > 2 ? 'star3' : n > 1 ? 'star2' : 'star1', at); }
  /** A page of the album. */
  page() { this.say('page'); }
  /**
   * A medal turns into what it is now made of: called as the new one is seen. `others`: how many were won with it; however
   * many, one soft ripple 0.35 s later.
   */
  medal(made: 'leaf' | 'wood' | 'silver' | 'gold' | 'crystal', others = 0, at = 0) { this.say(`medal-${made}`, at); if (others > 0) this.say('medalMore', at + 0.35); }
  /** The medal comes to its place, at the end of a flight of 0.45 s; pass the flight's own length if it is another. */
  land(at = 0.45) { this.say('medalLand', at); }
  /** A medal turned round by a press; presses during a turn's sound add none. */
  spin() { const now = performance.now(); if (now - this.spun < 220) return; this.spun = now; this.say('medalSpin'); }
  private spun = -Infinity;
  /** A medal put on. Nothing when it is taken off. */
  wear() { this.say('medalWear'); }
  /** „Cine se joacă?”: the character greets who tapped their own face. */
  hello() { this.say('hello'); }
  /** The effects' slider let go: heard as loud as the games will be. */
  sample() { this.say('sample'); }
}

/** One for all the pages, made when first asked for. */
let one: AppSound | null = null;
export const appSound = (): AppSound => (one ??= new AppSound(() => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; }));

/** The effects' slider let go. */
export const playSample = () => fetchBand().then(() => appSound().sample());

/**
 * The app's sounds, for a page that gives something: the band is fetched if the sound is on, and the first tap on the page
 * opens the context, since what is given may come when no finger is down (a page that arrives, a card that lands).
 */
export function useAppSound(): AppSound {
  const muted = useSettings((s) => s.muted), sound = appSound();
  useEffect(() => {
    if (muted) return;
    void fetchBand();
    const open = () => sound.unlock();
    window.addEventListener('click', open, { capture: true, once: true });
    return () => window.removeEventListener('click', open, { capture: true });
  }, [muted, sound]);
  return sound;
}
