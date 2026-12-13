import type { EngineModule } from '@/engine-kit/types';
import logic from './logic';
import type { CrawlAction, CrawlEvent, CrawlState } from './logic/types';
import type { CrawlConfig } from './schema';
import { Scene } from './view/Scene';

export default { ...logic, Scene } satisfies EngineModule<CrawlConfig, CrawlState, CrawlAction, CrawlEvent>;
