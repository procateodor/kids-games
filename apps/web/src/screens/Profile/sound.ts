import { useCallback, useEffect, useRef, useState } from 'react';
import type { Locale } from '@poiana/shared';
import { AudioSleeper, setAmbientSession } from '@/platform/audio/session';
import { SPEECH_FALLBACK, findSystemVoice, speakWithSystemVoice } from '@/platform/audio/voice';
import { useSettings } from '@/platform/settings/settingsStore';

interface Note { to?: number; gain?: number; delay?: number; type?: OscillatorType }

/**
 * The sounds of dressing up: small, round and never the same as a game's win, so ten hats in a row stay pleasant. Its
 * own few lines and not the games' `GameSound`: a page outside the games that shared that module split it out of the
 * chunk every game loads, and each of them grew by half a kilobyte. Same rules as there: made on the first tap, quiet
 * while the app is muted, asleep between sounds and while the page is hidden (D-182).
 */
export class DressingSound {
  private ctx: AudioContext | null = null;
  private readonly sleeper = new AudioSleeper(() => this.ctx);
  private unwatch: (() => void) | null = null;

  /** `level()` returns 0 when muted, else the effects volume 0..1. */
  constructor(private readonly level: () => number) {}

  dispose() {
    this.unwatch?.();
    void this.ctx?.close?.();
    this.ctx = null;
  }

  private context(): AudioContext | null {
    if (this.ctx || typeof window === 'undefined' || !window.AudioContext) return this.ctx;
    setAmbientSession();
    try { this.ctx = new window.AudioContext(); this.unwatch = this.sleeper.watch(); } catch { /* no sound on this device */ }
    return this.ctx;
  }

  private tone(freq: number, dur: number, { to, gain = 0.1, delay = 0, type = 'sine' }: Note = {}) {
    const vol = this.level();
    const ctx = vol > 0 ? this.context() : null;
    if (!ctx) return;
    this.sleeper.awake((delay + dur) * 1000);
    if (ctx.state !== 'running') void ctx.resume?.()?.catch(() => {});
    const from = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, from);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, from + dur);
    g.gain.setValueAtTime(0.0001, from);
    g.gain.exponentialRampToValueAtTime(gain * vol, from + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, from + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(from);
    osc.stop(from + dur + 0.02);
  }

  /** A thing put on: a soft cork, then a light note over it. */
  wear() { this.tone(500, 0.08, { to: 800, gain: 0.14 }); this.tone(1175, 0.1, { type: 'triangle', delay: 0.06, gain: 0.05 }); }
  /** A thing taken off: the cork the other way. */
  off() { this.tone(640, 0.1, { to: 400, gain: 0.12 }); }
  /** A drop of colour. */
  paint() { this.tone(820, 0.09, { to: 1320 }); }
  /** Back to the look before, or forward again. */
  turn(on: boolean) { this.tone(on ? 520 : 700, 0.12, { type: 'triangle', to: on ? 700 : 520 }); }
  /** A drawer, a word of the name. */
  open() { this.tone(660, 0.05, { gain: 0.08 }); }
  /** „Surprinde-mă”: a quick run up. */
  mix() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.1, { type: 'triangle', delay: i * 0.05, gain: 0.09 })); }
  /** The character greets back. */
  hello() { this.tone(784, 0.1, { gain: 0.12 }); this.tone(1047, 0.16, { delay: 0.09, gain: 0.12 }); }
  /** Something new is the child's: four notes up. */
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', delay: i * 0.1, gain: 0.16 })); }
}

/** The page's sounds, made on the first one asked for and gone with the page. */
export function useDressingSound(): () => DressingSound {
  const sound = useRef<DressingSound | null>(null);
  useEffect(() => () => { sound.current?.dispose(); sound.current = null; }, []);
  return useCallback(() => (sound.current ??= new DressingSound(() => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; })), []);
}

/** The app's own voice on the device, where there is one, to say a name aloud; over whatever it was saying. */
export function useNameVoice(locale: Locale): { can: boolean; say(name: string): void } {
  const volume = useSettings((s) => (s.muted || !s.voiceEnabled ? 0 : s.voiceVolume));
  const wanted = SPEECH_FALLBACK && volume > 0;
  const [found, setFound] = useState<{ locale: Locale; voice: SpeechSynthesisVoice | null } | null>(null);
  useEffect(() => {
    if (!wanted) return undefined;
    let live = true;
    void findSystemVoice(locale).then((voice) => { if (live) setFound({ locale, voice }); });
    return () => { live = false; window.speechSynthesis?.cancel(); };
  }, [wanted, locale]);
  const voice = wanted && found?.locale === locale ? found.voice : null;
  return { can: !!voice, say: (name) => { if (voice) { speechSynthesis.cancel(); speakWithSystemVoice(name, voice, volume, locale, () => {}); } } };
}
