import { useEffect, useId, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { SOUND_ASKS, useSettings } from '@/platform/settings/settingsStore';
import { fetchBand, prepare } from '@/platform/audio/player';
import { GameSound } from './sound';
import type { ShellStrings } from './strings';

/**
 * The line stays small when the reader's text is enlarged on a phone (its words up to 5 or 6 % of the screen's short side, its
 * spaces in pixels): it stands over START, out of the scrolling parts, and pushed the level's goal out of the panel.
 */
const KEY = 'h-auto min-h-[44px] max-w-full px-[10px] py-[4px] text-[length:min(var(--text-button),5vmin)] leading-tight whitespace-normal rounded-[14px]';

/** Each of the two is a picture first, its word under it (beside it on a phone on its side, which has no height to spare). */
const BIG = 'min-h-[60px] min-w-[100px] flex-col gap-0 px-[8px] short:min-h-[48px] short:min-w-0 short:flex-row short:gap-[8px] [&_svg]:size-[28px] @max-[300px]:min-w-0 @max-[300px]:grow @max-[300px]:basis-0 dense:min-h-[44px] dense:flex-row dense:gap-[6px] dense:whitespace-nowrap dense:[&_svg]:size-[22px]';

/**
 * In a start card (`card`) on a small phone the question and its two keys are one line, and on a phone on its side that line
 * stands beside START: over it, it took the room of the goal and of the pictures. (At 320 px the words go under the pictures again, or the keys took two rows.) On the smallest of those the loudspeakers say it alone.
 */
const LINE = 'low:min-h-[48px] low:flex-row low:gap-[6px] low:grow-0! low:basis-auto! low:min-w-0 low:@max-[300px]:flex-col low:@max-[300px]:gap-0 low:@max-[300px]:[&_svg]:size-[22px]';
const HOPS: Keyframe[] = [{ scale: 1 }, { scale: 1.25 }, { scale: 1 }];

/**
 * „Vrei sunet?” over START, on a device where nobody has chosen yet (D-217): the sound is off until someone turns it on
 * (D-119), and a child who does not read the bar never found out the games have one. Two keys, each a loudspeaker, one
 * that sounds and one crossed out, so the question is asked of who cannot read it too (D-228). They look alike: „Da”
 * in the blue of a thing chosen read as an answer already given, and START left the game mute (D-248). The answer takes the question's place. START without
 * an answer is not one: it is asked again, `SOUND_ASKS` times in all, then never. Not in a classroom, where the teacher
 * chooses for the room.
 */
export function SoundAsk({ t, card }: { t: ShellStrings; card?: boolean }) {
  const id = useId();
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const muted = useSettings((s) => s.muted);
  const answered = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const [sound] = useState(() => new GameSound(() => { const s = useSettings.getState(); return s.muted ? 0 : s.sfxVolume; }));
  // the band (D-259) is sent for and its first notes are made while the question stands, so „Da” is heard at once: 11 kB on three starts at most
  useEffect(() => { void prepare(['welcome']); return () => sound.dispose(); }, [sound]);
  // the last time it is asked and START was the answer: the loudspeaker in the bar hops as the run begins, so a child who
  // cannot read knows where the sound is from now on
  useEffect(() => {
    const game = box.current?.closest('[data-game]');
    return () => {
      const s = useSettings.getState();
      if (!s.muted || s.soundAsked < SOUND_ASKS || answered.current) return;
      game?.querySelector('[data-sound-key]')?.animate?.(HOPS, { duration: 700, iterations: 3, easing: 'ease-in-out' });
    };
  }, []);
  const choose = (yes: boolean) => {
    useSettings.getState().set('muted', !yes);
    setAnswer(yes ? 'yes' : 'no');
    answered.current = true;
    // heard at once, so the child knows what the answer did
    if (yes) { sound.unlock(); void fetchBand().then(() => sound.welcome()); }
    // (the key that was pressed goes: the next thing to press is START)
    box.current?.parentElement?.querySelector<HTMLElement>('[data-start]')?.focus({ preventScroll: true });
  };
  // the bar's own key may have answered meanwhile
  const said = answer ?? (muted ? null : 'yes');
  const word = card ? 'slim:sr-only' : undefined;
  const Icon = said === 'yes' ? Volume2 : VolumeX;
  return (
    <div ref={box} role="group" aria-labelledby={id} data-sound-ask={said ?? ''} className={cn('@container max-w-full shrink-0 rounded-[16px] bg-info-soft px-[12px] py-[6px]', card && 'low:px-[8px] low:py-0 short:w-[320px] short:grow short:px-[8px] short:py-0 slim:w-[190px]')}>
      {/* (in a narrow card the question stands over its two keys, which share the line) */}
      <div className="flex min-h-[60px] flex-wrap items-center gap-x-[8px] gap-y-[4px] low:min-h-[48px] short:min-h-[48px] dense:min-h-[44px]">
      {/* the answer, seen as one: its loudspeaker on the colour of a thing chosen */}
      {said ? <span aria-hidden className={cn('grid size-[44px] shrink-0 place-items-center rounded-full', said === 'yes' ? 'bg-blue-500 text-white' : 'bg-card text-heading')}><Icon className="size-[26px]" /></span> : (
        <Button variant="quiet" className={cn(KEY, BIG, card && LINE)} onClick={() => choose(true)}><Volume2 aria-hidden /><span className={word}>{t.sound.turnOn}</span></Button>
      )}
      <p id={id} role="status" className={cn('flex-1 text-[length:min(var(--text-small),6vmin)] leading-snug font-extrabold text-heading', !said && '@max-[300px]:order-first @max-[300px]:basis-full @max-[300px]:text-center', !said && card && 'low:text-center short:text-center low:order-none! low:basis-0! slim:order-none! slim:basis-0!')}>{said ? t.sound[said] : t.sound.ask}</p>
      {!said && (
        <Button variant="quiet" className={cn(KEY, BIG, card && LINE)} onClick={() => choose(false)}><VolumeX aria-hidden /><span className={word}>{t.sound.notNow}</span></Button>
      )}
      </div>
    </div>
  );
}
