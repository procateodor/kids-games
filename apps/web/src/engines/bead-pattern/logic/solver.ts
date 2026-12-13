import type { SolveResult } from '@/engine-kit/types';
import type { ModConfig } from '../schema';
import { answerPositions, inferPeriod } from './tokens';
import type { ModAction } from './types';

export interface ModAnswer { at: number; token: string; tile: number }
export interface ModFacts { period: number | null; answers: ModAnswer[] }

/**
 * Fills every place the child changes, left to right, with the first unused tray tile that holds its token; a decoy
 * is tapped off first; on-request levels end with „Leagă!”. Facts: the period the visible beads show (games plan
 * §2.C, `{ period, answers }`; null for `given` levels) and the answers with the tiles the script uses.
 */
export function solve(config: ModConfig): SolveResult<ModAction> & { facts: ModFacts } {
  const used = new Set<number>();
  const answers: ModAnswer[] = [];
  const script: ModAction[] = [];
  let solvable = answerPositions(config).length > 0;
  for (const at of answerPositions(config)) {
    const token = config.sequence[at]!;
    const tile = config.tray.findIndex((t, i) => t === token && !used.has(i));
    if (tile < 0) { solvable = false; continue; }
    used.add(tile);
    answers.push({ at, token, tile });
    if (config.decoys.some((d) => d.at === at)) script.push({ type: 'clear', at });
    script.push({ type: 'place', tile, at });
  }
  if (config.checking === 'on-request') script.push({ type: 'tie' });
  return { solvable, facts: { period: config.rule === 'repeat' ? inferPeriod(config) : null, answers }, script };
}
