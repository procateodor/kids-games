import type { EngineModule } from '@/engine-kit/types';
import logic from './logic';
import type { SilAction, SilEvent, SilState } from './logic/types';
import type { SilConfig } from './schema';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<SilConfig, SilState, SilAction, SilEvent>;
