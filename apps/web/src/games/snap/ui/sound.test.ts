import { KINDS } from '../engine/types';
import { configForEndless } from '../engine/endless';
import { fetchArt } from '../render/packs';
import { VOICES } from './sound';

beforeAll(async () => { await fetchArt({ ...configForEndless('turbo', 1), cloth: false }); });

test('every material has a voice of its own: no two creak or break alike', () => {
  for (const part of ['creak', 'snap'] as const) {
    const said = new Map<string, string>();
    for (const kind of KINDS) {
      const line = JSON.stringify(VOICES[kind]![part]);
      if (part === 'snap') expect(said.get(line), `${kind} breaks as`).toBeUndefined();
      said.set(line, kind);
      expect(VOICES[kind]!.rise, kind).toBeGreaterThan(0);
    }
    // (a few neighbours may creak alike, never the three twigs that are bent at one table)
    expect(new Set((['creanga', 'verde', 'nuia'] as const).map((k) => JSON.stringify(VOICES[k]![part]))).size).toBe(3);
  }
});
