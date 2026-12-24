import { useEffect, useState } from 'react';
import type { Locale } from '@/games/kit/types';

const padId = (): string | null => {
  try { return navigator.getGamepads?.().find((p) => p?.connected)?.id ?? null; } catch { return null; }
};

/** The words about the controller that is connected, for a game's start panel: fetched when there is one, gone when it goes. */
export function usePadWords(gameId: string, locale: Locale): string | null {
  const [id, setId] = useState(padId);
  const [words, setWords] = useState<string | null>(null);
  useEffect(() => {
    const look = () => setId(padId());
    window.addEventListener('gamepadconnected', look);
    window.addEventListener('gamepaddisconnected', look);
    return () => { window.removeEventListener('gamepadconnected', look); window.removeEventListener('gamepaddisconnected', look); };
  }, []);
  useEffect(() => {
    let on = true;
    if (id === null) setWords(null);
    else void import('@/games/kit/padHints').then((m) => { if (on) setWords(m.padHint(gameId, locale, id)); }, () => undefined);
    return () => { on = false; };
  }, [id, gameId, locale]);
  return words;
}
