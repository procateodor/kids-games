import type { LevelEnvelope } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { cmdKey } from './types';
import { solve } from './solver';

/** Checks the schema cannot express (doc 06 §3); the envelope is unused by this engine. */
export function lint(config: NavConfig, _level?: LevelEnvelope): string[] {
  const problems: string[] = [];
  const m = config.map;
  if (m.some((r) => r.length !== m[0]!.length)) problems.push('rows of different lengths');
  const all = m.join('');
  if ((all.match(/S/g) ?? []).length !== 1) problems.push('not exactly one S');
  if ((all.match(/[GH]/g) ?? []).length !== 1) problems.push('not exactly one of G/H');
  const { mode, slots, palette } = config.control;
  if (mode === 'program' && slots === null) problems.push('slots null in program mode');
  if (mode === 'direct' && slots !== null) problems.push('slots set in direct mode');
  const keys = palette.map(cmdKey);
  if (new Set(keys).size !== keys.length) problems.push('duplicate palette entries');
  if (config.rules.collectAllBeforeGoal && !all.includes('C')) problems.push('collectAllBeforeGoal true with no C');
  if (mode === 'direct' && palette.some((c) => c.times > 1)) problems.push('times > 1 in direct mode');
  if (problems.length === 0 && mode === 'program') {
    const r = solve(config);
    if (r.solvable && 'minCommands' in r.facts && (slots ?? 0) < r.facts.minCommands) problems.push(`slots (${slots}) < minimum commands (${r.facts.minCommands})`);
  }
  return problems;
}
