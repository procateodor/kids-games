import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type CrawlConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { CrawlAction, CrawlEvent, CrawlState } from './types';

export * from './types';
export { currentLeaf, leafLabel, startBody } from './reducer';

const logic: EngineLogic<CrawlConfig, CrawlState, CrawlAction, CrawlEvent> = {
  id: 'garden-crawl',
  configSchema,
  lint,
  init,
  reduce,
  evaluate,
  solve,
  describe,
  audio: (config) => ({
    sfx: ['munch', 'bump', 'curl', 'power', ...(config.endless || config.items.some((i) => i.kind === 'gift') ? ['gift'] : [])],
    voice: ['grd.oops', 'grd.not-yet', ...(config.endless || config.items.length ? ['grd.power'] : []), ...(config.endless ? ['grd.milestone'] : [])],
  }),
  anchorPattern: /^(actor|mascot|board|hud|finish|leaf:\d+|item:\d+|pad:(up|down|left|right))$/,
};
export default logic;
