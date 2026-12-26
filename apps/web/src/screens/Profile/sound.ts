import { useCallback, useEffect, useRef } from 'react';
import { fetchBand } from '@/platform/audio/player';
import { useSettings } from '@/platform/settings/settingsStore';
import { DressingSound } from './dressingSound';

const level = () => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; };

/** The page's sounds, made on the first one asked for and gone with the page. */
export function useDressingSound(): () => DressingSound {
  const sound = useRef<DressingSound | null>(null);
  // (the band is sent for with the page, so the first hat is heard; not by who has the sound off)
  useEffect(() => { if (level() > 0) void fetchBand(); return () => { sound.current?.dispose(); sound.current = null; }; }, []);
  return useCallback(() => (sound.current ??= new DressingSound(level)), []);
}
