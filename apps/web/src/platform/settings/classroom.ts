import { useSettings } from './settingsStore';

/**
 * Switches classroom mode (doc 10 §3.1). Switching it on is a teacher's deliberate tap, so it is also the moment to
 * ask the browser to keep this device's storage (doc 04 §10.1, doc 11 §A.7). It never enters fullscreen by itself.
 */
export function setClassroomMode(on: boolean): void {
  useSettings.getState().set('classroomMode', on);
  if (on) void navigator.storage?.persist?.().catch(() => false);
}

/** The one-time offer of doc 04 §10.1: a wide touch screen, the mode off, the question not answered yet. */
export function shouldOfferClassroom(): boolean {
  const s = useSettings.getState();
  if (s.classroomMode || s.classroomPromptSeen || typeof window === 'undefined') return false;
  return window.innerWidth >= 1600 && window.matchMedia('(pointer: coarse)').matches;
}
