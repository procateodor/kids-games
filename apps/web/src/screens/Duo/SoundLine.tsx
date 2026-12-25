import { useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@poiana/ui';
import type { ShellStrings } from '@/games/kit/strings';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';

const KEY = 'h-auto min-h-[44px] px-[10px] py-[4px] leading-tight whitespace-normal rounded-[14px]';

/** Whether the sound is still to be asked about: nobody has chosen on this device yet, and it is not a classroom's (D-217). */
export const soundToAsk = (): boolean => {
  const { muted, classroomMode, soundAsked } = useSettings.getState();
  return muted && !classroomMode && soundAsked < SOUND_ASKS;
};

/**
 * „Vrei sunet?” over the two ways to play, once, before the first match: a turn has no start panel of its own to ask it
 * on. The kit's line (games/kit/SoundAsk.tsx) in the page's own hand: taken from there it stood in a file of its own, and
 * every game's download grew by it. `heard` plays something once the answer is yes.
 */
export function SoundLine({ t, heard }: { t: ShellStrings; heard(): void }) {
  // (asked or not is settled as the page comes: an answer must not take the line away)
  const [ask] = useState(soundToAsk);
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const line = useRef<HTMLDivElement>(null);
  if (!ask) return null;
  const choose = (said: 'yes' | 'no') => {
    useSettings.getState().set('muted', said === 'no');
    setAnswer(said);
    if (said === 'yes') heard();
    // (the key that was pressed goes: the focus goes on to the ways to play)
    line.current?.closest('main')?.querySelector<HTMLElement>('[data-start]')?.focus({ preventScroll: true });
  };
  const Icon = answer === 'yes' ? Volume2 : VolumeX;
  return (
    <div ref={line} role="group" aria-label={t.sound.ask} data-sound-ask={answer ?? ''} className="flex min-h-[60px] flex-wrap items-center gap-x-[12px] gap-y-[6px] rounded-[16px] bg-info-soft px-[12px] py-[6px] short:min-h-[52px] short:py-0">
      <Icon aria-hidden className="size-[24px] shrink-0 text-info-text" />
      <p role="status" className="min-w-[min(100%,5em)] flex-1 text-small leading-snug font-extrabold text-heading">{t.sound[answer ?? 'ask']}</p>
      {!answer && (
        <span className="flex min-w-0 flex-wrap gap-[8px]">
          <Button variant="quiet" className={KEY} onClick={() => choose('yes')}>{t.sound.turnOn}</Button>
          <Button variant="quiet" className={KEY} onClick={() => choose('no')}>{t.sound.notNow}</Button>
        </span>
      )}
    </div>
  );
}
