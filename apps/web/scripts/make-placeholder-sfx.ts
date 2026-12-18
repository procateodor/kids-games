// Synthesises the placeholder effects of doc 09 §2 (Phase 7, task 4): the shared effects until final
// sounds are sourced.
// Each clip is a few enveloped tones or noise bursts written as PCM and encoded by a local ffmpeg to the format of
// doc 09 §9 (mp3, mono, 44.1 kHz, 128 kbps, high-pass 150 Hz, 2 ms fade in, 20 ms fade out, no metadata).
// The ids are listed in public/audio/sfx/PLACEHOLDERS.json; build-audio-manifest.ts marks them `placeholder: true`.
// Usage: npm run sfx:placeholders            (needs ffmpeg on the PATH; an authoring tool, not part of the build)
// Without ffmpeg the clips already on disk are kept and a new clip is a copy of its `standIn` (an existing clip of
// the same character), so a new engine still gets a file per effect; run it again with ffmpeg to synthesise them.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RATE = 44100;
const OUT = join(import.meta.dirname, '../public/audio/sfx');
type Wave = 'sine' | 'tri' | 'noise';
/** One partial: starts at t (ms), lasts d (ms), frequency f → f2 (Hz), with an attack a (ms) and exponential decay. */
interface Tone { t: number; d: number; f: number; f2?: number; wave?: Wave; amp?: number; a?: number; trem?: number }
interface Clip { ms: number; cls: 'quiet' | 'normal' | 'feature'; tones: Tone[]; standIn?: string }

const note = (n: string): number => {
  const m = n.match(/^([A-G])(#?)(\d)$/)!;
  const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1] as 'C']! + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * 2 ** (semis / 12);
};
const marimba = (n: string, t: number, d = 380, amp = 1): Tone[] => [
  { t, d, f: note(n), amp, a: 3 }, { t, d: d * 0.4, f: note(n) * 4, amp: amp * 0.25, a: 2 },
];

const CLIPS: Record<string, Clip> = {
  // shared (doc 09 §2.3)
  'shared/tap': { ms: 80, cls: 'quiet', tones: [{ t: 0, d: 60, f: 900, f2: 700, a: 1 }, { t: 0, d: 25, f: 0, wave: 'noise', amp: 0.4, a: 1 }] },
  'shared/open': { ms: 180, cls: 'quiet', tones: [{ t: 0, d: 170, f: 0, wave: 'noise', amp: 0.6, a: 60 }, { t: 0, d: 170, f: 500, f2: 1100, amp: 0.3, a: 60 }] },
  'shared/close': { ms: 150, cls: 'quiet', tones: [{ t: 0, d: 140, f: 0, wave: 'noise', amp: 0.6, a: 50 }, { t: 0, d: 140, f: 1100, f2: 500, amp: 0.3, a: 50 }] },
  'shared/start': { ms: 450, cls: 'normal', tones: [...marimba('C5', 0, 220), ...marimba('G5', 180, 270)] },
  'shared/hint': { ms: 500, cls: 'normal', tones: [{ t: 0, d: 480, f: 2093, a: 2 }, { t: 30, d: 400, f: 3136, amp: 0.3, a: 2, trem: 18 }] },
  'shared/retry': { ms: 450, cls: 'normal', tones: [{ t: 0, d: 200, f: note('E4'), a: 15, wave: 'tri' }, { t: 210, d: 240, f: note('C#4'), a: 15, wave: 'tri' }] },
  'shared/success': { ms: 1400, cls: 'feature', tones: [
    ...marimba('C5', 0), ...marimba('E5', 140), ...marimba('G5', 280), ...marimba('C6', 420, 500),
    { t: 600, d: 780, f: note('C5'), amp: 0.5, a: 20 }, { t: 600, d: 780, f: note('E5'), amp: 0.4, a: 20 }, { t: 600, d: 780, f: note('G5'), amp: 0.4, a: 20 }] },
  'shared/confetti': { ms: 700, cls: 'normal', tones: [{ t: 0, d: 60, f: 0, wave: 'noise', a: 1 }, { t: 60, d: 620, f: 0, wave: 'noise', amp: 0.25, a: 40, trem: 22 }] },
  'shared/sticker': { ms: 500, cls: 'normal', tones: [{ t: 0, d: 160, f: 700, f2: 500, a: 2 }, { t: 120, d: 360, f: 2637, amp: 0.3, a: 2, trem: 14 }] },
  'shared/pick': { ms: 90, cls: 'quiet', tones: [{ t: 0, d: 85, f: 600, f2: 950, a: 3 }] },
  'shared/return': { ms: 250, cls: 'quiet', tones: [{ t: 0, d: 150, f: 0, wave: 'noise', amp: 0.5, a: 50 }, { t: 150, d: 100, f: 220, f2: 160, a: 2 }] },
};
/** Peak per loudness class, in dBFS: a stand-in for the LUFS targets of doc 09 §2.2, which short clips do not measure well. */
const PEAK = { quiet: -12, normal: -6, feature: -3 } as const;

function render(c: Clip): Float32Array {
  const n = Math.round((c.ms / 1000) * RATE);
  const out = new Float32Array(n);
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (const tone of c.tones) {
    const i0 = Math.round((tone.t / 1000) * RATE);
    const len = Math.min(n - i0, Math.round((tone.d / 1000) * RATE));
    const attack = Math.max(1, Math.round(((tone.a ?? 3) / 1000) * RATE));
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const p = i / len;
      const f = tone.f2 === undefined ? tone.f : tone.f * (tone.f2 / tone.f) ** p;
      phase += (2 * Math.PI * f) / RATE;
      const env = Math.min(1, i / attack) * Math.exp(-4 * p) * (1 - p) ** 0.3;
      const trem = tone.trem ? 0.6 + 0.4 * Math.sin((2 * Math.PI * tone.trem * i) / RATE) : 1;
      const v = tone.wave === 'noise' ? noise() : tone.wave === 'tri' ? (2 / Math.PI) * Math.asin(Math.sin(phase)) : Math.sin(phase);
      out[i0 + i]! += v * env * trem * (tone.amp ?? 1);
    }
  }
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const gain = 10 ** (PEAK[c.cls] / 20) / peak;
  return out.map((v) => v * gain);
}

function wav(pcm: Float32Array): Buffer {
  const b = Buffer.alloc(44 + pcm.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40);
  pcm.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  return b;
}

const hasFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();
if (!hasFfmpeg) console.warn('make-placeholder-sfx: no ffmpeg; clips on disk are kept, new ones are copies of their stand-in');
const tmp = mkdtempSync(join(tmpdir(), 'poiana-sfx-'));
const placeholders: Record<string, number> = {};
try {
  for (const [path, clip] of Object.entries(CLIPS)) {
    const [folder, name] = path.split('/') as [string, string];
    const src = join(tmp, `${name}.wav`);
    const dst = join(OUT, folder, `${name}.mp3`);
    mkdirSync(join(OUT, folder), { recursive: true });
    const id = folder === 'shared' ? `sfx.${name}` : `${folder}/${name}`;
    if (!hasFfmpeg) {
      if (!existsSync(dst)) {
        if (!clip.standIn) throw new Error(`${path}: no ffmpeg and no stand-in`);
        copyFileSync(join(OUT, `${clip.standIn}.mp3`), dst);
      }
      placeholders[id] = statSync(dst).size;
      continue;
    }
    writeFileSync(src, wav(render(clip)));
    const fadeOut = Math.max(0, clip.ms / 1000 - 0.02).toFixed(3);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src,
      '-af', `highpass=f=150,afade=t=in:d=0.002,afade=t=out:st=${fadeOut}:d=0.02`,
      '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', dst]);
    placeholders[id] = statSync(dst).size;
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
writeFileSync(join(OUT, 'PLACEHOLDERS.json'), `${JSON.stringify({ note: 'Synthesised by scripts/make-placeholder-sfx.ts; replace with sourced or designed sounds (doc 09 §2.6).', files: placeholders }, null, 2)}\n`);
console.log(`make-placeholder-sfx: ${Object.keys(placeholders).length} clips written`);
