import { Howl, Howler } from 'howler';
import type { Locale } from '@poiana/shared';
import manifestJson from '@/content/audio-manifest.json';
import { AudioSleeper, setAmbientSession } from './session';
import { findSystemVoice, loadVoiceScript, SPEECH_FALLBACK, speakWithSystemVoice, voiceText } from './voice';

export type SharedSfxId =
  | 'sfx.tap' | 'sfx.open' | 'sfx.close' | 'sfx.start' | 'sfx.hint'
  | 'sfx.retry' | 'sfx.success' | 'sfx.confetti' | 'sfx.sticker' | 'sfx.pick' | 'sfx.return';
export type SfxId = SharedSfxId | `${string}/${string}`;

export interface SfxOptions { rate?: number; throttleMs?: number }
export interface SpeakOptions { priority?: 'normal' | 'low'; enqueue?: boolean; cooldownMs?: number }
export interface AudioSettings { muted: boolean; sfxVolume: number; voiceVolume: number; voiceEnabled: boolean; locale: Locale }

interface Entry { file: string; bytes: number; durationMs: number; textHash?: string; reviewed?: boolean; stale?: boolean }
interface Manifest { sfx: Record<string, Entry>; voice: Partial<Record<Locale, Record<string, Entry>>> }
const manifest = manifestJson as unknown as Manifest;

const BASE = `${import.meta.env.BASE_URL}audio/`;
const DUCK = 0.5;
/** A line and its variants, in turn order (games design: success variety). */
export const variantsOf = (key: string): string[] => [key, `${key}.v2`, `${key}.v3`];
const SHARED_SFX: SharedSfxId[] = ['sfx.tap', 'sfx.open', 'sfx.close', 'sfx.start', 'sfx.hint', 'sfx.retry', 'sfx.success', 'sfx.confetti', 'sfx.sticker', 'sfx.pick', 'sfx.return'];

declare global { interface Window { __poianaAudioLog?: string[] } }
// The context's sleep is ours (session.ts, D-182): Howler's own waits 30 s after a sound, and was never set again once the
// page came back, so the context ran on while nothing played
Howler.autoSuspend = false;
const log = (id: string) => { if (import.meta.env.MODE === 'test' || import.meta.env.VITE_AUDIO_LOG === 'on') (window.__poianaAudioLog ??= []).push(id); };

type Snapshot = { speaking: { lineId: string; route: 'file' | 'speech' } | null; locked: boolean };

/**
 * The only file that imports Howler (doc 09 §5). Every path through `speak` resolves; nothing rejects; a missing
 * or failed file falls back to a local system voice (development) or to the caption alone.
 */

/** No lock-screen or Control Centre player for the app: nothing to show, and no play or pause it would answer to. */
function clearMediaSession(): void {
  const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : undefined;
  if (!ms) return;
  try {
    ms.metadata = null;
    ms.playbackState = 'none';
    for (const action of ['play', 'pause', 'stop', 'seekbackward', 'seekforward', 'previoustrack', 'nexttrack'] as MediaSessionAction[]) {
      try { ms.setActionHandler(action, null); } catch { /* an action this browser does not know */ }
    }
  } catch { /* no media session here */ }
}

class AudioManagerImpl {
  private settings: AudioSettings = { muted: false, sfxVolume: 0.8, voiceVolume: 1, voiceEnabled: true, locale: 'ro' };
  private sfx = new Map<string, Howl>();
  private voice = new Map<string, Howl>();
  private failed = new Set<string>();
  private current: { lineId: string; priority: 'normal' | 'low'; route: 'file' | 'speech'; stop(): void; done(): void } | null = null;
  private queued: { start(): void; resolve(): void } | null = null;
  private ducked = false;
  private lastStart = new Map<string, number>();
  private listeners = new Set<() => void>();
  private systemVoice: SpeechSynthesisVoice | null = null;
  private groups = new Map<string, number>();
  private lastLevelLines: string[] = [];
  private snapshot: Snapshot = { speaking: null, locked: true };
  // asleep between sounds and while the page is hidden (D-182); still busy while a line or an effect is sounding
  private sleeper = new AudioSleeper(() => Howler.ctx, () => this.current !== null || [...this.sfx.values(), ...this.voice.values()].some((h) => h.playing()));
  private unwatch: (() => void) | null = null;

  /** Locked: no context yet, or one the browser holds until a gesture. A context asleep between sounds is not locked. */
  get locked(): boolean { return !Howler.ctx || (Howler.ctx.state !== 'running' && !this.sleeper.asleep); }

  async unlock(): Promise<boolean> {
    try {
      // 'ambient', the kind meant for a game's sounds (D-178): with 'playback' iOS took the app for a music player and put
      // play and pause on the lock screen and in Control Centre, which the owner does not want. Ambient sounds mix with
      // what else is playing and follow the silent switch, as most games' do (the settings say so); no media session is
      // ever offered either. Set before the context is created, so it is ambient from the start (D-182)
      setAmbientSession();
      Howler.volume(Howler.volume());                         // creates the context if needed
      Howler.mute(this.settings.muted);
      clearMediaSession();
      this.unwatch ??= this.sleeper.watch();
      await Howler.ctx?.resume();
      // awake for a moment, then asleep until the next sound wakes it
      if (!document.hidden) this.sleeper.awake(); else this.sleeper.sleep();
    } catch { /* stays locked; captions carry on */ }
    if (!this.locked && SPEECH_FALLBACK && !this.systemVoice) this.systemVoice = await findSystemVoice(this.settings.locale);
    this.emit();
    return !this.locked;
  }

  configure(next: AudioSettings): void {
    const languageChanged = next.locale !== this.settings.locale;
    this.settings = next;
    // Howler creates its AudioContext on first use, which blocks the main thread for about 0.2 s; at start-up nothing
    // has been heard yet, so the mute waits for the context that the first gesture or the first sound creates (D-101).
    if (Howler.ctx) Howler.mute(next.muted);
    if (next.muted || !next.voiceEnabled || languageChanged) this.stopVoice();
    if (languageChanged) {
      for (const h of this.voice.values()) h.unload();
      this.voice.clear();
      for (const id of [...this.failed]) if (!id.startsWith('sfx.') && !id.includes('/')) this.failed.delete(id);
      this.systemVoice = null;
      void loadVoiceScript(next.locale);
      if (!this.locked && SPEECH_FALLBACK) void findSystemVoice(next.locale).then((v) => { this.systemVoice = v; });
      void this.loadVoiceLines(this.lastLevelLines);
    }
    this.applySfxGain(0);
  }

  playSfx(id: SfxId, { rate = 1, throttleMs = 0 }: SfxOptions = {}): void {
    if (this.settings.muted || this.settings.sfxVolume === 0) return;
    const now = performance.now();
    if (throttleMs && now - (this.lastStart.get(id) ?? -Infinity) < throttleMs) return;
    this.lastStart.set(id, now);
    log(id);
    if (this.locked) return;
    const howl = this.sfx.get(id);
    if (!howl || howl.state() !== 'loaded') return;
    this.sleeper.awake((manifest.sfx[id]?.durationMs ?? 0) / rate);
    const soundId = howl.play();
    howl.rate(rate, soundId);
    howl.volume(this.sfxGain(), soundId);
  }

  speak(lineId: string, { priority = 'normal', enqueue = false, cooldownMs = 0 }: SpeakOptions = {}): Promise<void> {
    return new Promise<void>((resolve) => {
      const s = this.settings;
      if (s.muted || !s.voiceEnabled || s.voiceVolume === 0 || this.locked || document.hidden) return resolve();
      const now = performance.now();
      if (cooldownMs && now - (this.lastStart.get(lineId) ?? -Infinity) < cooldownMs) return resolve();
      if (this.current) {
        if (priority === 'low' && this.current.priority === 'normal') return resolve();
        if (enqueue) {
          this.queued?.resolve();
          this.queued = { resolve, start: () => this.start(lineId, priority, resolve) };
          return;
        }
        this.stopVoice();
      }
      this.start(lineId, priority, resolve);
    });
  }

  /** Whether the voice language has a released set of files (doc 09 §3.8: a set is complete or absent). */
  hasVoice(locale: Locale): boolean { return Object.keys(manifest.voice[locale] ?? {}).length > 0; }

  /** The settings sheet's samples on slider release (doc 09 §10): loads the line if needed, then speaks it. */
  async sample(kind: 'sfx' | 'voice'): Promise<void> {
    await this.unlock();
    // (a real cue of the games, by the band that plays them: the child sets what will be heard)
    if (kind === 'sfx') { const [{ appSound }, { fetchBand }] = await Promise.all([import('./appSound'), import('./player')]); await fetchBand(); return appSound().sample(); }
    const id = 'shared.success.1';
    const e = manifest.voice[this.settings.locale]?.[id];
    if (e && !e.stale) await this.load(this.voice, id, e.file);
    await this.speak(id);
  }

  /** The length of a line's file in the current voice language, from the manifest; undefined when it has none. */
  lineDurationMs(lineId: string): number | undefined {
    const e = manifest.voice[this.settings.locale]?.[lineId];
    return e && !e.stale && !this.failed.has(lineId) ? e.durationMs : undefined;
  }

  /** Next id of a rotating group: nextInGroup('shared.retry', 3) → 'shared.retry.2'. Never the same twice in a row. */
  nextInGroup(group: string, size: number): string {
    const n = ((this.groups.get(group) ?? 0) % size) + 1;
    this.groups.set(group, n);
    return `${group}.${n}`;
  }

  /**
   * A line with variants (`K`, `K.v2`, `K.v3`, games design: success variety): the next one of those the voice script
   * has, in turn, never the same twice in a row; just `K` when it has no variants.
   */
  nextVariant(key: string, exists: (id: string) => boolean = (id) => voiceText(id, this.settings.locale) !== undefined): string {
    const all = variantsOf(key).filter(exists);
    if (all.length <= 1) return all[0] ?? key;
    const n = ((this.groups.get(`variant:${key}`) ?? 0) % all.length) + 1;
    this.groups.set(`variant:${key}`, n);
    return all[n - 1]!;
  }

  /**
   * Whether anything can speak the lines in this language: a released set of files, or (where the fallback is on) a
   * local system voice. False means captions only: the start gate tells the adult to read the instructions aloud.
   */
  async voiceAvailable(locale: Locale): Promise<boolean> {
    if (this.hasVoice(locale)) return true;
    return SPEECH_FALLBACK && !!(await findSystemVoice(locale));
  }

  private start(lineId: string, priority: 'normal' | 'low', resolve: () => void) {
    const entry = manifest.voice[this.settings.locale]?.[lineId];
    const howl = this.voice.get(lineId);
    const usable = entry && !entry.stale && !this.failed.has(lineId) && howl?.state() === 'loaded';
    let finished = false;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(watchdog);
      if (this.current?.done === done) this.current = null;
      this.duck(false);
      this.emit();
      resolve();
      const next = this.queued; this.queued = null; next?.start();
    };
    this.lastStart.set(lineId, performance.now());
    log(lineId);
    const text = voiceText(lineId, this.settings.locale);
    const viaSpeech = (): boolean => {
      if (!SPEECH_FALLBACK || !this.systemVoice || !text) return false;
      watchdog = setTimeout(done, text.split(/\s+/).length * 450 + 1500);
      this.current = { lineId, priority, route: 'speech', done, stop: () => speechSynthesis.cancel() };
      speakWithSystemVoice(text, this.systemVoice, this.settings.voiceVolume, this.settings.locale, done);
      this.duck(true);
      return true;
    };
    if (usable && entry && howl) {
      this.sleeper.awake(entry.durationMs);
      const soundId = howl.play();
      howl.volume(this.settings.voiceVolume, soundId);
      howl.once('end', done, soundId);
      howl.once('playerror', () => {                           // §4: the same call continues with route 2, then 3
        this.failed.add(lineId);
        console.warn(`[audio] cannot play ${lineId}`);
        clearTimeout(watchdog);
        if (!viaSpeech()) done(); else this.emit();
      }, soundId);
      watchdog = setTimeout(done, entry.durationMs + 500);
      this.current = { lineId, priority, route: 'file', done, stop: () => { howl.fade(this.settings.voiceVolume, 0, 80, soundId); setTimeout(() => howl.stop(soundId), 90); } };
      this.duck(true);
    } else if (!viaSpeech()) {
      return done();                                           // caption only
    }
    this.emit();
  }

  stopVoice(): void {
    this.queued?.resolve(); this.queued = null;
    const c = this.current;
    if (c) { c.stop(); c.done(); }
  }

  stopAll(): void {
    this.stopVoice();
    for (const h of this.sfx.values()) if (h.playing()) h.stop();
  }

  private sfxGain() { return this.settings.sfxVolume * (this.ducked ? DUCK : 1); }
  private duck(on: boolean) { if (this.ducked !== on) { this.ducked = on; this.applySfxGain(on ? 120 : 300); } }
  private applySfxGain(ms: number) {
    for (const h of this.sfx.values()) if (h.playing()) h.fade(h.volume() as number, this.sfxGain(), ms);
  }

  private load(map: Map<string, Howl>, id: string, file: string): Promise<void> {
    if (map.has(id)) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const fresh = !Howler.ctx;
      map.set(id, new Howl({
        src: [BASE + file], preload: true,                    // html5 stays false: see doc 11 §A.4
        onload: () => resolve(),
        onloaderror: () => { this.failed.add(id); console.warn(`[audio] cannot load ${id}`); resolve(); },
      }));
      if (fresh) Howler.mute(this.settings.muted);            // the first Howl has just created the context
    });
  }

  async preloadShared(ids: readonly SharedSfxId[] = SHARED_SFX): Promise<void> {
    await Promise.all(ids.filter((id) => manifest.sfx[id]).map((id) => this.load(this.sfx, id, manifest.sfx[id]!.file)));
  }

  async preloadEngine(engineId: string, names: string[]): Promise<void> {
    for (const [id, h] of this.sfx) if (id.includes('/') && !id.startsWith(`${engineId}/`)) { h.unload(); this.sfx.delete(id); }
    await Promise.all(names.map((n) => `${engineId}/${n}`).filter((id) => manifest.sfx[id]).map((id) => this.load(this.sfx, id, manifest.sfx[id]!.file)));
  }

  /** Loads what one level can say and releases what the previous level no longer needs (doc 09 §6.2). */
  async preloadLevel(level: { instruction: { voice: string }; hints: { voice: string }[]; success: { voice: string } }, engineAudio: { voice: string[] }): Promise<void> {
    const shared = Object.keys(manifest.voice[this.settings.locale] ?? {}).filter((id) => id.startsWith('shared.'));
    const ids = [...new Set([...shared, level.instruction.voice, ...level.hints.map((h) => h.voice), ...variantsOf(level.success.voice), ...engineAudio.voice])];
    this.lastLevelLines = ids;
    await this.loadVoiceLines(ids);
  }

  private async loadVoiceLines(ids: string[]) {
    const keep = new Set(ids);
    for (const [id, h] of this.voice) if (!keep.has(id)) { h.unload(); this.voice.delete(id); }
    const table = manifest.voice[this.settings.locale] ?? {};
    await Promise.all(ids.filter((id) => table[id] && !table[id]!.stale).map((id) => this.load(this.voice, id, table[id]!.file)));
  }

  subscribe = (l: () => void): (() => void) => { this.listeners.add(l); return () => this.listeners.delete(l); };
  getSnapshot = (): Snapshot => this.snapshot;
  private emit() {
    const speaking = this.current ? { lineId: this.current.lineId, route: this.current.route } : null;
    const locked = this.locked;
    if (speaking?.lineId !== this.snapshot.speaking?.lineId || locked !== this.snapshot.locked) this.snapshot = { speaking, locked };
    this.listeners.forEach((l) => l());
  }
}

export const audio = new AudioManagerImpl();
export type AudioManager = AudioManagerImpl;
