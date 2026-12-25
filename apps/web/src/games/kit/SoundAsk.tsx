import { useEffect, useId, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@poiana/ui';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { GameSound } from './sound';
import type { ShellStrings } from './strings';

/**
 * The line stays small when the reader's text is enlarged on a phone (its words up to 5 or 6 % of the screen's short side, its
 * spaces in pixels): it stands over START, out of the scrolling parts, and pushed the level's goal out of the panel.
 */
const KEY = 'h-auto min-h-[44px] max-w-full px-[10px] py-[4px] text-[length:min(var(--text-button),5vmin)] leading-tight whitespace-normal rounded-[14px]';

/**
 * „Vrei sunet?” over START, on a device where nobody has chosen yet (D-217): the sound is off until someone turns it on
 * (D-119), and a child who does not read the bar never found out the games have one. Two keys, neither of them pressed
 * for the child. The answer takes the question's place, so START does not move under a finger on its way. START without
 * an answer is not one: it is asked again, `SOUND_ASKS` times in all, then never. Not in a classroom, where the teacher
 * chooses for the room.
 */
export function SoundAsk({ t }: { t: ShellStrings }) {
  const id = useId();
  // (asked or not is settled as the panel comes: an answer must not take the line away)
  const [ask] = useState(() => { const s = useSettings.getState(); return s.muted && !s.classroomMode && s.soundAsked < SOUND_ASKS; });
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const muted = useSettings((s) => s.muted);
  const box = useRef<HTMLDivElement>(null);
  const [sound] = useState(() => new GameSound(() => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; }));
  useEffect(() => () => sound.dispose(), [sound]);
  if (!ask) return null;
  const choose = (yes: boolean) => {
    useSettings.getState().set('muted', !yes);
    setAnswer(yes ? 'yes' : 'no');
    // heard at once, so the child knows what the answer did
    if (yes) { sound.unlock(); sound.win(); }
    // (the key that was pressed goes: the next thing to press is START)
    box.current?.parentElement?.querySelector<HTMLElement>('[data-start]')?.focus({ preventScroll: true });
  };
  // the bar's own key may have answered meanwhile
  const said = answer ?? (muted ? null : 'yes');
  const Icon = said === 'yes' ? Volume2 : VolumeX;
  return (
    <div ref={box} role="group" aria-labelledby={id} data-sound-ask={said ?? ''} className="flex min-h-[64px] shrink-0 flex-wrap items-center gap-x-[12px] gap-y-[6px] rounded-[16px] bg-info-soft px-[12px] py-[6px]">
      <Icon aria-hidden className="size-[24px] shrink-0 text-info-text" />
      <p id={id} role="status" className="min-w-[min(100%,5em)] flex-1 text-[length:min(var(--text-small),6vmin)] leading-snug font-extrabold text-heading">{said ? t.sound[said] : t.sound.ask}</p>
      {!said && (
        <span className="flex min-w-0 flex-wrap gap-[8px]">
          <Button variant="quiet" className={KEY} onClick={() => choose(true)}>{t.sound.turnOn}</Button>
          <Button variant="quiet" className={KEY} onClick={() => choose(false)}>{t.sound.notNow}</Button>
        </span>
      )}
    </div>
  );
}
