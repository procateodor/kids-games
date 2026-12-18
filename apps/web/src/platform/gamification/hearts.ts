import { HEART_REGEN_MS, MAX_HEARTS } from './constants';
import { toMs, type Clock } from './time';
import type { GamificationData } from './types';

type Hearts = GamificationData['hearts'];

/**
 * Applies the hearts that came back since the refill period started: one every 30 minutes, worked out from the
 * stored timestamp (no timers). A clock set back restarts the current period rather than freezing it.
 */
export function normalizeHearts(h: Hearts, now: Clock): Hearts {
  const t = toMs(now);
  if (h.count >= MAX_HEARTS) return h.count === MAX_HEARTS && h.regenFrom === null ? h : { count: MAX_HEARTS, regenFrom: null };
  const from = h.regenFrom === null || h.regenFrom > t ? t : h.regenFrom;
  const gained = Math.floor((t - from) / HEART_REGEN_MS);
  const count = Math.min(MAX_HEARTS, Math.max(0, h.count) + gained);
  return { count, regenFrom: count >= MAX_HEARTS ? null : from + gained * HEART_REGEN_MS };
}

/** When the next heart arrives (null when full). Pass normalized hearts. */
export const nextHeartAt = (h: Hearts): number | null =>
  h.count >= MAX_HEARTS || h.regenFrom === null ? null : h.regenFrom + HEART_REGEN_MS;

/** When the hearts are full again (null when full). Pass normalized hearts. */
export const fullHeartsAt = (h: Hearts): number | null =>
  h.count >= MAX_HEARTS || h.regenFrom === null ? null : h.regenFrom + (MAX_HEARTS - h.count) * HEART_REGEN_MS;

/** Loses one heart (call on normalized hearts). Losing from full starts the refill clock. */
export function loseHeart(h: Hearts, now: Clock): Hearts {
  if (h.count <= 0) return h;
  return { count: h.count - 1, regenFrom: h.count >= MAX_HEARTS ? toMs(now) : h.regenFrom };
}

/** Gains one heart (call on normalized hearts); the refill clock keeps running unless full. */
export function gainHeart(h: Hearts): Hearts {
  if (h.count >= MAX_HEARTS) return h;
  const count = h.count + 1;
  return { count, regenFrom: count >= MAX_HEARTS ? null : h.regenFrom };
}

export const fullHearts = (): Hearts => ({ count: MAX_HEARTS, regenFrom: null });
