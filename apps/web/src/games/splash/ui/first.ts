import { selectLevelRecord, useGamificationStore } from '@/platform/gamification';
import { clamp } from '../../kit/canvas';
import { FirstKeys, type Way } from '../../kit/firstKeys';
import { readPad } from '../../kit/gamepad';
import { targetOf } from '../engine/game';
import type { GameState } from '../engine/types';
import { gateOf } from '../engine/world';
import type { SplashRenderer } from '../render/renderer';

/** Tiles walked the way that is shown: the child has found out how. */
const FOUND = 1.2;

/** The way the hero has to walk now: to the open gate, or nearer to a Mudling its water does not reach (null: it stands well). */
export function wayNow(s: GameState): Way | null {
  if (s.status !== 'playing' || s.choice || s.fade > 0) return null;
  let to: { x: number; y: number } | null = null;
  if (s.clear) to = s.room.final ? null : gateOf(s.room);
  else if (!targetOf(s)) {
    let near = Infinity;
    for (const m of s.muds) { const d = Math.hypot(m.x - s.hero.x, m.y - s.hero.y); if (d < near) { near = d; to = m; } }
  }
  if (!to) return null;
  const dx = to.x - s.hero.x;
  const dy = to.y - s.hero.y;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

/**
 * The first key of the first trail (kit/firstKeys.ts): beside the hero, a finger or a key shows the way it has to walk,
 * until the child has walked it once. A file apart, fetched for that trail alone. Gives what draws it over the picture
 * and what stops listening.
 */
export function firstHint(coarse: boolean): { draw(r: SplashRenderer, s: GameState, now: number): void; stop(): void } {
  const keys = new FirstKeys(false);
  keys.with(readPad() ? 'pad' : coarse ? 'touch' : 'keys');
  const finger = (e: PointerEvent) => { if (e.pointerType !== 'mouse') keys.with('touch'); };
  const key = () => { keys.with('keys'); };
  window.addEventListener('pointerdown', finger, true);
  window.addEventListener('keydown', key, true);
  let run: GameState | null = null;
  let way: Way | null = null;
  let x = 0;
  let y = 0;
  return {
    draw(r, s, now) {
      if (s !== run) { run = s; way = null; keys.begin(!selectLevelRecord(useGamificationStore.getState().data, 'stropii', 'u1-1')?.completed); }
      if (!keys.on) return;
      const h = s.hero;
      const need = wayNow(s);
      if (need !== way) { way = need; x = h.x; y = h.y; }
      const size = clamp(r.heroPx, 44, 60);
      // (beside the hero for a way up or down, under or over it for one to the side: never on it, and on the board)
      const hx = r.X(h.x);
      const hy = r.Y(h.y);
      const side = need === 'left' || need === 'right';
      const right = hx + size * 2.4 < r.boxW;
      const under = hy + size * 2 < r.boxH;
      keys.draw(r.surface.ctx, need, side ? clamp(hx, size * 1.5, r.boxW - size * 1.5) : hx + (right ? 1.5 : -1.5) * size, side ? hy + (under ? 1.4 : -1.7) * size : clamp(hy, size * 1.5, r.boxH - size * 1.3), size, now, r.reducedMotion);
      if (way && (way === 'left' ? x - h.x : way === 'right' ? h.x - x : way === 'up' ? y - h.y : h.y - y) > FOUND) keys.did(way);
    },
    stop() { window.removeEventListener('pointerdown', finger, true); window.removeEventListener('keydown', key, true); },
  };
}
