import { execFileSync, spawnSync } from 'node:child_process';

/** Mastering per doc 09 §9: high-pass 80 Hz, trim, two-pass loudnorm to −16 LUFS (peak −3 dBTP under 1.5 s), pads and fades. */
export function master(raw: string, dst: string): number {
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse';
  const probe = (file: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }).trim());
  const trimmed = raw.replace(/\.wav$/, '.trim.wav');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-af', `highpass=f=80,${trim}`, trimmed]);
  const len = probe(trimmed);
  const stderr = (af: string) => spawnSync('ffmpeg', ['-hide_banner', '-i', trimmed, '-af', af, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  let norm: string;
  if (len < 1.5) {                                                    // too short for an integrated reading
    const max = Number(stderr('volumedetect').match(/max_volume: (-?[\d.]+) dB/)?.[1] ?? 0);
    norm = `volume=${(-3 - max).toFixed(2)}dB`;
  } else {
    const log = stderr('loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json');
    const m = JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1));
    norm = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:linear=true`;
  }
  const total = len + 0.02 + 0.12;
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', trimmed,
    '-af', `${norm},adelay=20,apad=pad_dur=0.12,afade=t=in:d=0.02,afade=t=out:st=${(total - 0.02).toFixed(3)}:d=0.02`,
    '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-map_metadata', '-1', '-id3v2_version', '0', dst]);
  return Math.round(probe(dst) * 1000);
}

