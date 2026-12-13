import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import logic from '../logic';
import type { SilAction, SilState } from '../logic/types';
import { configSchema, type SilConfig, type SilWord } from '../schema';

export const ROOT = join(import.meta.dirname, '../../../../../..');
export const dir = join(ROOT, 'content/levels/cuvintele-ilincai');
export const ids = Array.from({ length: 15 }, (_, i) => `sil-${String(i + 1).padStart(2, '0')}`);
export const raw = (id: string) => JSON.parse(readFileSync(join(dir, `${id}.json`), 'utf8'));
export const cfgOf = (id: string): SilConfig => configSchema.parse(raw(id).config);
export const types = (s: { events: Array<{ type: string }> }) => s.events.map((e) => e.type);
export const run = (c: SilConfig, actions: SilAction[], from?: SilState) => {
  let s = from ?? logic.init(c);
  for (const a of actions) s = logic.reduce(s, a, c).state;
  return s;
};
export const word = (id: string, syllables: string[], picture: string | null = id) => ({ id, syllables, picture }) as SilWord;
export const cfg = (task: unknown, o: Partial<SilConfig> = {}): SilConfig => configSchema.parse({ theme: 'meadow-morning', case: 'upper', task, ...o });
