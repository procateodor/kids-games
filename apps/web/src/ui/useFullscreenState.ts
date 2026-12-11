import { useSyncExternalStore } from 'react';

const subscribe = (cb: () => void) => { document.addEventListener('fullscreenchange', cb); return () => document.removeEventListener('fullscreenchange', cb); };
const snapshot = () => !!document.fullscreenElement;

/** Whether the page is fullscreen; toggles never fight the browser's own exit (doc 04 §10.3). */
export function useFullscreenState() {
  const on = useSyncExternalStore(subscribe, snapshot, () => false);
  const enabled = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  };
  return { on, enabled, toggle };
}
