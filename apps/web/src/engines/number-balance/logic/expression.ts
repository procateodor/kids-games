import type { BalanceConfig } from '../schema';
import { onPan, sums } from './sums';
import type { BalanceState, Pan } from './types';

export type Term = { kind: 'number'; value: number } | { kind: 'unknown'; itemId: string; tag?: 'violet' | 'green' } | { kind: 'placeholder' };
export type RibbonSign = 'pending' | '=' | '<' | '>' | 'tilt-left' | 'tilt-right';

/** The ribbon's terms for one pan, in arrival order, locked items first (doc 07 §6). Never a total. */
export function expression(side: Pan, state: BalanceState, config: BalanceConfig): Term[] {
  const items = onPan(state, config, side);
  const ordered = [...items.filter((i) => i.locked), ...items.filter((i) => !i.locked)];
  const terms: Term[] = [];
  let apples = 0;
  const flush = () => { if (apples) { terms.push({ kind: 'number', value: apples }); apples = 0; } };
  for (const i of ordered) {
    if (i.kind === 'unit') { apples++; continue; }
    flush();
    if (i.kind === 'mystery') terms.push(state.status === 'won' ? { kind: 'number', value: i.value } : i.tag ? { kind: 'unknown', itemId: i.id, tag: i.tag } : { kind: 'unknown', itemId: i.id });
    else terms.push({ kind: 'number', value: i.value });                  // a block or a pumpkin shows its number
  }
  flush();
  const exact = config.rules.freeItemsOnPans?.exact;
  const single = config.rules.dropTargets.length === 1 ? config.rules.dropTargets[0] : null;
  if (exact !== undefined && single === side) {
    const free = items.filter((i) => !i.locked).length;
    for (let k = free; k < exact; k++) terms.push({ kind: 'placeholder' });
  }
  if (terms.length === 0) terms.push({ kind: 'placeholder' });
  return terms;
}

/** What stands between the two sides (doc 07 §6). */
export function sign(state: BalanceState, config: BalanceConfig): RibbonSign {
  let d: number | null;
  if (config.rules.weighing === 'on-request') d = state.status === 'won' ? sums(state, config).d : state.lastWeigh ? state.lastWeigh.d : null;
  else { const s = sums(state, config); d = s.left === 0 && s.right === 0 ? null : s.d; }
  if (d === null) return 'pending';
  if (d === 0) return '=';
  if (config.display.equation === 'compare') return d > 0 ? '<' : '>';
  return d > 0 ? 'tilt-right' : 'tilt-left';
}

/**
 * The sign a `heavier` / `lighter` goal asks for, read left to right (D-120): „make the right pan heavier” is `<`.
 * The ribbon shows it, faint, until a weighing settles the real sign; `null` for `balance`.
 */
export function goalSign(config: BalanceConfig): '<' | '>' | null {
  const { type, side } = config.goal;
  if (type === 'balance') return null;
  const rightDown = (type === 'heavier') === (side === 'right');
  return rightDown ? '<' : '>';
}
