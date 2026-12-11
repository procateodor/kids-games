import type { BalanceConfig } from '../schema';
import type { BalanceState, Item, Pan } from './types';

export const itemsById = (config: BalanceConfig) => new Map(config.items.map((i) => [i.id, i]));

export function onPan(state: BalanceState, config: BalanceConfig, pan: Pan): Item[] {
  const byId = itemsById(config);
  return state.order[pan].map((id) => byId.get(id)!).filter(Boolean);
}

export function sums(state: BalanceState, config: BalanceConfig) {
  const sum = (pan: Pan) => onPan(state, config, pan).reduce((a, i) => a + i.value, 0);
  const left = sum('left');
  const right = sum('right');
  return { left, right, d: right - left };
}

export const balanced = (state: BalanceState, config: BalanceConfig) => { const s = sums(state, config); return s.d === 0 && s.left > 0; };

/** θ(d) = sign(d) × 15° × (1 − e^(−|d|/2.5)); positive = right pan down (doc 07 §1). */
export const angleFor = (d: number): number => Math.sign(d) * 15 * (1 - Math.exp(-Math.abs(d) / 2.5));

/** The angle the beam rests at: free on a live level, level on a held scale (and after a win). */
export function restAngle(state: BalanceState, config: BalanceConfig): number {
  if (config.rules.weighing === 'on-request') return 0;
  return angleFor(sums(state, config).d);
}

export const freeOnPans = (state: BalanceState, config: BalanceConfig): Item[] =>
  config.items.filter((i) => !i.locked && state.placement[i.id] !== 'tray');

export const constraintMet = (state: BalanceState, config: BalanceConfig): boolean =>
  config.rules.freeItemsOnPans === null || freeOnPans(state, config).length === config.rules.freeItemsOnPans.exact;

/** Free values on the left, sorted, „|”, those on the right, sorted: "|4,6". */
export function solutionKey(state: BalanceState, config: BalanceConfig): string {
  const vals = (pan: Pan) => config.items.filter((i) => !i.locked && state.placement[i.id] === pan).map((i) => i.value).sort((a, b) => a - b);
  return `${vals('left').join(',')}|${vals('right').join(',')}`;
}
