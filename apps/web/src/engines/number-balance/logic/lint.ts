import type { LevelEnvelope } from '@/engine-kit/types';
import type { BalanceConfig } from '../schema';
import { fits } from './capacity';
import { expression } from './expression';
import { init } from './reducer';
import { solve } from './solver';

const EARLY = ['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare'];

/** Checks the schema cannot express, including the two curriculum rules that use the envelope (doc 07 §3). */
export function lint(config: BalanceConfig, level?: LevelEnvelope): string[] {
  const p: string[] = [];
  const ids = config.items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) p.push('duplicate item ids');
  for (const i of config.items) {
    if (i.kind === 'unit' && i.value !== 1) p.push(`${i.id}: a unit whose value is not 1`);
    if (i.locked && i.at === 'tray') p.push(`${i.id}: a locked item in the tray`);
    if (!i.locked && i.at !== 'tray' && !config.rules.dropTargets.includes(i.at)) p.push(`${i.id}: a free item on a pan that is not a drop target`);
    if (i.kind === 'mystery' && (!i.locked || i.value > 10 || config.rules.weighing === 'on-request')) p.push(`${i.id}: mystery rules`);
  }
  for (const pan of ['left', 'right'] as const) {
    const on = config.items.filter((i) => i.at === pan);
    if (!config.rules.dropTargets.includes(pan) && on.length === 0) p.push(`${pan}: not a drop target and empty`);
    if (!fits(on)) p.push(`${pan}: the starting pan does not fit`);
  }
  if (config.goal.distinctSolutions > 1 && (!config.rules.freeItemsOnPans || config.rules.weighing === 'live')) p.push('several solutions need an exact rule and on-request weighing');
  const tray = config.items.filter((i) => i.at === 'tray').length;
  if (tray > (config.rules.weighing === 'live' ? 10 : 9)) p.push(`too many tray items (${tray})`);
  if (config.display.equation !== 'none') {
    const s = init(config);
    const terms = expression('left', s, config).length + expression('right', s, config).length;
    if (terms > 5) p.push(`the ribbon has ${terms} terms (at most 5)`);
  }
  if (level) {
    const grades = level.grades as string[];
    if (config.display.equation === 'compare' && grades.some((g) => EARLY.includes(g))) p.push('„compare” ribbon on a preschool or clasa pregătitoare level');
    if (config.display.equation !== 'none' && grades.every((g) => g.startsWith('prescolar'))) p.push('a ribbon on an all-preschool level');
  }
  if (p.length === 0) {
    const r = solve(config);
    if (r.facts.solutions < config.goal.distinctSolutions) p.push(`fewer solutions (${r.facts.solutions}) than distinctSolutions`);
  }
  return p;
}
