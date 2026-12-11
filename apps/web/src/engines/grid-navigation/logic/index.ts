import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type NavConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { NavAction, NavEvent, NavState } from './types';

export * from './types';
export { parseMap } from './parseMap';

const logic: EngineLogic<NavConfig, NavState, NavAction, NavEvent> = {
  id: 'grid-navigation',
  configSchema,
  lint,
  init,
  reduce,
  evaluate,
  solve,
  describe,
  audio: (config) => ({
    sfx: ['hop', 'land', 'bump', 'collect', 'arrive', 'block-add', 'block-remove', 'run', 'step'],
    voice: [
      ...(config.control.speakDirections || config.control.mode === 'direct' ? [...new Set(config.control.palette.map((c) => `nav.dir.${c.dir}`))] : []),
      'nav.bump', 'nav.not-there', 'nav.burrow-closed', 'nav.track-full',
    ],
  }),
  anchorPattern: /^(actor|mascot|goal|track|run|collectible:\d+|cell:\d+,\d+|slot:\d+|command:(up|down|left|right)(\*[2-4])?)$/,
};
export default logic;
