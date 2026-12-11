import type { Locale } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { messages } from './messages';
import { parseMap } from './parseMap';
import type { NavState } from './types';

/** One sentence for screen readers (doc 06 §4.5); rows and columns counted from 1. */
export function describe(state: NavState, config: NavConfig, locale: Locale): string {
  const m = messages[locale];
  const pm = parseMap(config.map);
  const parts = [m.actor(state.actor.row + 1, state.actor.col + 1), m.goal(pm.goal.kind, pm.goal.row + 1, pm.goal.col + 1)];
  const missing = state.collected.filter((v) => !v).length;
  if (pm.collectibles.length) parts.push(m.carrots(missing));
  if (config.control.mode === 'program') {
    const slots = config.control.slots ?? 0;
    parts.push(state.program.length
      ? m.plan(state.program.length, slots, state.program.map((c) => (c.times > 1 ? `${m.dir[c.dir]} ${m.times(c.times)}` : m.dir[c.dir])).join(', '))
      : m.planEmpty(slots));
    if (state.lastRun?.failedIndex != null) parts.push(m.stopped(state.lastRun.failedIndex + 1));
  }
  return parts.join(' ');
}
