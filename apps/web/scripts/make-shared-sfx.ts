// The recorded effects of public/audio/sfx/shared (the settings' samples), played by the Glade's band (D-259) through the
// studio (sound-studio.ts) and written as mp3: mono, 44.1 kHz, 128 kbps. Each kind of effect has one loudness, that of the
// same kind of thing in the games. The same seed gives the same files. Then run `npm run audio:manifest`.
// Usage: npm run sfx:shared            (needs ffmpeg on the PATH; an authoring tool, not part of the build)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CueName } from '../src/platform/audio/band/cues';
import { loudness } from '../src/platform/audio/band/sounds';
import { RATE, sing, wav } from './sound-studio';

const OUT = join(import.meta.dirname, '../public/audio/sfx');
/** How loud each kind is through a small loudspeaker, in LUFS (band/sounds.ts `loudness`). The app plays them at its effects volume, 0.8. */
const LEVEL = { quiet: -34, normal: -29 } as const;
const CLIPS: Record<string, [cue: CueName, kind: keyof typeof LEVEL]> = {
  tap: ['tap', 'normal'], open: ['open', 'quiet'], close: ['close', 'quiet'], pick: ['pick', 'quiet'], return: ['return', 'quiet'],
  start: ['start', 'normal'], hint: ['hint', 'normal'], retry: ['lose', 'normal'], sticker: ['sticker', 'normal'], confetti: ['confetti', 'normal'], success: ['cleared', 'normal'],
};
const tmp = mkdtempSync(join(tmpdir(), 'poiana-sfx-'));
try {
  for (const [name, [cue, kind]] of Object.entries(CLIPS)) {
    const x = await sing('band', [[0, cue]], { volume: 1, seed: 259 });
    let end = x.length;
    while (end > 1 && Math.abs(x[end - 1]!) < 1e-4) end--;
    const y = x.slice(0, end), top = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    const gain = Math.min(10 ** ((LEVEL[kind] - loudness(y, RATE)) / 20), 0.84 / top);
    const src = join(tmp, `${name}.wav`);
    wav(src, y.map((v) => v * gain));
    // (the Xing frame says how much silence the encoder put in front, so a browser leaves it out and a tap is heard at once)
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', '-map_metadata', '-1', '-id3v2_version', '0', '-fflags', '+bitexact', join(OUT, 'shared', `${name}.mp3`)]);
    console.log(`${name.padEnd(9)} ${(end / RATE).toFixed(2)} s  peak ${(top * gain).toFixed(2)}`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
