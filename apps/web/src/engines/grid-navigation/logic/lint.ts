import type { LevelEnvelope } from '@/engine-kit/types';
import type { NavConfig } from '../schema';
import { cmdKey } from './types';
import { countTraps, solve } from './solver';

/** Checks the schema cannot express (doc 06 §3, D-120); the envelope is unused by this engine. */
export function lint(config: NavConfig, _level?: LevelEnvelope): string[] {
  const problems: string[] = [];
  const m = config.map;
  if (m.some((r) => r.length !== m[0]!.length)) problems.push('rows of different lengths');
  const all = m.join('');
  if ((all.match(/S/g) ?? []).length !== 1) problems.push('not exactly one S');
  if ((all.match(/[GH]/g) ?? []).length !== 1) problems.push('not exactly one of G/H');
  const keys = (all.match(/K/g) ?? []).length;
  if (keys > 1) problems.push('more than one key');
  if (all.includes('D') && keys === 0) problems.push('gate without a key');
  if (keys > 0 && !all.includes('D')) problems.push('key without a gate');
  const { mode, slots, palette } = config.control;
  if (mode === 'program' && slots === null) problems.push('slots null in program mode');
  if (mode === 'direct' && slots !== null) problems.push('slots set in direct mode');
  const cmds = palette.map(cmdKey);
  if (new Set(cmds).size !== cmds.length) problems.push('duplicate palette entries');
  if (config.rules.collectAllBeforeGoal && !all.includes('C')) problems.push('collectAllBeforeGoal true with no C');
  if (mode === 'direct' && palette.some((c) => c.times > 1)) problems.push('times > 1 in direct mode');
  problems.push(...hedgehogProblems(config));
  if (problems.length === 0) {
    const r = solve(config);
    if (r.solvable && 'minCommands' in r.facts && mode === 'program' && (slots ?? 0) < r.facts.minCommands) problems.push(`slots (${slots}) < minimum commands (${r.facts.minCommands})`);
    // direct mode keeps every move: no reachable spot may cut Țup off from the goal (a mistake is always a gentle retry)
    if (r.solvable && mode === 'direct' && countTraps(config) > 0) problems.push('a reachable state from which the goal is out of reach');
  }
  return problems;
}

/** A hedgehog walks on grass tiles only, along a chain of neighbouring cells, each once; two never share a cell. */
function hedgehogProblems(config: NavConfig): string[] {
  const problems: string[] = [];
  const taken = new Set<string>();
  config.hedgehogs?.forEach(({ route }, n) => {
    const mine = new Set<string>();
    route.forEach(([c, r], i) => {
      if (config.map[r]?.[c] !== '.') problems.push(`hedgehog ${n}: route cell ${c},${r} is not a grass tile`);
      const prev = route[i - 1];
      if (prev && Math.abs(prev[0] - c) + Math.abs(prev[1] - r) !== 1) problems.push(`hedgehog ${n}: route is not a chain of neighbouring cells`);
      if (mine.has(`${c},${r}`)) problems.push(`hedgehog ${n}: route visits ${c},${r} twice`);
      else if (taken.has(`${c},${r}`)) problems.push(`hedgehogs share the cell ${c},${r}`);
      mine.add(`${c},${r}`);
    });
    mine.forEach((k) => taken.add(k));
  });
  return problems;
}
