import type { SolveResult } from '@/engine-kit/types';
import type { BalanceConfig } from '../schema';
import { fits } from './capacity';
import { meets } from './sums';
import type { BalanceAction, Item } from './types';

export interface BalFacts { solutions: number; examples: Array<{ left: number[]; right: number[]; total: number }> }

/**
 * Enumerates every assignment of free items to the tray or a drop-target pan, keeps the ones that meet the goal
 * (balanced, or heavier / lighter, D-120) and the constraint and fit, de-duplicated by solution key (doc 07 §4.5).
 * Port of `solveBal` in tools/build-levels.mjs. `total` of an example is the left pan's.
 */
export function solve(config: BalanceConfig): SolveResult<BalanceAction> & { facts: BalFacts } {
  const free = config.items.filter((i) => !i.locked);
  const options = ['tray', ...config.rules.dropTargets] as const;
  const base = options.length;
  const total = base ** free.length;
  const keys = new Map<string, { place: Record<string, string>; left: number[]; right: number[]; total: number }>();
  for (let n = 0; n < total; n++) {
    const place: Record<string, string> = {};
    let x = n;
    for (const it of free) { place[it.id] = options[x % base]!; x = Math.floor(x / base); }
    const at = (i: Item) => (i.locked ? i.at : place[i.id]);
    const left = config.items.filter((i) => at(i) === 'left');
    const right = config.items.filter((i) => at(i) === 'right');
    const sum = (a: Item[]) => a.reduce((s, i) => s + i.value, 0);
    if (!meets(config.goal, sum(left), sum(right))) continue;
    const onPans = free.filter((i) => place[i.id] !== 'tray').length;
    if (config.rules.freeItemsOnPans && onPans !== config.rules.freeItemsOnPans.exact) continue;
    if (!fits(left) || !fits(right)) continue;
    const fl = left.filter((i) => !i.locked).map((i) => i.value).sort((a, b) => a - b);
    const fr = right.filter((i) => !i.locked).map((i) => i.value).sort((a, b) => a - b);
    const k = `${fl.join(',')}|${fr.join(',')}`;
    if (!keys.has(k)) keys.set(k, { place, left: fl, right: fr, total: sum(left) });
  }
  // A heavier / lighter goal is met the moment the pans pass it (D-120), so the first example must be the nearest one:
  // the fewest items moved from where they start; a replay then ends on it, not on a state beyond it. Balance goals keep
  // the enumeration's order (their stored facts are unchanged).
  const moved = (s: { place: Record<string, string> }) => free.filter((i) => s.place[i.id] !== i.at).length;
  const sols = config.goal.type === 'balance' ? [...keys.values()] : [...keys.values()].sort((a, b) => moved(a) - moved(b));
  const script: BalanceAction[] = [];
  const current: Record<string, string> = Object.fromEntries(free.map((i) => [i.id, i.at]));
  for (const s of sols.slice(0, config.goal.distinctSolutions)) {
    for (const it of free) if (current[it.id] !== 'tray' && s.place[it.id] === 'tray') { script.push({ type: 'place', itemId: it.id, to: 'tray' }); current[it.id] = 'tray'; }
    for (const it of free) if (s.place[it.id] !== 'tray' && current[it.id] !== s.place[it.id]) {
      script.push({ type: 'place', itemId: it.id, to: s.place[it.id] as 'left' | 'right' }); current[it.id] = s.place[it.id]!;
    }
    if (config.rules.weighing === 'on-request') script.push({ type: 'weigh' });
    if (config.goal.distinctSolutions > 1) for (const it of free) current[it.id] = 'tray';
  }
  return {
    solvable: sols.length >= config.goal.distinctSolutions,
    facts: { solutions: sols.length, examples: sols.slice(0, 6).map(({ left, right, total: t }) => ({ left, right, total: t })) },
    script,
  };
}
