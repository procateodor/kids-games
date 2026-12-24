import { topPanel } from './focus';
import { WAYS, padRing, type PadButton } from './gamepad';
import { firstKey, goTo, keysOf, mainKey, placeIn, steer, stepBack } from './steer';

/**
 * A pad's key on a panel, but for A on a key that has the focus (kit/gamepad.ts): a push goes to the nearest key that
 * way (round and round on a game's own panels), Start presses the panel's main key. B closes a window of the app over
 * the game (a camp), and on the start panel it leaves the game, whose key is its last; a result is not left by a key
 * that was meant for the play.
 *
 * A push also lights the page's focus ring, as nothing else told that „De la capăt” had the focus and no longer
 * „Continuă”; any other key puts it out, so no ring comes up by itself on the next panel (D-133).
 */
export function onPanel(b: PadButton, intro: boolean): void {
  const panel = topPanel();
  const own = !!panel?.closest('[data-game]') || !panel?.closest('[data-slot]');
  const way = WAYS[b];
  if (!panel) return;
  if (way || b === 'a') {
    padRing(true);
    const first = placeIn(panel) ? undefined : firstKey(panel);
    if (first) goTo(first, panel);
    else if (way) steer(panel, way[0], way[1], { round: own });
    return;
  }
  // (out of a camp and back on the key that opened it: the ring stays, to show that)
  if (b === 'b' && !own) { stepBack(panel); return; }
  padRing(false);
  if (b === 'start') mainKey(panel)?.click();
  else if (intro) keysOf(panel).at(-1)?.click();
}
