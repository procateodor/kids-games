import { useSyncExternalStore } from 'react';

/**
 * Poiana as an icon on the Home Screen. Chrome and Edge tell a page when it may offer it (`beforeinstallprompt`) and
 * show their own question when asked; Safari has no such call, so there one can only say where to press. The browser's own bar is
 * held back: it came up by itself, over a game, in front of a child.
 */
interface InstallEvent extends Event { prompt(): Promise<unknown> }

let offer: InstallEvent | null = null;
const heard = new Set<() => void>();
const tell = (e: InstallEvent | null) => { offer = e; heard.forEach((f) => f()); };

export function listenForInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); tell(e as InstallEvent); });
  window.addEventListener('appinstalled', () => tell(null));
}

/** Asks with the browser's own window (an offer is good for one question). */
export function install(): void { const e = offer; tell(null); void e?.prompt().catch(() => {}); }

export type HomeWay = 'ask' | 'ios' | 'android' | 'desktop';

type Nav = Pick<Navigator, 'userAgent' | 'maxTouchPoints'> & { standalone?: boolean };
/** How Poiana gets on the Home Screen here, or null where it is already opened from there. */
export function homeWay(n: Nav = navigator, asks = !!offer, alone = window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches): HomeWay | null {
  if (alone || n.standalone) return null;
  // (an iPad says it is a Mac; a Mac has no touch screen)
  if (/iPhone|iPad|iPod/.test(n.userAgent) || (/Macintosh/.test(n.userAgent) && n.maxTouchPoints > 1)) return 'ios';
  return asks ? 'ask' : /Android/.test(n.userAgent) ? 'android' : 'desktop';
}

const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const useHomeWay = (): HomeWay | null => useSyncExternalStore(listen, () => homeWay());
