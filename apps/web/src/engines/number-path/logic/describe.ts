import type { Locale } from '@/engine-kit/types';
import type { PathConfig } from '../schema';
import { messages } from './messages';
import { dirOf, ruleOf, shownAt } from './path';
import type { PathState } from './types';

/** What the scene shows, for screen readers (doc 19 §5.4): the row of stones, or Țup's last jump. */
export function describe(state: PathState, config: PathConfig, locale: Locale): string {
  const m = messages[locale];
  const task = config.task;
  if (task.mode === 'fill' && state.mode === 'fill') {
    const list = task.stones.map((_, i) => shownAt(state, task, i) ?? m.empty).join(', ');
    if (state.status === 'won') {
      const rule = ruleOf(task);
      return rule === 'step' ? m.crossed(list) : `${m.crossed(list)} ${m[rule]}`;
    }
    return state.mark === null ? m.row(list) : `${m.row(list)} ${m.mark(state.mark + 1)}`;
  }
  if (task.mode === 'jump' && state.mode === 'jump') {
    const last = state.last;
    if (state.status === 'won' && last) return m.won(last.size);
    const parts = [m.start(task.from, task.target)];
    if (task.frog !== undefined) parts.push(m.frog(task.frog));
    if (last) {
      parts.push(m.landed(last.size, last.landed.join(', ') || String(task.from), dirOf(task) < 0));
      if (last.outcome === 'overshoot') parts.push(m.overshoot);
      else if (last.outcome === 'frog') parts.push(m.woke(task.frog!));
      else if (last.outcome === 'again') parts.push(m.again(last.size));
      else parts.push(m.exact);
    }
    if (task.distinctSolutions > 1) parts.push(m.found(state.found.length, task.distinctSolutions));
    return parts.join(' ');
  }
  return '';
}
