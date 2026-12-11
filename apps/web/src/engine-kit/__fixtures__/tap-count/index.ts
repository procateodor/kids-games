import type { EngineModule } from '@/engine-kit/types';
import logic, { type Action, type Config, type Event, type State } from './logic';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<Config, State, Action, Event>;
