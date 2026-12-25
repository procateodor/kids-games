import { useEffect, useId, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { GameSound } from './sound';
import type { ShellStrings } from './strings';

/**
 * The line stays small when the reader's text is enlarged on a phone (its words up to 5 or 6 % of the screen's short side, its
 * spaces in pixels): it stands over START, out of the scrolling parts, and pushed the level's goal out of the panel.
 */
const KEY = 'h-auto min-h-[44px] max-w-full px-[10px] py-[4px] text-[length:min(var(--text-button),5vmin)] leading-tight whitespace-normal rounded-[14px]';

/** Each of the two is a picture first, its word under it (beside it on a phone on its side, which has no height to spare). */
const BIG = 'min-h-[60px] flex-col gap-0 short:min-h-[48px] short:flex-row short:gap-[8px]';

/**
 * „Vrei sunet?” over START, on a device where nobody has chosen yet (D-217): the sound is off until someone turns it on
 * (D-119), and a child who does not read the bar never found out the games have one. Two keys, neither of them pressed
 * for the child, each a loudspeaker: the large one sounds, the small one is crossed out, so the question is asked of
 * who cannot read it too (D-228). The answer takes the question's place. START without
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
    <div ref={box} role="group" aria-labelledby={id} data-sound-ask={said ?? ''} className="@container shrink-0 rounded-[16px] bg-info-soft px-[12px] py-[6px]">
      {/* (in a narrow card the question stands over its two keys, which share the line) */}
      <div className="flex min-h-[60px] flex-wrap items-center gap-x-[12px] gap-y-[4px] short:min-h-[48px]">
      {said ? <Icon aria-hidden className="size-[24px] shrink-0 text-info-text" /> : (
        <Button variant="secondary" className={cn(KEY, BIG, 'min-w-[76px] [&_svg]:size-[34px] short:[&_svg]:size-[28px] @max-[300px]:grow-[2]')} onClick={() => choose(true)}>
          <Volume2 aria-hidden className="animate-nod [animation-iteration-count:3]" />{t.sound.turnOn}
        </Button>
      )}
      <p id={id} role="status" className={cn('flex-1 text-[length:min(var(--text-small),6vmin)] leading-snug font-extrabold text-heading', !said && '@max-[300px]:order-first @max-[300px]:basis-full @max-[300px]:text-center')}>{said ? t.sound[said] : t.sound.ask}</p>
      {!said && (
        <Button variant="quiet" className={cn(KEY, BIG, '[&_svg]:size-[24px] @max-[300px]:grow')} onClick={() => choose(false)}><VolumeX aria-hidden />{t.sound.notNow}</Button>
      )}
      </div>
    </div>
  );
}
