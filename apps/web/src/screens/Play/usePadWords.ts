import { useEffect, useState } from 'react';
import { padName } from '@/games/kit/gamepad';
import type { Locale } from '@/games/kit/types';

/** The words about the controller that is connected, for a game's start panel: fetched when there is one, gone when it goes. */
export function usePadWords(gameId: string, locale: Locale): string | null {
  const [id, setId] = useState(padName);
  const [words, setWords] = useState<string | null>(null);
  useEffect(() => {
    const look = () => setId(padName());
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
