import type { EngineLogic } from '@/engine-kit/types';
import { configSchema, type SilConfig } from '../schema';
import { describe } from './describe';
import { lint } from './lint';
import { evaluate, init, reduce } from './reducer';
import { solve } from './solver';
import type { SilAction, SilEvent, SilState } from './types';
import { syllableVoice, wordVoice } from './words';

export * from './types';
export * from './words';
export * from './task';
export type { SilFacts } from './solver';

/** Every word a level shows, and so every word Ilinca may say. */
const wordsOf = (c: SilConfig) => {
  const t = c.task;
  return t.mode === 'first' || t.mode === 'odd' ? t.options : t.mode === 'build' || t.mode === 'chain' ? t.words : [t.word];
};

const logic: EngineLogic<SilConfig, SilState, SilAction, SilEvent> = {
  id: 'syllable-words',
  configSchema,
  lint,
  init,
  reduce,
  evaluate,
  solve,
  describe,
  // The engine's own effects (placeholders until sourced, scripts/make-placeholder-sfx.ts) beside the shared ones.
  audio: (config) => {
    const t = config.task;
    const syllables = new Set<string>(wordsOf(config).flatMap((w) => w.syllables));
    if (t.mode === 'build' || t.mode === 'chain') t.tray.forEach((s) => syllables.add(s));
    if (t.mode === 'first') syllables.add(t.syllable);
    return {
      sfx: ['clap', 'grow', 'snip', 'nibble'],
      voice: [
        'sil.not-yet', 'sil.success',
        ...(t.mode === 'count' ? ['sil.clap'] : []),
        ...((t.mode === 'build' || t.mode === 'chain') && t.checking === 'on-request' ? ['sil.read', 'sil.empty'] : []),
        ...(t.mode === 'odd' ? ['sil.odd.same'] : []),
        ...(t.mode === 'chain' ? ['sil.chain'] : []),
        ...(t.mode === 'build' && t.words.length > 1 ? ['sil.found.again'] : []),
        ...(t.mode === 'split' ? ['sil.read', 'sil.cut'] : []),
        ...wordsOf(config).map((w) => wordVoice(w.id)),
        ...[...syllables].map(syllableVoice),
      ],
    };
  },
  anchorPattern: /^(mascot|read|clap|picture:\d+|choice:\d+|slot:\d+|tile:\d+|gap:\d+)$/,
};
export default logic;
