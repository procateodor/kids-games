import type { Locale } from '@/engine-kit/types';
import type { BalanceConfig } from '../schema';
import { messages } from './messages';
import { onPan, sums } from './sums';
import type { BalanceState } from './types';

/** One sentence for screen readers (doc 07 §4.4). A sack's side has no total until it is revealed; a heavier /
 *  lighter goal is said last (D-120). */
export function describe(state: BalanceState, config: BalanceConfig, locale: Locale): string {
  const m = messages[locale];
  const parts: string[] = [];
  for (const side of ['left', 'right'] as const) {
    const items = onPan(state, config, side);
    if (!items.length) { parts.push(m.empty(side)); continue; }
    const apples = items.filter((i) => i.kind === 'unit').length;
    const words = [
      ...items.filter((i) => i.kind === 'pumpkin').map((i) => m.pumpkin(i.value)),
      ...items.filter((i) => i.kind === 'mystery').map((i) => (i.tag ? m.sackTag(i.tag) : m.sack)),
      ...items.filter((i) => i.kind === 'block').map((i) => m.block(i.value)),
      ...(apples ? [m.apple(apples)] : []),
    ];
    const hidden = items.some((i) => i.kind === 'mystery') && state.status !== 'won';
    parts.push(m.pan(side, words.join(m.and), hidden ? null : items.reduce((a, i) => a + i.value, 0)));
  }
  const s = sums(state, config);
  if (config.rules.weighing === 'on-request' && state.status !== 'won' && !state.lastWeigh) parts.push(m.waiting);
  else {
    const d = config.rules.weighing === 'on-request' && state.lastWeigh ? state.lastWeigh.d : s.d;
    if (d === 0 && s.left > 0) parts.push(m.level);
    else if (d !== 0) parts.push(m.heavier(d > 0 ? 'right' : 'left'));
  }
  const { type, side } = config.goal;
  if (type !== 'balance' && side) parts.push(m.goal(type, side));
  return parts.join(' ');
}
