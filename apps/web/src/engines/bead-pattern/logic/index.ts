import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type ModConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, notYetVoice, reduce } from './reducer';
import { solve } from './solver';
import { HELP_VOICE, helpOf, parseToken } from './tokens';
import type { ModAction, ModEvent, ModState } from './types';

export * from './types';
export * from './tokens';
export { shownAt, editableAt, firstWrong, correctCount, notYetVoice } from './reducer';
export { tokenName } from './messages';
export type { ModAnswer, ModFacts } from './solver';

/** The help's line, for levels that draw it after the cord is tied. */
const helpVoices = (config: ModConfig): string[] => {
  const h = config.unitHint === 'after' ? helpOf(config) : null;
  return h ? [HELP_VOICE[h.kind]] : [];
};

const logic: EngineLogic<ModConfig, ModState, ModAction, ModEvent> = {
  id: 'bead-pattern',
  configSchema,
  lint,
  init,
  reduce,
  evaluate,
  solve,
  describe,
  // The engine's own effects (placeholders until sourced, scripts/make-placeholder-sfx.ts) beside the shared ones.
  audio: (config) => ({
    sfx: ['snap', 'wave', 'knot', ...(config.sequence.some((t) => parseToken(t).kind === 'act') ? ['clap', 'stomp'] : [])],
    voice: [
      notYetVoice(config),
      ...(config.checking === 'on-request' ? ['mod.empty'] : []),
      ...(config.decoys.length ? ['mod.wrong-found', 'mod.fits'] : []),
      ...(config.decoys.length > 1 ? ['mod.wrong-found.more'] : []),
      ...helpVoices(config),
      ...(config.sequence.some((t) => parseToken(t).kind === 'act') ? ['mod.say.clap', 'mod.say.stomp'] : []),
    ],
  }),
  anchorPattern: /^(mascot|tie|unit|listen|slot:\d+|tile:\d+)$/,
};
export default logic;
