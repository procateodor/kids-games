import { animate, type AnimationOptions, type AnimationPlaybackControlsWithThen } from 'motion/react';
import type { SfxOptions, SpeakOptions } from '@/platform/audio/AudioManager';

/** Await one or more Motion animations; on abort jump them to their end state and resolve. Never rejects (doc 08 §2.3). */
export function play(signal: AbortSignal, ...controls: AnimationPlaybackControlsWithThen[]): Promise<void> {
  if (signal.aborted) { controls.forEach((c) => c.complete()); return Promise.resolve(); }
  return new Promise((resolve) => {
    const finish = () => { controls.forEach((c) => c.complete()); resolve(); };
    signal.addEventListener('abort', finish, { once: true });
    Promise.all(controls.map((c) => c.then(() => undefined))).then(() => {
      signal.removeEventListener('abort', finish); resolve();
    }, () => resolve());
  });
}

/** An awaited pause that also ends on abort. */
export const wait = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const id = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => { clearTimeout(id); resolve(); }, { once: true });
  });

export interface FlipOptions {
  transition: AnimationOptions;
  only?: (id: string) => boolean;
  from?: Record<string, DOMRect | undefined>;
  stagger?: (id: string, n: number) => number;
}

/** FLIP for `show` commits (doc 08 §2.3): capture before the commit, play after it. */
export class FlipRegistry {
  private els = new Map<string, HTMLElement>();
  private rects = new Map<string, DOMRect>();
  constructor(private scale: () => number) {}

  register(id: string, el: HTMLElement | null): void { if (el) this.els.set(id, el); else this.els.delete(id); }

  capture(): void {
    this.rects.clear();
    this.els.forEach((el, id) => this.rects.set(id, el.getBoundingClientRect()));
  }

  before(id: string): DOMRect | undefined { return this.rects.get(id); }

  play(signal: AbortSignal, o: FlipOptions): Promise<void> {
    const k = this.scale() || 1;
    const controls: AnimationPlaybackControlsWithThen[] = [];
    this.els.forEach((el, id) => {
      if (o.only && !o.only(id)) return;
      const a = o.from?.[id] ?? this.rects.get(id);
      if (!a) return;
      const b = el.getBoundingClientRect();
      const dx = (a.left + a.width / 2 - b.left - b.width / 2) / k;
      const dy = (a.top + a.height / 2 - b.top - b.height / 2) / k;
      const s = b.width > 0 ? a.width / b.width : 1;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(s - 1) < 0.01) return;
      const options: AnimationOptions = { ...o.transition, delay: (o.stagger?.(id, controls.length) ?? 0) / 1000 };
      controls.push(animate(el, { x: [dx, 0], y: [dy, 0], scale: [s, 1] }, options));
    });
    return play(signal, ...controls);
  }
}

export interface DirectorAudio {
  sfx(name: string, options?: SfxOptions): void;
  voice(lineId: string, options?: SpeakOptions): Promise<void>;
}

/** Called by the kit for every event, with that event's signal. After an abort both functions do nothing (doc 09 §5.2). */
export const bindAudio = (
  a: { playSfx(name: string, options?: SfxOptions): void; speak(lineId: string, options?: SpeakOptions): Promise<void> },
  signal: AbortSignal,
): DirectorAudio => ({
  sfx: (name, options) => { if (!signal.aborted) a.playSfx(name, options); },
  voice: (lineId, options) => (signal.aborted ? Promise.resolve() : a.speak(lineId, options)),
});

/** What every director receives, kept in a ref by its Scene (doc 08 §2.3). */
export interface DirectorCtx {
  speed: 1 | 1.6;
  reduced: boolean;
  lowPerf: boolean;
  audio: DirectorAudio;
  el(part: string): HTMLElement | null;
  flip: FlipRegistry;
  mascot: { pose(p: string): void };
}
