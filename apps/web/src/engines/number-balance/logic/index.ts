import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type BalanceConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { BalanceAction, BalanceEvent, BalanceState } from './types';

export * from './types';
export * from './sums';
export * from './expression';
export { fits } from './capacity';

const logic: EngineLogic<BalanceConfig, BalanceState, BalanceAction, BalanceEvent> = {
  id: 'number-balance',
  configSchema,
  lint,
  init,
  reduce,
  evaluate,
  solve,
  describe,
  audio: (config) => ({
    sfx: ['drop', 'reject', 'creak', 'balanced', 'found', 'reveal', ...(config.rules.weighing === 'on-request' ? ['weigh'] : [])],
    voice: ['bal.balanced', 'bal.heavier.left', 'bal.heavier.right', 'bal.count.exact', 'bal.found.again', 'bal.found.more', 'bal.weigh.empty',
      ...(config.goal.type === 'balance' ? [] : ['bal.goal.equal'])],
  }),
  anchorPattern: /^(pan:(left|right)|tray|tray:first|equation|found|weigh|mascot|item:[A-Z][A-Z0-9]*)$/,
};
export default logic;
