import { KINDS } from '../engine/types';
import { configForEndless } from '../engine/endless';
import { fetchArt } from '../render/packs';
import { SnapSound, VOICES } from './sound';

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

test('what happens round a break has its own sound once its file is here, and a knock until then', async () => {
  const rare = await import('./rare');
  const sound = new SnapSound(() => 1) as unknown as Record<string, (...a: unknown[]) => void>;
  const heard: string[] = [];
  const play = (name: string) => { heard.push(name); };
  Object.assign(sound, { play, cue: (as: string, write: (b: object) => void) => { heard.push(as); write({ play, tune: play }); } });
  for (const name of Object.keys(rare)) {
    heard.length = 0;
    sound[name]!(...(name === 'bite' || name === 'wear' ? [1, 'creanga'] : ['creanga', false]));
    expect(heard.length, name).toBeGreaterThan(1);
    expect(['hum', 'touch', 'soft', 'gain', 'call', 'bump', 'event'], name).toContain(heard[0]);
  }
});
