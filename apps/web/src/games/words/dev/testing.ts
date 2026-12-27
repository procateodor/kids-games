/** Helpers of the game's own tests. */
import { configForEndless, configFromLevel } from '../engine/config';
import { createGame, tick, type as typeLetter } from '../engine/game';
import { levelById } from '../engine/levels';
import type { GameConfig, GameEvent, GameState, Round } from '../engine/types';
import type { Difficulty, Locale } from '../../kit/types';
import { bind, type Book } from '../words';
import * as enRounds from '../rounds/en';
import * as roRounds from '../rounds/ro';
import * as enWords from '../words/en';
import * as roWords from '../words/ro';

export const BOOK: Record<Locale, Book> = { ro: bind([roWords, roRounds]), en: bind([enWords, enRounds]) };
export const LEX = { ro: BOOK.ro.lex, en: BOOK.en.lex };
export const configOf = (id: string, locale: Locale = 'ro', seed = 3, help = 0): GameConfig => configFromLevel(levelById(id)!, locale, BOOK[locale].rounds.get(id)!, seed, BOOK[locale].animals, help);
export const level = (id: string, locale: Locale = 'ro', seed = 3, help = 0): GameState => createGame(configOf(id, locale, seed, help), LEX[locale]);
/** A level of these rounds alone. */
export const table = (rounds: readonly Round[], over: Partial<GameConfig> = {}, locale: Locale = 'ro'): GameState => createGame({ ...configOf('u3-1', locale), rounds, ...over }, LEX[locale]);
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
