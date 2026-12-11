import type { EngineModule } from '@/engine-kit/types';
import logic from './logic';
import type { NavAction, NavEvent, NavState } from './logic/types';
import type { NavConfig } from './schema';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<NavConfig, NavState, NavAction, NavEvent>;
