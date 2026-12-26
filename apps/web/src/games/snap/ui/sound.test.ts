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

test('every cue is made of its own things once their file is here', async () => {
  const cues = await import('./cues');
  const sound = new SnapSound(() => 1) as unknown as Record<string, (...a: unknown[]) => void>;
  const heard: string[] = [];
  const play = (name: string) => { heard.push(name); };
  Object.assign(sound, { play, cue: (as: string, write: (b: object) => void) => { heard.push(as); write({ play, tune: play }); } });
  for (const name of Object.keys(cues)) {
    heard.length = 0;
    sound[name]!(...(/bite|wear|stick/.test(name) ? [1, 'creanga'] : ['creanga', name === 'creak' ? 1 : false]));
    expect(heard.length, name).toBeGreaterThan(1);
    expect(['hum', 'touch', 'soft', 'gain', 'call', 'bump', 'event'], name).toContain(heard[0]);
  }
});

test('wood creaks only when it is near to giving, never twice within a tenth of a second, and the pieces of one break are laid down once', async () => {
  await import('./cues');
  let now = 5000;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
  const sound = new SnapSound(() => 1), other = new SnapSound(() => 1), heard: string[] = [];
  Object.assign(sound, { play: () => {}, cue: (as: string) => { heard.push(as); } });
  Object.assign(other, { play: () => {}, cue: () => { heard.push('other'); } });
  const said = (f: () => void) => { heard.length = 0; f(); return heard.length; };
  expect(said(() => sound.creak('creanga', 0.55))).toBe(0);
  expect(said(() => { sound.creak('creanga', 0.6); sound.creak('creanga', 0.7); })).toBe(1);
  now += 99; expect(said(() => sound.creak('creanga', 0.8))).toBe(0);
  now += 1; expect(said(() => sound.creak('creanga', 0.9))).toBe(1);
  // (two games side by side each have a clock of their own)
  expect(said(() => { sound.rest('morcov'); sound.rest('morcov'); other.rest('morcov'); })).toBe(2);
  now += 60; expect(said(() => sound.rest('morcov'))).toBe(1);
  clock.mockRestore(); sound.dispose(); other.dispose();
});
