import type { EngineModule } from '@/engine-kit/types';
import logic from './logic';
import type { PathAction, PathEvent, PathState } from './logic/types';
import type { PathConfig } from './schema';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<PathConfig, PathState, PathAction, PathEvent>;
