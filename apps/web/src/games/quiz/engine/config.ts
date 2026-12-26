/**
 * From a level and its dealt questions to the round's settings (D-196). The questions are dealt outside the engine
 * (questions/draw.ts), since they need the language and the bank of facts; the engine only plays them.
 */
import { hashString } from '../../kit/rng';
import type { GameConfig, LevelDef, Question } from './types';

export function configFromLevel(level: LevelDef, questions: readonly Question[], seed: number = hashString(level.id)): GameConfig {
  return { mode: 'adventure', levelId: level.id, seed, questions, need: Math.min(level.need, questions.length), lifelines: level.lifelines, ...(level.extras ? { extras: true } : {}) };
}
