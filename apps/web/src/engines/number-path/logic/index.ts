import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type PathConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { landings } from './path';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { PathAction, PathEvent, PathState } from './types';

export * from './types';
export * from './path';

/** Every number this level can make Țup say: the stones, the tiles and decoys, or every landing of every jump. */
export function spokenNumbers(config: PathConfig): number[] {
  const task = config.task;
  const values = task.mode === 'fill'
    ? [...task.stones, ...task.tray, ...task.decoys.map((d) => d.shows)]
    : task.jumps.flatMap((j) => landings(task, j).landed);
  return [...new Set(values)].sort((a, b) => a - b);
}

const logic: EngineLogic<PathConfig, PathState, PathAction, PathEvent> = {
  id: 'number-path',
  configSchema,
  lint,
  init,
  reduce,
  evaluate,
  solve,
  describe,
  // The engine's own effects (placeholders until sourced, scripts/make-placeholder-sfx.ts) beside the shared ones.
  audio: (config) => ({
    sfx: ['hop', 'splash', 'wobble', 'crunch'],
    voice: [
      ...spokenNumbers(config).map((v) => `sir.num.${v}`),
      ...(config.task.mode === 'jump'
        ? ['sir.overshoot', ...(config.task.distinctSolutions > 1 ? ['sir.found.again'] : []), ...(config.task.frog !== undefined ? ['sir.frog'] : [])]
        : ['sir.not-yet', ...(config.task.checking === 'on-request' ? ['sir.empty'] : []), ...(config.task.decoys.length ? ['sir.wrong-stone'] : [])]),
    ],
  }),
  anchorPattern: /^(mascot|goal|check|frog|stone:\d+|tile:\d+|jump:\d+)$/,
};
export default logic;
