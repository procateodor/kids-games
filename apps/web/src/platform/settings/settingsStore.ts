import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Locale } from '@poiana/shared';
import { keepTogether, safeStorage } from '@/platform/storage/safeStorage';
import { keyOf } from '@/platform/storage/who';
import type { ThemeId } from '@poiana/ui';
import type { ThemeSetting } from './theme';

export interface Settings {
  welcomed: boolean;
  classroomMode: boolean;
  classroomPromptSeen: boolean;
  muted: boolean;
  /** How many times a game's start panel has asked „Vrei sunet?” with no answer; `SOUND_ASKS` once someone chose (D-217). */
  soundAsked: number;
  /** The day a grown-up was offered the Home Screen (screens/Games/homeOffer.ts), 'no' once they closed it; '' until then. */
  homeAsked: string;
  /** 0..1 */
  sfxVolume: number;
  /** 0..1 */
  voiceVolume: number;
  voiceEnabled: boolean;
  /** 'auto' = on, unless classroomMode is on. */
  autoHints: 'auto' | 'on' | 'off';
  reducedMotion: 'system' | 'on' | 'off';
  speed: 'normal' | 'slow';
  speakDirections: boolean;
  /** At most 30 characters (CLASS_NAME_MAX). The field asks the teacher not to type children's names. */
  className: string;
  /** Always starts as Romanian; never read from the browser (doc 19 §6). */
  locale: Locale;
  theme: ThemeSetting;
  /** The brand theme of the parts built with @poiana/ui (D-127): Poiana unless chosen in the landing's bar. */
  brand: ThemeId;
  activeClassId: string;
}

export const defaultSettings: Settings = {
  welcomed: false,
  classroomMode: false,
  classroomPromptSeen: false,
  muted: true,                                    // sound off until someone turns it on (product owner, D-119)
  soundAsked: 0,
  homeAsked: '',
  sfxVolume: 0.8,
  voiceVolume: 1,
  voiceEnabled: true,
  autoHints: 'auto',
  reducedMotion: 'system',
  speed: 'normal',
  speakDirections: true,
  className: 'Clasa mea',
  locale: 'ro',
  theme: 'system',                                // follows the device's light/dark setting (product owner, D-101)
  brand: 'poiana',
  activeClassId: 'local',
};

interface SettingsStore extends Settings {
  set<K extends keyof Settings>(key: K, value: Settings[K]): void;
  reset(): void;
}

export const SETTINGS_VERSION = 1;
export const SETTINGS_KEY = 'poiana.settings.v1';
export const CLASS_NAME_MAX = 30;
/** A game asks about the sound at most this many times (D-217). */
export const SOUND_ASKS = 3;

/** What a setting may be, where its type alone does not say it: a stored language the app did not have broke every page. */
const CHOICES: { [K in keyof Settings]?: readonly Settings[K][] } = {
  locale: ['ro', 'en'], theme: ['system', 'light', 'dark', 'contrast'], autoHints: ['auto', 'on', 'off'], reducedMotion: ['system', 'on', 'off'], speed: ['normal', 'slow'],
};
const fits = (k: keyof Settings, v: unknown): boolean =>
  typeof v === typeof defaultSettings[k] && (CHOICES[k] as readonly unknown[] | undefined)?.includes(v) !== false && (typeof v !== 'number' || (v >= 0 && v <= (k === 'soundAsked' ? SOUND_ASKS : 1)));

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultSettings,
      set: (key, value) =>
        set({
          [key]: key === 'className' ? String(value).slice(0, CLASS_NAME_MAX) : value,
          // the sound turned on or off anywhere is an answer: the games do not ask any more
          ...(key === 'muted' && { soundAsked: SOUND_ASKS }),
        } as Pick<Settings, typeof key>),
      reset: () => set({ ...defaultSettings, welcomed: true }),
    }),
    {
      name: keyOf(SETTINGS_KEY),
      version: SETTINGS_VERSION,
      storage: createJSONStorage(safeStorage),
      partialize: ({ set: _set, reset: _reset, ...data }) => data,
      migrate: (persisted, fromVersion) => {
        const data = (persisted ?? {}) as Partial<Settings>;
        if (fromVersion < 1) { /* no earlier versions exist; future migrations go here */ }
        return { ...defaultSettings, ...data } as SettingsStore;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<Settings>;
        const clean = Object.fromEntries(
          Object.entries(p).filter(([k, v]) => k in defaultSettings && fits(k as keyof Settings, v)),
        );
        return { ...current, ...clean };
      },
    },
  ),
);
keepTogether(useSettings);

export const selectAutoHints = (s: Settings): boolean =>
  s.autoHints === 'on' || (s.autoHints === 'auto' && !s.classroomMode);

export const selectSpeakDirections = (s: Settings, levelWantsIt: boolean): boolean =>
  s.speakDirections && (s.classroomMode || levelWantsIt);

export const selectSpeedFactor = (s: Settings): 1 | 1.6 => (s.speed === 'slow' ? 1.6 : 1);
