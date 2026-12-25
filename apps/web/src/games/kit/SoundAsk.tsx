import { useEffect, useId, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@poiana/ui';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { GameSound } from './sound';
import type { ShellStrings } from './strings';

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
    <div ref={box} role="group" aria-labelledby={id} data-sound-ask={said ?? ''} className="flex min-h-16 shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 rounded-2xl bg-info-soft px-3 py-1.5">
      <Icon aria-hidden className="size-6 shrink-0 text-info-text" />
      <p id={id} role="status" className="min-w-0 flex-1 text-small leading-snug font-extrabold text-heading">{said ? t.sound[said] : t.sound.ask}</p>
      {!said && (
        <span className="flex gap-2">
          <Button variant="quiet" className="min-h-11" onClick={() => choose(true)}>{t.sound.turnOn}</Button>
          <Button variant="quiet" className="min-h-11" onClick={() => choose(false)}>{t.sound.notNow}</Button>
        </span>
      )}
    </div>
  );
}
