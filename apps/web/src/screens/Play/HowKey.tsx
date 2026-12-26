import { useRef } from 'react';
import { Lightbulb } from 'lucide-react';
import { Button } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import './first.css';

const WORDS: Record<Locale, string> = { ro: 'Cum se joacă', en: 'How to play' };

/** In the corner of a game's first start panel: all that the panel says from the second level on (the tip, the stars, how to steer, the game's looks). */
export function HowKey({ locale, onOpen }: { locale: Locale; onOpen(): void }) {
  const key = useRef<HTMLButtonElement>(null);
  const open = () => {
    // (the key goes as it is pressed: the next one to press is START)
    key.current?.closest('[role=dialog]')?.querySelector<HTMLElement>('[data-start]')?.focus({ preventScroll: true });
    onOpen();
  };
  return <Button ref={key} variant="quiet" size="icon-sm" data-how="" aria-label={WORDS[locale]} title={WORDS[locale]} className="absolute top-2.5 right-2.5 z-10 size-11" onClick={open}><Lightbulb /></Button>;
}
