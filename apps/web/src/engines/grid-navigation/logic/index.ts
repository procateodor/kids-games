import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type NavConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { NavAction, NavEvent, NavState } from './types';

export * from './types';
export { parseMap } from './parseMap';
export { countTraps } from './solver';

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
      // D-120: the twists' lines, only on the levels that have them
      ...(config.map.some((r) => r.includes('K')) ? ['nav.key', 'nav.gate-closed'] : []),
      ...(config.map.some((r) => r.includes('P')) ? ['nav.puddle'] : []),
      ...(config.hedgehogs ? ['nav.hedgehog'] : []),
    ],
  }),
  anchorPattern: /^(actor|mascot|goal|track|run|key|gate:\d+|hedgehog:\d+|collectible:\d+|cell:\d+,\d+|slot:\d+|command:(up|down|left|right)(\*[2-4])?)$/,
};
export default logic;
