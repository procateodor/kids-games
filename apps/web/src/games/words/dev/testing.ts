/** Helpers of the game's own tests. */
import { configForEndless, configFromLevel } from '../engine/config';
import { createGame, tick, type as typeLetter } from '../engine/game';
import { levelById } from '../engine/levels';
import { Lexicon, readWords } from '../engine/lexicon';
import type { GameEvent, GameState } from '../engine/types';
import type { Difficulty, Locale } from '../../kit/types';
import * as en from '../words/en';
import * as ro from '../words/ro';

export const LEX: Record<Locale, Lexicon> = { ro: new Lexicon(readWords(ro.COMMON), readWords(ro.ALSO)), en: new Lexicon(readWords(en.COMMON), readWords(en.ALSO)) };
export const level = (id: string, locale: Locale = 'ro', seed = 3): GameState => createGame(configFromLevel(levelById(id)!, locale, seed), LEX[locale]);
export const crate = (d: Difficulty = 'classic', locale: Locale = 'ro', seed = 3): GameState => createGame(configForEndless(d, locale, seed), LEX[locale]);
/** Runs so many steps and returns what happened. */
export function run(s: GameState, steps: number): GameEvent[] {
  const all = s.events.splice(0);
  for (let i = 0; i < steps; i++) { all.push(...tick(s)); }
  return all;
}
/** Until the crate lies still and its words are known. */
export function rest(s: GameState): GameEvent[] { const all: GameEvent[] = []; for (let i = 0; i < 900 && (!s.lying || s.popped.length || s.coming.length); i++) all.push(...run(s, 1)); return all; }
export const typed = (s: GameState, word: string): boolean => [...word].every((c) => typeLetter(s, c));
