import type { EngineModule } from '@/engine-kit/types';
import logic from './logic';
import type { BalanceAction, BalanceEvent, BalanceState } from './logic/types';
import type { BalanceConfig } from './schema';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<BalanceConfig, BalanceState, BalanceAction, BalanceEvent>;
