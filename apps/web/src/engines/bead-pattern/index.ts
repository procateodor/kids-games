import type { EngineModule } from '@/engine-kit/types';
import logic from './logic';
import type { ModAction, ModEvent, ModState } from './logic/types';
import type { ModConfig } from './schema';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<ModConfig, ModState, ModAction, ModEvent>;
