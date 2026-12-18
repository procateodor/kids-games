import type { SolveResult } from '@/engine-kit/types';
import type { ModConfig } from '../schema';
import { answerPositions, helpOf, inferPeriod } from './tokens';
import type { ModAction } from './types';

export interface ModAnswer { at: number; token: string; tile: number }
/** `layers` (D-120): the shapes' and the colours' own periods, for `layers` levels only. */
export type ModFacts = { period: number | null; answers: ModAnswer[]; layers?: { shape: number; color: number } };

/**
 * Fills every place the child changes, left to right, with the first unused tray tile that holds its token; a decoy
 * is tapped off first; on-request levels end with „Leagă!”. Facts: the period the visible beads show (games plan
 * §2.C, `{ period, answers }`; null for the rules other than `repeat`) and the answers with the tiles the script
 * uses; `layers` levels add the shapes' and the colours' periods.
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
  const facts: ModFacts = { period: config.rule === 'repeat' ? inferPeriod(config) : null, answers };
  const h = helpOf(config);
  if (h?.kind === 'layers') facts.layers = { shape: h.shape, color: h.color };
  return { solvable, facts, script };
}
