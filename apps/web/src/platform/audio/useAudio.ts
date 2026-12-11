import { createContext, createElement, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { audio, type SfxOptions, type SpeakOptions } from './AudioManager';

const Scope = createContext<string | null>(null);

/** Inside a game, bare effect names resolve to `<engineId>/<name>`; `sfx.*` names are shared (doc 09 §5.2). */
export function AudioScope({ engineId, children }: { engineId: string; children: ReactNode }) {
  return createElement(Scope.Provider, { value: engineId }, children);
}

export function useAudio() {
  const engineId = useContext(Scope);
  const snap = useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot);
  return useMemo(() => ({
    playSfx(name: string, options?: SfxOptions) {
      if (name.startsWith('sfx.')) return audio.playSfx(name as never, options);
      if (!engineId) { if (import.meta.env.DEV) console.warn(`[audio] bare sfx name outside a scope: ${name}`); return; }
      audio.playSfx(`${engineId}/${name}`, options);
    },
    speak: (lineId: string, options?: SpeakOptions) => audio.speak(lineId, options),
    stopVoice: () => audio.stopVoice(),
    stopAll: () => audio.stopAll(),
    speaking: snap.speaking,
    locked: snap.locked,
  }), [engineId, snap]);
}
