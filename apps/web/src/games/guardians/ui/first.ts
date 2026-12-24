import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { clamp } from '../../kit/canvas';
import { FirstKeys, type Way } from '../../kit/firstKeys';
import { readPad } from '../../kit/gamepad';
import type { GameState } from '../engine/types';
import type { GuardiansRenderer } from '../render/renderer';

/** How far to the side of the beams a cloud is still tickled, and how far the rocket flies the way shown before the child has found out how (field units). */
const REACH = 0.9;
const FOUND = 0.6;

/** The way the rocket has to fly now, as the field has it: to the side where the nearest cloud in its place is, while none is over the rocket. */
export function wayNow(s: GameState): 'left' | 'right' | null {
  if (s.status !== 'playing') return null;
  let best = Infinity;
  let way: 'left' | 'right' | null = null;
  for (const e of s.enemies) {
    if (!e.on || e.st !== 'form') continue;
    const d = Math.abs(e.x - s.rocket.x);
    if (d < REACH + e.r * 0.4) return null;
    if (d < best) { best = d; way = e.x < s.rocket.x ? 'left' : 'right'; }
  }
  return way;
}

/**
 * The first key of the first stage (kit/firstKeys.ts): under the rocket, a finger or a key shows the way to the clouds
 * its beams do not reach, until the child has flown it once. A file apart, fetched for that stage alone. Gives what
 * draws it over the picture and what stops listening.
 */
export function firstHint(coarse: boolean): { draw(r: GuardiansRenderer, s: GameState, now: number): void; stop(): void } {
  const keys = new FirstKeys(false);
  keys.with(readPad() ? 'pad' : coarse ? 'touch' : 'keys');
  const finger = (e: PointerEvent) => { if (e.pointerType !== 'mouse') keys.with('touch'); };
  const key = () => { keys.with('keys'); };
  window.addEventListener('pointerdown', finger, true);
  window.addEventListener('keydown', key, true);
  let run: GameState | null = null;
  let way: 'left' | 'right' | null = null;
  let from = 0;
  let found = false;
  return {
    draw(r, s, now) {
      if (s !== run) { run = s; way = null; keys.begin(!found && !selectLevelRecord(useGamificationStore.getState().data, 'paznicii', 'u1-1')?.completed); }
      if (!keys.on) return;
      const need = wayNow(s);
      // (a short flight brings the rocket under the cloud and nothing more is needed: what it has flown still counts)
      if (way && (way === 'left' ? from - s.rocket.x : s.rocket.x - from) > FOUND) { found = true; keys.on = false; return; }
      if (need && need !== way) { way = need; from = s.rocket.x; }
      const size = clamp(r.unit * 1.2, 44, 60);
      // (on a field that lies on its side the field's right is down the screen, and the rocket's back is to the left)
      const shown: Way | null = need && r.turned ? (need === 'left' ? 'up' : 'down') : need;
      const x = r.X(s.rocket.x, s.rocket.y);
      const y = r.Y(s.rocket.x, s.rocket.y);
      const { w, h } = r.surface;
      const at = r.turned ? [Math.max(size * 0.8, x - size * 1.6), clamp(y, size * 1.5, h - size * 1.5)] : [clamp(x, size * 1.5, w - size * 1.5), Math.min(h - size * 0.7, y + size * 1.7)];
      keys.draw(r.surface.ctx, shown, at[0]!, at[1]!, size, now, r.reducedMotion);
    },
    stop() { window.removeEventListener('pointerdown', finger, true); window.removeEventListener('keydown', key, true); },
  };
}
