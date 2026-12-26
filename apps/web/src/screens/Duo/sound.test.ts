import { CUES } from '@/platform/audio/band/cues';
import { SOUNDS } from '@/platform/audio/band/sounds';
import { GameSound } from '@/games/kit/sound';
import { DuoSound } from './sound';

type Heard = [name: string, step: unknown];

/** What a cue asks the band for, in place of sounding it. */
function hear(cue: (s: DuoSound) => void): Heard[] {
  const s = new DuoSound(() => 1), heard: Heard[] = [];
  const play = (name: string, o: { step?: number; delay?: number } = {}) => { expect(name in SOUNDS || name in CUES, name).toBe(true); expect(o.delay ?? 0).toBeGreaterThanOrEqual(0); heard.push([name, o.step]); };
  const tune = (name: string, steps: unknown) => { heard.push([name, steps]); };
  Object.assign(s, { play, tune, tone: () => { throw new Error('a bare tone'); }, cue: (_: string, write: (b: object) => void) => write({ play, tune }) });
  cue(s);
  return heard;
}
const voiceOf = (heard: Heard[]) => heard.filter(([name]) => name === 'pipe' || name === 'kalimba');

test('each player has a voice and a call of their own, and it is the same in the lilies', () => {
  expect(voiceOf(hear((s) => s.call('left')))).toEqual([['pipe', [-2, 0]]]);
  expect(voiceOf(hear((s) => s.call('right')))).toEqual([['kalimba', [3, 5]]]);
  expect(voiceOf(hear((s) => s.bloom(1, 'left')))).toEqual([['pipe', 0]]);
  expect(voiceOf(hear((s) => s.bloom(1, 'right')))).toEqual([['kalimba', 5]]);
});

test('the lilies climb a step each, and stay on the five there are', () => {
  for (const [side, from] of [['left', 0], ['right', 5]] as const)
    expect([0, 1, 2, 3, 4, 5, 9].map((n) => voiceOf(hear((s) => s.bloom(n, side)))[0]![1])).toEqual([0, 0, 1, 2, 3, 4, 4].map((k) => from + k));
});

test('no cue of the pond is a bare tone; two claps are two; the feast is the win', () => {
  for (const cue of ['hop', 'clap', 'chosen', 'wind'] as const) expect(hear((s) => s[cue](2)).length, cue).toBeGreaterThan(1);
  expect(hear((s) => s.clap()).map(([name]) => name)).toEqual(['clap', 'clap']);
  const win = vi.spyOn(GameSound.prototype, 'win').mockImplementation(() => {});
  new DuoSound(() => 1).feast();
  expect(win).toHaveBeenCalledTimes(1);
  win.mockRestore();
});
