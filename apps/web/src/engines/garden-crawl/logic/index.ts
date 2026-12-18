import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type CrawlConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { CrawlAction, CrawlEvent, CrawlState } from './types';

export * from './types';
export { bugCell, bugFacing, burrowAt, currentLeaf, leafLabel, startBody } from './reducer';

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
    voice: [
      'grd.oops', 'grd.not-yet', ...(config.endless || config.items.length ? ['grd.power'] : []), ...(config.endless ? ['grd.milestone'] : []),
      ...(config.bugs?.length ? ['grd.bug'] : []), ...(config.buds?.length ? ['grd.bud', 'grd.bloom'] : []), ...(config.burrows?.length ? ['grd.burrow'] : []),
    ],
  }),
  anchorPattern: /^(actor|mascot|board|hud|finish|leaf:\d+|item:\d+|bug:\d+|burrow:\d+|bud:\d+|pad:(up|down|left|right))$/,
  // the endless garden's personal record: how many leaves she ate (D-119); a fixed level keeps none
  record: (state, config) => (config.endless ? state.next : undefined),
};
export default logic;
