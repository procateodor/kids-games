/*
 * Any cue of any game, or any sound of the band, written to a wav without a browser (D-259): the app's own classes play on a
 * context that adds the samples up itself, so what is written is what a loudspeaker would be given.
 *
 *   npx tsx scripts/sound-studio.ts snake eat 3                      → eat.wav        (from apps/web; numbers, true, words or JSON are the arguments)
 *   npx tsx scripts/sound-studio.ts snake eat 3 --out /tmp/a.wav --times 5 --every 0.4 --seed 7 --volume 0.8
 *   npx tsx scripts/sound-studio.ts band crunch '{"pitch":0.8,"strong":1}'      a sound or a cue of the band (band/sounds.ts, band/cues.ts)
 *   npx tsx scripts/sound-studio.ts snake                            → every cue of the game, one after another, a line for each with its place
 *   npx tsx scripts/sound-studio.ts --list                           the names there are
 * `kit` are the cues all games share, `profile` the dressing up, `duo` the pond for two.
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const RATE = 48000;

class Param {
  steps: [kind: 'set' | 'target', value: number, at: number, ease: number][] = [];
  value: number;
  /** What it was before anything was asked of it. */
  private first?: number;
  constructor(v: number) { this.value = v; }
  setValueAtTime(v: number, t: number) { this.first ??= this.value; this.steps.push(['set', v, t, 0]); this.value = v; }
  setTargetAtTime(v: number, t: number, ease: number) { this.first ??= this.value; this.steps.push(['target', v, t, ease]); this.value = v; }
  /** The value over `n` samples from `from`. */
  line(from: number, n: number): Float32Array {
    const out = new Float32Array(n), steps = [...this.steps].sort((a, b) => a[2] - b[2]), first = this.first ?? this.value;
    let v = first, target = first, ease = 0, k = 0;
    for (let i = 0; i < n; i++) {
      const t = from + i / RATE;
      while (k < steps.length && steps[k]![2] <= t) { const [kind, to, , e] = steps[k++]!; target = to; ease = e; if (kind === 'set') v = to; }
      if (v !== target) v = target + (v - target) * Math.exp(-1 / (RATE * ease));
      out[i] = v;
    }
    return out;
  }
}
class Gain { gain = new Param(1); to: unknown = null; connect(n: unknown) { this.to = n; return n; } disconnect() {} }
class Source { playbackRate = { value: 1 }; buffer: { data: Float32Array; rate: number } | null = null; out: Gain | null = null; from = 0; to = 0; connect(n: Gain) { this.out = n; return n; } start(t: number) { this.from = t; } stop(t: number) { this.to = t; } }
class Desk {
  static last: Desk;
  state = 'running'; currentTime = 0; destination = {}; sources: Source[] = [];
  constructor() { Desk.last = this; }
  createGain() { return new Gain(); }
  createBufferSource() { const s = new Source(); this.sources.push(s); return s; }
  createBuffer(_: number, length: number, rate: number) { const data = new Float32Array(length); return { data, rate, length, copyToChannel(x: Float32Array) { data.set(x); }, getChannelData: () => data }; }
  resume() { return Promise.resolve(); } suspend() { return Promise.resolve(); } close() { return Promise.resolve(); }
  mix(seconds: number): Float32Array {
    const out = new Float32Array(Math.ceil(seconds * RATE));
    for (const s of this.sources) {
      const n = Math.min(Math.ceil((s.to - s.from) * RATE), out.length - Math.round(s.from * RATE));
      if (n <= 0) continue;
      const g = new Float32Array(n).fill(1);
      // its own gain, its cue's, the master's
      for (let at: unknown = s.out; at instanceof Gain; at = at.to) at.gain.line(s.from, n).forEach((v, i) => { g[i]! *= v; });
      const { data, rate } = s.buffer!, k = (rate * s.playbackRate.value) / RATE, from = Math.round(s.from * RATE);
      for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), a = data[j] ?? 0; out[from + i]! += (a + ((data[j + 1] ?? 0) - a) * (p - j)) * g[i]!; }
    }
    return out;
  }
}
/** A page for what a game's drawings bring along: whatever is asked of it is there and does nothing. */
const nothing: object = new Proxy(function none() {}, { get: (_, k) => (k === 'visibilityState' ? 'visible' : k === 'hidden' ? false : k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : nothing), apply: () => nothing, construct: () => nothing });
let clock = 1e6;
Object.assign(globalThis, { window: globalThis, AudioContext: Desk, document: nothing });
if (!globalThis.addEventListener) Object.assign(globalThis, { addEventListener() {}, removeEventListener() {} });
Object.defineProperty(globalThis.performance, 'now', { value: () => clock, configurable: true });

const SRC = join(import.meta.dirname, '../src');
type Cues = Record<string, (...a: unknown[]) => void> & { unlock(): void; dispose(): void };
export type Asked = [at: number, cue: string, ...args: unknown[]];
const load = async (file: string) => (await import(join(SRC, file))) as Record<string, unknown>;
export const games = () => readdirSync(join(SRC, 'games')).filter((g) => { try { return readdirSync(join(SRC, 'games', g, 'ui')).includes('sound.ts'); } catch { return false; } });

/** The class that speaks for `who`, and its cues' names. */
export async function voiceOf(who: string): Promise<{ make: (level: () => number) => Cues; cues: string[] }> {
  const { Player } = await load('platform/audio/player.ts') as { Player: new (l: () => number) => object };
  type Made = new (l: () => number) => Cues;
  if (who === 'band') {
    const { SOUNDS } = await load('platform/audio/band/sounds.ts'), { CUES } = await load('platform/audio/band/cues.ts');
    const cues = [...Object.keys(SOUNDS as object), ...Object.keys(CUES as object)];
    return { cues, make: (l) => { const p = new (Player as Made)(l); return new Proxy(p, { get: (t, k) => (cues.includes(k as string) ? (o?: object) => (t as unknown as { play(n: string, o?: object): void }).play(k as string, o) : k === 'line' ? (...a: unknown[]) => (t as unknown as { tune(...a: unknown[]): void }).tune(...a) : typeof t[k as string] === 'function' ? t[k as string]!.bind(t) : t[k as string]) }) as Cues; } };
  }
  // (Snap's materials bring their voices with their art)
  if (who === 'snap') Object.assign(globalThis, { React: await import('react') });
  if (who === 'snap') await Promise.all(readdirSync(join(SRC, 'games/snap/render/goods')).filter((f) => /^[\w-]+\.ts$/.test(f)).map((f) => load(`games/snap/render/goods/${f}`)));
  const mod = await load(who === 'kit' ? 'games/kit/sound.ts' : who === 'profile' ? 'screens/Profile/dressingSound.ts' : who === 'duo' ? 'screens/Duo/sound.ts' : `games/${who}/ui/sound.ts`);
  const Made = Object.values(mod).find((v) => typeof v === 'function' && (v as Made).prototype instanceof Player) as Made;
  const own = Object.getOwnPropertyNames(Made.prototype).filter((n) => !/^(constructor|unlock|dispose|tone|tap|big|powers|sound|play|tune|say)$/.test(n) && !/private/.test(n));
  return { make: (l) => new Made(l), cues: own };
}

/** What sounds when these cues are asked for at these seconds. The same `seed`, the same takes. */
export async function sing(who: string, asked: Asked[], { volume = 0.8, seconds, seed }: { volume?: number; seconds?: number; seed?: number } = {}): Promise<Float32Array> {
  const { fetchBand } = await load('platform/audio/player.ts') as { fetchBand(): Promise<void> };
  await fetchBand();
  if (seed !== undefined) ((await load('platform/audio/band/dsp.ts')) as { reseed(n: number): void }).reseed(seed);
  const { make } = await voiceOf(who);
  const s = make(() => volume);
  s.unlock();
  const desk = Desk.last, pause = () => new Promise((r) => { setTimeout(r, 40); });
  // (the later notes of a long cue are made one at a time: none may be missing because this computer is busy)
  const mixer = () => (s as unknown as { desk?: { mixer?: { coming: unknown[] } | null } }).desk?.mixer;
  const wait = async () => { do await pause(); while (mixer()?.coming.length); };
  let end = 0;
  for (const [at, cue, ...args] of [...asked].sort((a, b) => a[0] - b[0])) {
    if (at !== desk.currentTime) await wait();
    desk.currentTime = at; clock = 1e6 + at * 1000;
    s[cue]!(...args);
    end = at;
  }
  await wait(); await wait();
  end = Math.max(end, ...desk.sources.map((n) => n.to));
  const out = desk.mix(seconds ?? end + 0.05);
  s.dispose();
  return out;
}

/** One channel of 32-bit floats: nothing clipped, rounded or made louder on the way. */
export function wav(file: string, x: Float32Array) {
  const h = Buffer.alloc(44), n = x.length * 4;
  h.write('RIFF', 0); h.writeUInt32LE(36 + n, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(n, 40);
  writeFileSync(file, Buffer.concat([h, Buffer.from(x.buffer, x.byteOffset, n)]));
}

const read = (a: string): unknown => { try { return JSON.parse(a); } catch { return a; } };
async function main() {
  const args = process.argv.slice(2), opt: Record<string, string> = {};
  for (let i = 0; i < args.length;) if (args[i]!.startsWith('--')) { const [k] = args.splice(i, 1); opt[k!.slice(2)] = args[i] && k !== '--list' ? args.splice(i, 1)[0]! : ''; } else i++;
  const [who, cue, ...rest] = args;
  if (!who) { for (const w of ['band', 'kit', 'profile', 'duo', ...games()]) console.log(`${w}: ${(await voiceOf(w)).cues.join(' ')}`); return; }
  const every = Number(opt.every ?? 1.6), seed = opt.seed === undefined ? undefined : Number(opt.seed), volume = Number(opt.volume ?? 0.8);
  const asked: Asked[] = cue ? Array.from({ length: Number(opt.times ?? 1) }, (_, i) => [i * every, cue, ...rest.map(read)]) : (await voiceOf(who)).cues.map((c, i) => [i * every, c, ...(who === 'band' ? [] : [1, 1])]);
  const x = await sing(who, asked, { seed, volume }), out = opt.out ?? `${cue ?? who}.wav`;
  wav(out, x);
  if (!cue) for (const [at, c] of asked) console.log(at.toFixed(1), c);
  console.log(`${out}: ${(x.length / RATE).toFixed(2)} s, peak ${x.reduce((m, v) => Math.max(m, Math.abs(v)), 0).toFixed(3)}`);
}
if (process.argv[1]?.endsWith('sound-studio.ts')) void main().then(() => process.exit(0));
