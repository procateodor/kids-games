import type { CharacterDef } from './types';

export type { CharacterArt, CharacterDef } from './types';

/**
 * Mascots are discovered, not listed (like engines, doc 05 §5): every `<id>.character.ts(x)` file of this folder is
 * one mascot. The registration files are tiny; a mascot that is not on the first screens loads its drawing lazily.
 */
const found = import.meta.glob<CharacterDef>('./*.character.{ts,tsx}', { eager: true, import: 'default' });
const defs = new Map<string, CharacterDef>(Object.values(found).map((d) => [d.id, d]));

/** The mascot drawn for an id that has no registration: Țup, never an error (a game file names its mascot freely). */
export const FALLBACK_CHARACTER = 'tup';

export const characterIds = (): string[] => [...defs.keys()];
export const hasCharacter = (id: string): boolean => defs.has(id);
export const getCharacter = (id: string): CharacterDef => defs.get(id) ?? defs.get(FALLBACK_CHARACTER)!;
